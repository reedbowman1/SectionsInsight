import { Filter, LogicComparison, Query, MComparison, SComparison, Options } from "./QueryTypes";
//import { IInsightFacade, InsightDataset } from "../controller/IInsightFacade";

export class QueryValidator {
	//private insightFacade: IInsightFacade;

	// constructor(insightFacade: IInsightFacade) {
	// 	this.insightFacade = insightFacade;
	// }

	public async validateQuery(query: Query): Promise<boolean> {
		if (query.body.where.type === "EMPTY") {
			return true;
		}
		return (await this.validateFilter(query.body.where)) && this.validateOptions(query.options);
	}
	private async validateOptions(options: Options): Promise<boolean> {
		const validKeys = ["dept", "id", "instructor", "title", "uuid", "avg", "pass", "fail", "audit", "year"];
		for (const key of options.columns) {
			const keyField = this.parseKey(key).at(1);
			if (typeof keyField !== "string" || !validKeys.includes(keyField)) {
				return false;
			}
			if (!(await this.validateKeyId(key))) {
				return false;
			}
		}
		if (options.order) {
			const orderField = this.parseKey(options.order).at(1);
			if (typeof orderField !== "string" || !validKeys.includes(orderField)) {
				return false;
			}
			return await this.validateKeyId(options.order);
		}
		return true;
	}

	private async validateFilter(filter: Filter): Promise<boolean> {
		switch (filter.type) {
			case "LOGIC":
				for (const subFilter of (filter as LogicComparison).filterList) {
					if (!(await this.validateFilter(subFilter))) {
						return false;
					}
				}
				return true;

			case "NEGATION":
				return this.validateFilter(filter);

			case "MCOMPARISON":
				const mFilter = filter as MComparison;
				if (mFilter.op !== "LT" && mFilter.op !== "GT" && mFilter.op !== "EQ") {
					return false;
				}
				if (typeof mFilter.input !== "number") {
					return false;
				}
				const mField = this.parseKey(mFilter.key).at(1);
				if (mField !== "avg" && mField !== "pass" && mField !== "fail" && mField !== "audit" && mField !== "year") {
					return false;
				}
				return this.validateKeyId(mFilter.key);

			case "SCOMPARISON":
				const sFilter = filter as SComparison;
				if (sFilter.op !== "IS") {
					return false;
				}
				if (!this.getSInputString(sFilter.input).includes("*")) {
					return false;
				}
				const sField = this.parseKey(sFilter.key).at(1);
				if (
					sField !== "dept" &&
					sField !== "id" &&
					sField !== "instructor" &&
					sField !== "title" &&
					sField !== "uuid"
				) {
					return false;
				}
				return this.validateKeyId(sFilter.key);

			default:
				return false;
		}
	}
	private parseKey(key: string): string[] {
		const parts = key.split("_");
		if (parts.length !== 2) {
			return [];
		}
		return parts;
	}

	private getSInputString(input: string): string {
		// Check if string starts AND ends with asterisk
		if (input.startsWith("*") && input.endsWith("*")) {
			return input.slice(1, -1);
		}

		// Check if string only starts with asterisk
		if (input.startsWith("*")) {
			return input.slice(1);
		}

		// Check if string only ends with asterisk
		if (input.endsWith("*")) {
			return input.slice(0, -1);
		}

		// String contains no asterisks
		return input;
	}

	private async validateKeyId(key: string): Promise<boolean> {
		const id = this.parseKey(key).at(0);
		// try {
		// 	const datasets = await this.insightFacade.listDatasets();
		// 	return datasets.some((dataset) => dataset.id === id);
		// } catch (error) {
		// 	return false;
		// }
		return id === "sections";
	}
}
