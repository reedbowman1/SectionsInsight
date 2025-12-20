import express, { Application, Request, Response } from "express";
import * as http from "http";
import cors from "cors";
import InsightFacade from "../controller/InsightFacade";
import { InsightError, InsightDatasetKind, NotFoundError } from "../controller/IInsightFacade";

interface InsightRequest {
	type: "courseAverage" | "passRate" | "departmentEnrollment";
	department?: string;
	courseId?: string;
}

export default class Server {
	private readonly port: number;
	private express: Application;
	private server: http.Server | undefined;
	private facade: InsightFacade;

	private static readonly STATUS_OK = 200;
	private static readonly STATUS_BAD_REQUEST = 400;
	private static readonly STATUS_NOT_FOUND = 404;

	constructor(port: number) {
		this.port = port;
		this.express = express();
		this.facade = new InsightFacade();

		this.registerMiddleware();
		this.registerRoutes();
	}

	private registerMiddleware(): void {
		this.express.use(express.json({ limit: "50mb" }));
		this.express.use(express.urlencoded({ extended: true, limit: "50mb" }));
		this.express.use(express.raw({ type: "text/plain", limit: "10mb" }));
		this.express.use(express.raw({ type: "application/*", limit: "10mb" }));
		this.express.use(express.text({ type: ["text/*", "application/octet-stream"], limit: "200mb" }));

		this.express.use(cors());
	}

	private registerRoutes(): void {
		this.express.get("/", (req: Request, res: Response) => {
			res.status(Server.STATUS_OK).send("Insight server running. Use /echo/:msg or the API endpoints.\n");
		});
		this.express.get("/echo/:msg", this.echo);

		this.express.put("/datasets/:id", this.addDataset);
		this.express.delete("/datasets/:id", this.removeDataset);
		this.express.post("/query", this.performQuery);
		this.express.get("/datasets", this.listDatasets);
		this.express.post("/datasets/:id", this.perfromAdvancedQuery);
	}

	private echo(req: Request, res: Response): void {
		try {
			res.status(Server.STATUS_OK).json({ result: req.params.msg });
		} catch (err) {
			res.status(Server.STATUS_BAD_REQUEST).json({ error: err });
		}
	}

	private addDataset = async (req: Request, res: Response): Promise<void> => {
		const id = String(req.params.id);

		try {
			let raw: any = req.body;

			if (raw && typeof raw === "object" && "content" in raw) {
				raw = raw.content;
			}

			if (Buffer.isBuffer(raw)) {
				raw = raw.toString("utf8");
			}

			if (typeof raw !== "string") {
				raw = raw === null ? "" : String(raw);
			}

			const content = raw.trim();
			if (!content) {
				res.status(Server.STATUS_BAD_REQUEST).json({ error: "Empty upload payload" });
				return;
			}
			const result = await this.facade.addDataset(id, content, InsightDatasetKind.Sections);
			res.status(Server.STATUS_OK).json({ result });
		} catch (err) {
			const msg = (err as Error).message ?? String(err);
			res.status(Server.STATUS_BAD_REQUEST).json({ error: `Unknown error occured: ${msg}` });
		}
	};

	private removeDataset = async (req: Request, res: Response): Promise<void> => {
		try {
			const id = req.params.id;
			const result = await this.facade.removeDataset(id);
			res.status(Server.STATUS_OK).json({ result });
		} catch (err) {
			if (err instanceof NotFoundError) {
				res.status(Server.STATUS_NOT_FOUND).json({ error: err.message });
			} else if (err instanceof InsightError) {
				res.status(Server.STATUS_BAD_REQUEST).json({ error: err.message });
			} else {
				res.status(Server.STATUS_BAD_REQUEST).json({ error: "Unknown error occurred" });
			}
		}
	};

	private listDatasets = async (req: Request, res: Response): Promise<void> => {
		try {
			const result = await this.facade.listDatasets();
			res.status(Server.STATUS_OK).json({ result });
		} catch (_err) {
			res.status(Server.STATUS_BAD_REQUEST).json({ error: "Failed to list datasets" });
		}
	};

	private performQuery = async (req: Request, res: Response): Promise<void> => {
		try {
			const { query, datasetId } = req.body;

			const insightRequest: InsightRequest = {
				type: this.mapQueryType(query.type),
				department: query.dept,
				courseId: query.code,
			};

			const result = await this.handleInsightQuery(datasetId, insightRequest);

			res.status(Server.STATUS_OK).json({ result });
		} catch (err) {
			res.status(Server.STATUS_BAD_REQUEST).json({ error: (err as Error).message });
		}
	};

