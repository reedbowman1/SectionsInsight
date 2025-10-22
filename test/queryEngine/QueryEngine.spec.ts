import { expect } from "chai";
import { JSONReader } from "../../src/queryEngine/JSONReader";
import { MComparison, SComparison } from "../../src/queryEngine/QueryTypes";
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
	const dataset: Section[] = [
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
	];

	before(function () {
		engine = new QueryEngine();
		parser = new JSONReader();
	});

	beforeEach(function () {
		engine.setDataset(dataset);
	});

	describe("performQuery", function () {
		it("should accept a valid simple group", function () {
			const result = engine.performQuery(
				parser.parseQuery({
					WHERE: {},
					OPTIONS: {
						COLUMNS: ["sections_dept"],
						ORDER: "sections_avg",
					},
					TRANSFORMATIONS: {
						GROUP: ["sections_dept"],
						APPLY: [],
					},
				}),
				dataset
			);
			expect(result).to.have.lengthOf(3);
		});

		it("should accept a valid simple group", function () {
			const result = engine.performQuery(
				parser.parseQuery({
					WHERE: {},
					OPTIONS: {
						COLUMNS: ["sections_dept"],
						ORDER: "sections_avg",
					},
					TRANSFORMATIONS: {
						GROUP: ["sections_dept"],
						APPLY: [],
					},
				}),
				dataset
			);
			expect(result).to.have.lengthOf(3);
		});
	});

	describe("performQueryFilter", function () {
		it("should handle empty WHERE clause", function () {
			const result = engine.performQueryFilter(
				parser.parseQuery({
					WHERE: {},
					OPTIONS: {
						COLUMNS: ["sections_dept", "sections_avg"],
						ORDER: "sections_avg",
					},
				}).body.where
			);
			expect(result).to.have.lengthOf(4);
		});

		it("should handle simple IS comparison", function () {
			const result = engine.performQueryFilter(
				parser.parseQuery({
					WHERE: {
						IS: {
							sections_dept: "cpsc",
						},
					},
					OPTIONS: {
						COLUMNS: ["sections_title", "sections_avg"],
					},
				}).body.where
			);
			expect(result).to.have.lengthOf(2);
		});

		it("should handle GT comparison", function () {
			try {
				const result = engine.performQueryFilter(
					parser.parseQuery({
						WHERE: {
							GT: {
								sections_avg: 80,
							},
						},
						OPTIONS: {
							COLUMNS: ["sections_avg"],
							ORDER: "sections_avg",
						},
					}).body.where
				);
				expect(result).to.have.lengthOf(2);
			} catch (err) {
				expect.fail("Incorrectly threw and Error of type " + (err as Error).message);
			}
		});

		it("should handle complex AND query", function () {
			const result = engine.performQueryFilter(
				parser.parseQuery({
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
				}).body.where
			);
			expect(result).to.have.lengthOf(2);
		});

		it("should handle NOT query", function () {
			const result = engine.performQueryFilter(
				parser.parseQuery({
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
				}).body.where
			);
			expect(result).to.have.lengthOf(2);
		});

		it("should handle complex OR query", function () {
			const result = engine.performQueryFilter(
				parser.parseQuery({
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
				}).body.where
			);
			expect(result.length).to.be.greaterThan(0);
		});

		// it("should handle string wildcards", function () {
		// 	const result = engine.performQueryFilter(
		// 		parser.parseQuery({
		// 			WHERE: {
		// 				IS: {
		// 					sections_title: "*cp*",
		// 				},
		// 			},
		// 			OPTIONS: {
		// 				COLUMNS: ["sections_title"],
		// 			},
		// 		}).body.where
		// 	);
		// 	expect(result).to.have.lengthOf(2);
		// });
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
		it("should return a valid list containing one section given a simple dataset", function () {
			try {
				const result = engine.sortResults(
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
