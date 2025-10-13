import { expect } from "chai";
import { JSONReader } from "../../src/queryEngine/JSONReader";
import { MComparison, SComparison } from "../../src/queryEngine/QueryTypes";
import { InsightError, ResultTooLargeError } from "../../src/controller/IInsightFacade";
import { QueryEngine } from "../../src/queryEngine/QueryEngine";

export interface Section {
	dept: string;
	id: string;
	avg: number;
	instructor: string;
	title: string;
	pass: number;
	fail: number;
	audit: number;
	uuid: string;
	year: number;
}

describe("QueryEngine", function () {
	let engine: QueryEngine;
	let parser: JSONReader;
	const datasets = new Map<string, Section[]>([
		[
			"sections",
			[
				{
					title: "intro biology",
					uuid: "1",
					instructor: "smith, john",
					audit: 1,
					year: 2020,
					id: "100",
					pass: 95,
					fail: 5,
					avg: 85.5,
					dept: "biol",
				},
				{
					title: "intro cpsc",
					uuid: "2",
					instructor: "doe, jane",
					audit: 2,
					year: 2019,
					id: "110",
					pass: 100,
					fail: 0,
					avg: 92.4,
					dept: "cpsc",
				},
				{
					title: "advanced cpsc",
					uuid: "3",
					instructor: "doe, jane",
					audit: 0,
					year: 2020,
					id: "310",
					pass: 85,
					fail: 15,
					avg: 78.9,
					dept: "cpsc",
				},
				{
					title: "math basics",
					uuid: "4",
					instructor: "brown, bob",
					audit: 5,
					year: 2018,
					id: "101",
					pass: 90,
					fail: 10,
					avg: 71.2,
					dept: "math",
				},
			],
		],
	]);

	before(function () {
		engine = new QueryEngine(datasets);
		parser = new JSONReader();
	});

	describe("executeQuery", function () {
		it("should handle empty WHERE clause", async function () {
			const result = await engine.executeQuery({
				WHERE: {},
				OPTIONS: {
					COLUMNS: ["sections_dept", "sections_avg"],
					ORDER: "sections_avg",
				},
			});
			expect(result).to.have.lengthOf(4);
			expect(result[0].sections_avg).to.be.lessThan(result[1].sections_avg as number);
		});

		it("should handle simple IS comparison", async function () {
			const result = await engine.executeQuery({
				WHERE: {
					IS: {
						sections_dept: "cpsc",
					},
				},
				OPTIONS: {
					COLUMNS: ["sections_title", "sections_avg"],
				},
			});
			expect(result).to.have.lengthOf(2);
			expect(result.every((r) => (r.sections_title as string).includes("cpsc"))).to.be.true;
		});

		it("should handle GT comparison", async function () {
			try {
				const result = await engine.executeQuery({
					WHERE: {
						GT: {
							sections_avg: 80,
						},
					},
					OPTIONS: {
						COLUMNS: ["sections_avg"],
						ORDER: "sections_avg",
					},
				});
				expect(result).to.have.lengthOf(2);
				expect(result[0].sections_avg).to.be.greaterThan(80);
			} catch (err) {
				expect.fail("Incorrectly threw and Error of type " + (err as Error).message);
			}
		});

		it("should handle complex AND query", async function () {
			const result = await engine.executeQuery({
				WHERE: {
					AND: [
						{
							IS: {
								sections_dept: "cpsc",
							},
						},
						{
							GT: {
								sections_avg: 75,
							},
						},
					],
				},
				OPTIONS: {
					COLUMNS: ["sections_dept", "sections_avg"],
				},
			});
			expect(result).to.have.lengthOf(2);
			expect(result.every((r) => r.sections_dept === "cpsc" && (r.sections_avg as number) > 75)).to.be.true;
		});

		it("should handle NOT query", async function () {
			const result = await engine.executeQuery({
				WHERE: {
					NOT: {
						IS: {
							sections_dept: "cpsc",
						},
					},
				},
				OPTIONS: {
					COLUMNS: ["sections_dept"],
				},
			});
			expect(result).to.have.lengthOf(2);
			expect(result.every((r) => r.sections_dept !== "cpsc")).to.be.true;
		});

		it("should handle complex OR query", async function () {
			const result = await engine.executeQuery({
				WHERE: {
					OR: [
						{
							GT: {
								sections_avg: 90,
							},
						},
						{
							LT: {
								sections_fail: 10,
							},
						},
					],
				},
				OPTIONS: {
					COLUMNS: ["sections_avg", "sections_fail"],
				},
			});
			expect(result.length).to.be.greaterThan(0);
		});

		it("should reject invalid dataset reference", async function () {
			try {
				await engine.executeQuery({
					WHERE: {
						IS: {
							rooms_name: "DMP_110",
						},
					},
					OPTIONS: {
						COLUMNS: ["rooms_name"],
					},
				});
				expect.fail("Should have thrown InsightError");
			} catch (err) {
				expect(err).to.be.instanceOf(InsightError);
			}
		});

		it("should reject invalid query structure", async function () {
			try {
				await engine.executeQuery({
					INVALID: {},
					OPTIONS: {
						COLUMNS: ["sections_dept"],
					},
				});
				expect.fail("Should have thrown InsightError");
			} catch (err) {
				expect(err).to.be.instanceOf(InsightError);
			}
		});

		it("should handle string wildcards", async function () {
			const result = await engine.executeQuery({
				WHERE: {
					IS: {
						sections_title: "*cp*",
					},
				},
				OPTIONS: {
					COLUMNS: ["sections_title"],
				},
			});
			expect(result.every((r) => (r.sections_title as string).includes("cp"))).to.be.true;
		});

		it("should throw ResultTooLargeError for large results", async function () {
			// Create temporary large dataset
			const largeDataset = new Map([
				[
					"sections",
					Array(5001).fill({
						title: "test",
						uuid: "1",
						instructor: "test",
						audit: 0,
						year: 2020,
						id: "100",
						pass: 95,
						fail: 5,
						avg: 85.5,
						dept: "test",
					}),
				],
			]);

			const largeEngine = new QueryEngine(largeDataset);

			try {
				await largeEngine.executeQuery({
					WHERE: {},
					OPTIONS: {
						COLUMNS: ["sections_dept"],
					},
				});
				expect.fail("Should have thrown ResultTooLargeError");
			} catch (err) {
				expect(err).to.be.instanceOf(ResultTooLargeError);
			}
		});

		it("should handle complex nested query", async function () {
			const result = await engine.executeQuery({
				WHERE: {
					OR: [
						{
							AND: [
								{
									GT: {
										sections_avg: 80,
									},
								},
								{
									IS: {
										sections_dept: "cpsc",
									},
								},
							],
						},
						{
							NOT: {
								LT: {
									sections_pass: 90,
								},
							},
						},
					],
				},
				OPTIONS: {
					COLUMNS: ["sections_dept", "sections_avg", "sections_pass"],
					ORDER: "sections_avg",
				},
			});
			expect(result).to.have.lengthOf.at.least(1);
		});
	});

	describe("RetrieveDatasetID", function () {
		it("should return the correct dataset ID given a Query", function () {
			try {
				const result = engine.retrieveDatasetId(
					parser.parseQuery({
						WHERE: {
							IS: {
								sections_dept: "cpsc",
							},
						},
						OPTIONS: {
							COLUMNS: ["sections_dept", "sections_id"],
							ORDER: "sections_avg",
						},
					})
				);
				expect(result).to.deep.equal("sections");
			} catch (err) {
				expect.fail("Incorrectly threw an Error");
				err;
			}
		});
	});

	describe("RetrieveDatasetID", function () {
		it("should return the correct dataset ID given a Query", function () {
			try {
				const result = engine.retrieveDatasetId(
					parser.parseQuery({
						WHERE: {
							IS: {
								sections_dept: "cpsc",
							},
						},
						OPTIONS: {
							COLUMNS: ["sections_dept", "sections_id"],
							ORDER: "sections_avg",
						},
					})
				);
				expect(result).to.deep.equal("sections");
			} catch (err) {
				expect.fail("Incorrectly threw an Error");
				err;
			}
		});

		it("should reject a query without a dataset in columns", function () {
			try {
				engine.retrieveDatasetId(
					parser.parseQuery({
						WHERE: {
							IS: {
								sections_dept: "cpsc",
							},
						},
						OPTIONS: {
							COLUMNS: ["_dept", "sections_id"],
							ORDER: "sections_avg",
						},
					})
				);

				expect.fail("Should have thrown an error");
			} catch (err) {
				expect(err).to.be.instanceOf(InsightError);
			}
		});
	});

	describe("handleSComparison", function () {
		it("should return a valid list containing one section given a simple SComparison filter", function () {
			let result;
			try {
				result = engine.handleSComparison({
					type: "SCOMPARISON",
					op: "IS",
					key: "sections_dept",
					input: "cpsc",
				} as SComparison);
			} catch (err) {
				expect.fail("Incorrectly threw an Error");
				err;
			}
			expect(result).to.deep.equal([
				{
					audit: 2,
					avg: 92.4,
					dept: "cpsc",
					fail: 0,
					id: "110",
					instructor: "doe, jane",
					pass: 100,
					title: "intro cpsc",
					uuid: "2",
					year: 2019,
				},
				{
					audit: 0,
					avg: 78.9,
					dept: "cpsc",
					fail: 15,
					id: "310",
					instructor: "doe, jane",
					pass: 85,
					title: "advanced cpsc",
					uuid: "3",
					year: 2020,
				},
			]);
		});
	});

	describe("PerformQueryFilter", function () {
		it("should return a valid list containing one section given a simple filter", function () {
			let result;
			try {
				result = engine.performQueryFilter({
					type: "SCOMPARISON",
					op: "IS",
					key: "sections_dept",
					input: "cpsc",
				} as SComparison);
			} catch (err) {
				expect.fail("Incorrectly threw an Error");
				err;
			}
			expect(result).to.deep.equal([
				{
					audit: 2,
					avg: 92.4,
					dept: "cpsc",
					fail: 0,
					id: "110",
					instructor: "doe, jane",
					pass: 100,
					title: "intro cpsc",
					uuid: "2",
					year: 2019,
				},
				{
					audit: 0,
					avg: 78.9,
					dept: "cpsc",
					fail: 15,
					id: "310",
					instructor: "doe, jane",
					pass: 85,
					title: "advanced cpsc",
					uuid: "3",
					year: 2020,
				},
			]);
		});

		it("should work with a simple GT filter", function () {
			try {
				const result = engine.performQueryFilter({
					type: "MCOMPARISON",
					op: "GT",
					key: "sections_avg",
					input: 80,
				} as MComparison);
				expect(result).to.have.lengthOf(2);
			} catch (err) {
				expect.fail("Incorrectly threw an Error ");
				err;
			}
		});
	});

	describe("SortResults", function () {
		it("should return a valid list containing one section given a simple dataset", async function () {
			try {
				const result = await engine.sortResults(
					[
						{
							dept: "cpsc",
							id: "310",
							avg: 89.22,
							instructor: "ellis, shona margaret;graham, sean;sack, fred",
							title: "software",
							pass: 200,
							fail: 5,
							audit: 2,
							uuid: "18086",
							year: 2010,
						},
					],
					{
						columns: [
							"sections_dept",
							"sections_id",
							"sections_avg",
							"sections_instructor",
							"sections_title",
							"sections_pass",
							"sections_fail",
							"sections_audit",
							"sections_uuid",
							"sections_year",
						],
						order: "sections_avg",
					}
				);
				expect(result).to.deep.equal([
					{
						sections_dept: "cpsc",
						sections_id: "310",
						sections_avg: 89.22,
						sections_instructor: "ellis, shona margaret;graham, sean;sack, fred",
						sections_title: "software",
						sections_pass: 200,
						sections_fail: 5,
						sections_audit: 2,
						sections_uuid: "18086",
						sections_year: 2010,
					},
				]);
			} catch (err) {
				expect.fail("Incorrectly threw an Error");
				err;
			}
		});
	});
});
