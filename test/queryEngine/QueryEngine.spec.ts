import { expect } from "chai";
import { JSONReader } from "../../src/queryEngine/JSONReader";
import { SComparison } from "../../src/queryEngine/QueryTypes";
import { InsightError } from "../../src/controller/IInsightFacade";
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
					title: "vascular plants",
					uuid: "18086",
					instructor: "ellis, shona margaret;graham, sean;sack, fred",
					audit: 1,
					year: 2007,
					id: "210",
					pass: 161,
					fail: 5,
					avg: 70.76,
					dept: "biol",
				},
				{
					title: "vascular plants",
					uuid: "18089",
					instructor: "ellis, shona margaret;graham, sean;sack, fred",
					audit: 0,
					year: 2008,
					id: "210",
					pass: 161,
					fail: 5,
					avg: 91.9,
					dept: "biol",
				},
				{
					title: "software",
					uuid: "18086",
					instructor: "ellis, shona margaret;graham, sean;sack, fred",
					audit: 2,
					year: 2010,
					id: "310",
					pass: 200,
					fail: 5,
					avg: 89.22,
					dept: "cpsc",
				},
			],
		],
	]);

	before(function () {
		engine = new QueryEngine(datasets);
		parser = new JSONReader();
	});

	describe("executeQuery", async function () {
		it("should return a valid list containing one section given a simple dataset", async function () {
			try {
				const result = await engine.executeQuery({
					WHERE: {
						IS: {
							sections_dept: "cpsc",
						},
					},
					OPTIONS: {
						COLUMNS: ["sections_dept", "sections_id"],
						ORDER: "sections_id",
					},
				});
				expect(result).to.deep.equal([
					{
						sections_dept: "cpsc",
						sections_id: "310",
					},
				]);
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
			try {
				const result = engine.handleSComparison({
					type: "SCOMPARISON",
					op: "IS",
					key: "sections_dept",
					input: "cpsc",
				} as SComparison);
				expect(result).to.deep.equal([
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
				]);
			} catch (err) {
				expect.fail("Incorrectly threw an Error");
				err;
			}
		});
	});

	describe("PerformQueryFilter", function () {
		it("should return a valid list containing one section given a simple filter", function () {
			try {
				const result = engine.performQueryFilter({
					type: "SCOMPARISON",
					op: "IS",
					key: "sections_dept",
					input: "cpsc",
				} as SComparison);
				expect(result).to.deep.equal([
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
				]);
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