	private perfromAdvancedQuery = async (req: Request, res: Response): Promise<void> => {
		try {
			const metadata = req.body.metadata;
			const result = await this.facade.performQuery(metadata.query);
			res.status(Server.STATUS_OK).json({ result });
		} catch (err) {
			res.status(Server.STATUS_BAD_REQUEST).json({ error: (err as Error).message });
		}
	};

	private mapQueryType(frontendType: string): "courseAverage" | "passRate" | "departmentEnrollment" {
		switch (frontendType) {
			case "avgGrade":
				return "courseAverage";
			case "passRate":
				return "passRate";
			case "deptEnrolment":
				return "departmentEnrollment";
			default:
				throw new Error(`Unknown query type: ${frontendType}`);
		}
	}

	private async handleInsightQuery(id: string, request: InsightRequest): Promise<any[]> {
		const { type, department, courseId } = request;

		switch (type) {
			case "courseAverage":
				return this.getCourseAverageOverTime(id, department, courseId);

			case "passRate":
				return this.getPassFailRateOverTime(id, department, courseId);

			case "departmentEnrollment":
				return this.getEnrollmentOverTime(id, department, courseId);

			default:
				throw new Error("Unknown insight type");
		}
	}

	private async getCourseAverageOverTime(
		id: string,
		dept: string | undefined,
		courseId: string | undefined
	): Promise<any[]> {
		const query = this.buildCourseAverageQuery(dept, courseId, id);
		const results = await this.facade.performQuery(query);

		return results.map((row: any) => ({
			year: row[`${id}_year`],
			average: row.avgGrade,
		}));
	}

	private async getPassFailRateOverTime(
		id: string,
		dept: string | undefined,
		courseId: string | undefined
	): Promise<any[]> {
		const query = this.buildPassFailQuery(dept, courseId, id);
		const results = await this.facade.performQuery(query);

		return results.map((row: any) => {
			const total = row.totalPass + row.totalFail;
			const passRate = total > 0 ? (row.totalPass / total) * 100 : 0;

			return {
				year: row[`${id}_year`],
				passRate: Number(passRate.toFixed(2)),
			};
		});
	}

	private async getEnrollmentOverTime(
		id: string,
		dept: string | undefined,
		courseId: string | undefined
	): Promise<any[]> {
		const query = this.buildEnrollmentQuery(dept, courseId, id);
		const results = await this.facade.performQuery(query);

		return results.map((row: any) => ({
			year: row[`${id}_year`],
			totalEnrollment: row.totalPass + row.totalFail + row.totalAudit,
		}));
	}

	public async start(): Promise<void> {
		return new Promise((resolve, reject) => {
			if (this.server) {
				reject(new Error("Server already started"));
				return;
			}
			this.server = this.express
				.listen(this.port, () => {
					resolve();
				})
				.on("error", reject);
		});
	}

	public async stop(): Promise<void> {
		return new Promise((resolve, reject) => {
			if (!this.server) {
				reject(new Error("Server not started"));
				return;
			}
			this.server.close((err) => {
				if (err) {
					reject(err);
				} else {
					this.server = undefined;
					resolve();
				}
			});
		});
	}

	private buildCourseAverageQuery(dept: string | undefined, id: string | undefined, datasetId: string): any {
		if (!dept) {
			return {
				WHERE: {},
				OPTIONS: {
					COLUMNS: [`${datasetId}_year`, "avgGrade"],
					ORDER: `${datasetId}_year`,
				},
				TRANSFORMATIONS: {
					GROUP: [`${datasetId}_year`],
					APPLY: [
						{
							avgGrade: {
								AVG: `${datasetId}_avg`,
							},
						},
					],
				},
			};
		}
		if (!id) {
			return {
				WHERE: {
					IS: { [`${datasetId}_dept`]: dept },
				},
				OPTIONS: {
					COLUMNS: [`${datasetId}_year`, "avgGrade"],
					ORDER: `${datasetId}_year`,
				},
				TRANSFORMATIONS: {
					GROUP: [`${datasetId}_year`],
					APPLY: [
						{
							avgGrade: {
								AVG: `${datasetId}_avg`,
							},
						},
					],
				},
			};
		}
		return {
			WHERE: {
				AND: [{ IS: { [`${datasetId}_dept`]: dept } }, { IS: { [`${datasetId}_id`]: id } }],
			},
			OPTIONS: {
				COLUMNS: [`${datasetId}_year`, "avgGrade"],
				ORDER: `${datasetId}_year`,
			},
			TRANSFORMATIONS: {
				GROUP: [`${datasetId}_year`],
				APPLY: [
					{
						avgGrade: {
							AVG: `${datasetId}_avg`,
						},
					},
				],
			},
		};
	}

	private buildPassFailQuery(dept: string | undefined, id: string | undefined, datasetId: string): any {
		if (!dept) {
			return {
				WHERE: {},
				OPTIONS: {
					COLUMNS: [`${datasetId}_year`, "totalPass", "totalFail"],
					ORDER: `${datasetId}_year`,
				},
				TRANSFORMATIONS: {
					GROUP: [`${datasetId}_year`],
					APPLY: [
						{
							totalPass: {
								SUM: `${datasetId}_pass`,
							},
						},
						{
							totalFail: {
								SUM: `${datasetId}_fail`,
							},
						},
					],
				},
			};
		}
		if (!id) {
			return {
				WHERE: {
					IS: { [`${datasetId}_dept`]: dept },
				},
				OPTIONS: {
					COLUMNS: [`${datasetId}_year`, "totalPass", "totalFail"],
					ORDER: `${datasetId}_year`,
				},
				TRANSFORMATIONS: {
					GROUP: [`${datasetId}_year`],
					APPLY: [
						{
							totalPass: {
								SUM: `${datasetId}_pass`,
							},
						},
						{
							totalFail: {
								SUM: `${datasetId}_fail`,
							},
						},
					],
				},
			};
		}
		return {
			WHERE: {
				AND: [{ IS: { [`${datasetId}_dept`]: dept } }, { IS: { [`${datasetId}_id`]: id } }],
			},
			OPTIONS: {
				COLUMNS: [`${datasetId}_year`, "totalPass", "totalFail"],
				ORDER: `${datasetId}_year`,
			},
			TRANSFORMATIONS: {
				GROUP: [`${datasetId}_year`],
				APPLY: [
					{
						totalPass: {
							SUM: `${datasetId}_pass`,
						},
					},
					{
						totalFail: {
							SUM: `${datasetId}_fail`,
						},
					},
				],
			},
		};
	}

	private buildEnrollmentQuery(dept: string | undefined, id: string | undefined, datasetId: string): any {
		if (!dept) {
			return {
				WHERE: {},
				OPTIONS: {
					COLUMNS: [`${datasetId}_year`, "totalPass", "totalFail", "totalAudit"],
					ORDER: `${datasetId}_year`,
				},
				TRANSFORMATIONS: {
					GROUP: [`${datasetId}_year`],
					APPLY: [
						{
							totalPass: {
								SUM: `${datasetId}_pass`,
							},
						},
						{
							totalFail: {
								SUM: `${datasetId}_fail`,
							},
						},
						{
							totalAudit: {
								SUM: `${datasetId}_audit`,
							},
						},
					],
				},
			};
		}
		if (!id) {
			return {
				WHERE: {
					IS: { [`${datasetId}_dept`]: dept },
				},
				OPTIONS: {
					COLUMNS: [`${datasetId}_year`, "totalPass", "totalFail", "totalAudit"],
					ORDER: `${datasetId}_year`,
				},
				TRANSFORMATIONS: {
					GROUP: [`${datasetId}_year`],
					APPLY: [
						{
							totalPass: {
								SUM: `${datasetId}_pass`,
							},
						},
						{
							totalFail: {
								SUM: `${datasetId}_fail`,
							},
						},
						{
							totalAudit: {
								SUM: `${datasetId}_audit`,
							},
						},
					],
				},
			};
		}
		return {
			WHERE: {
				AND: [{ IS: { [`${datasetId}_dept`]: dept } }, { IS: { [`${datasetId}_id`]: id } }],
			},
			OPTIONS: {
				COLUMNS: [`${datasetId}_year`, "totalPass", "totalFail", "totalAudit"],
				ORDER: `${datasetId}_year`,
			},
			TRANSFORMATIONS: {
				GROUP: [`${datasetId}_year`],
				APPLY: [
					{
						totalPass: {
							SUM: `${datasetId}_pass`,
						},
					},
					{
						totalFail: {
							SUM: `${datasetId}_fail`,
						},
					},
					{
						totalAudit: {
							SUM: `${datasetId}_audit`,
						},
					},
				],
			},
		};
	}
}
