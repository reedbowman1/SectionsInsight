import { expect } from "chai";
import { JSONReader } from "../../src/queryEngine/JSONReader";
import { QueryValidator } from "../../src/queryEngine/QueryValidator";
import { InsightDatasetKind, InsightError } from "../../src/controller/IInsightFacade";

describe("QueryValidator", function () {
	let validator: QueryValidator;
	let reader: JSONReader;
	before(function () {
		reader = new JSONReader();
		validator = new QueryValidator();
	});
	describe("validateQuery", function () {
		it("should accept a complex room query", function () {
			const res = reader.parseQuery({
				WHERE: {
					AND: [
						{
							IS: {
								rooms_furniture: "*Table*",
							},
						},
						{
							GT: {
								rooms_seats: 50,
							},
						},
						{
							OR: [
								{
									IS: {
										rooms_name: "*CH*",
									},
								},
								{
									GT: {
										rooms_lat: 49.268,
									},
								},
								{
									EQ: {
										rooms_lon: 100,
									},
								},
							],
						},
					],
				},
				OPTIONS: {
					COLUMNS: [
						"rooms_name",
						"rooms_address",
						"rooms_seats",
						"rooms_lat",
						"rooms_fullname",
						"rooms_shortname",
						"rooms_lon",
						"rooms_href",
						"rooms_number",
						"rooms_type",
						"rooms_furniture",
					],
					ORDER: "rooms_seats",
				},
			});
			try {
				validator.validateQuery(
					res,
					new Map<string, { kind: InsightDatasetKind }>([["rooms", { kind: InsightDatasetKind.Rooms }]])
				);
			} catch {
				expect.fail("Should not have thrown an error");
			}
		});
		it("should reject empty columns and empty WHERE", function () {
			const query = reader.parseQuery({
				WHERE: {},
				OPTIONS: {
					COLUMNS: [],
				},
			});

			try {
				validator.validateQuery(
					query,
					new Map<string, { kind: InsightDatasetKind }>([["sections", { kind: InsightDatasetKind.Sections }]])
				);
				expect.fail("Should have thrown an error");
			} catch (err) {
				expect(err).to.be.instanceOf(InsightError);
			}
		});
		it("should accept a query with empty WHERE and a valid COLUMNS", function () {
			const query = reader.parseQuery({
				WHERE: {},
				OPTIONS: {
					COLUMNS: ["sections_dept"],
				},
			});
			try {
				validator.validateQuery(
					query,
					new Map<string, { kind: InsightDatasetKind }>([["sections", { kind: InsightDatasetKind.Sections }]])
				);
			} catch (err) {
				expect.fail("Should not have thrown an error");
				err;
			}
		});

		it("should accept a query with simple IS", function () {
			const query = reader.parseQuery({
				WHERE: {
					IS: {
						sections_dept: "cpsc",
					},
				},
				OPTIONS: {
					COLUMNS: ["sections_dept"],
				},
			});

			try {
				validator.validateQuery(
					query,
					new Map<string, { kind: InsightDatasetKind }>([["sections", { kind: InsightDatasetKind.Sections }]])
				);
			} catch (err) {
				expect.fail("Should not have thrown an error: " + (err as InsightError).message);
				err;
			}
		});

		it("should accept a query with simple IS diff dataset name", function () {
			const query = reader.parseQuery({
				WHERE: {
					IS: {
						ubc_dept: "cpsc",
					},
				},
				OPTIONS: {
					COLUMNS: ["ubc_dept"],
				},
			});

			try {
				validator.validateQuery(
					query,
					new Map<string, { kind: InsightDatasetKind }>([
						["sections", { kind: InsightDatasetKind.Sections }],
						["ubc", { kind: InsightDatasetKind.Sections }],
					])
				);
			} catch (err) {
				expect.fail("Should not have thrown an error");
				err;
			}
		});

		it("should reject a query with an invalid key in COLUMNS", function () {
			const query = reader.parseQuery({
				WHERE: {
					IS: {
						sections_dept: "cpsc",
					},
				},
				OPTIONS: {
					COLUMNS: ["sections_depts"],
				},
			});

			try {
				validator.validateQuery(
					query,
					new Map<string, { kind: InsightDatasetKind }>([["sections", { kind: InsightDatasetKind.Sections }]])
				);
				expect.fail("Should have thrown an error");
			} catch (err) {
				expect(err).to.be.instanceOf(InsightError);
			}
		});

		it("should accept a query with IS with asterisks", function () {
			const query = reader.parseQuery({
				WHERE: {
					IS: {
						sections_dept: "*cpsc*",
					},
				},
				OPTIONS: {
					COLUMNS: ["sections_dept"],
				},
			});

			try {
				validator.validateQuery(
					query,
					new Map<string, { kind: InsightDatasetKind }>([["sections", { kind: InsightDatasetKind.Sections }]])
				);
			} catch (err) {
				expect.fail("Should not have thrown an error");
				err;
			}
		});

		it("should reject an IS query with asterisks in the middle", function () {
			const query = reader.parseQuery({
				WHERE: {
					IS: {
						sections_dept: "*cp*sc*",
					},
				},
				OPTIONS: {
					COLUMNS: ["sections_dept"],
				},
			});

			try {
				validator.validateQuery(
					query,
					new Map<string, { kind: InsightDatasetKind }>([["sections", { kind: InsightDatasetKind.Sections }]])
				);
				expect.fail("Should have thrown an error");
			} catch (err) {
				expect(err).to.be.instanceOf(InsightError);
			}
		});

		it("should reject a query with options not in columns", function () {
			const query = reader.parseQuery({
				WHERE: {},
				OPTIONS: {
					COLUMNS: ["sections_dept"],
					ORDER: "sections_avg",
				},
			});

			try {
				validator.validateQuery(
					query,
					new Map<string, { kind: InsightDatasetKind }>([["sections", { kind: InsightDatasetKind.Sections }]])
				);
				expect.fail("Should have thrown an error");
			} catch (err) {
				expect(err).to.be.instanceOf(InsightError);
			}
		});

		it("should validate a complex query", function () {
			const query = reader.parseQuery({
				WHERE: {
					AND: [
						{
							IS: {
								sections_dept: "cpsc",
							},
						},
						{
							OR: [
								{
									GT: {
										sections_avg: 90,
									},
								},
								{
									LT: {
										sections_avg: 50,
									},
								},
							],
						},
						{
							NOT: {
								EQ: {
									sections_audit: 10,
								},
							},
						},
					],
				},
				OPTIONS: {
					COLUMNS: ["sections_dept"],
					ORDER: "sections_dept",
				},
			});

			try {
				validator.validateQuery(
					query,
					new Map<string, { kind: InsightDatasetKind }>([["sections", { kind: InsightDatasetKind.Sections }]])
				);
			} catch (err) {
				expect.fail("Should not have thrown an error");
				err;
			}
		});

		it("should reject a query with a string in an MComparison", function () {
			const query = reader.parseQuery({
				WHERE: {
					AND: [
						{
							IS: {
								sections_dept: "cpsc",
							},
						},
						{
							OR: [
								{
									GT: {
										sections_avg: 90,
									},
								},
								{
									LT: {
										sections_avg: 50,
									},
								},
							],
						},
						{
							NOT: {
								EQ: {
									sections_audit: "10",
								},
							},
						},
					],
				},
				OPTIONS: {
					COLUMNS: ["sections_dept"],
					ORDER: "sections_dept",
				},
			});

			try {
				validator.validateQuery(
					query,
					new Map<string, { kind: InsightDatasetKind }>([["sections", { kind: InsightDatasetKind.Sections }]])
				);
				expect.fail("Should have thrown an error");
			} catch (err) {
				expect(err).to.be.instanceOf(InsightError);
			}
		});

		it("should reject a query with invalid key in Mcomparison", function () {
			const query = reader.parseQuery({
				WHERE: {
					GT: {
						sections_avgs: 10,
					},
				},
				OPTIONS: {
					COLUMNS: ["sections_dept"],
				},
			});

			try {
				validator.validateQuery(
					query,
					new Map<string, { kind: InsightDatasetKind }>([["sections", { kind: InsightDatasetKind.Sections }]])
				);
				expect.fail("Should have thrown an error");
			} catch (err) {
				expect(err).to.be.instanceOf(InsightError);
			}
		});

		it("should reject a query with invalid key in Scomparison", function () {
			const query = reader.parseQuery({
				WHERE: {
					IS: {
						sections_depts: "CPSC",
					},
				},
				OPTIONS: {
					COLUMNS: ["sections_dept"],
				},
			});

			try {
				validator.validateQuery(
					query,
					new Map<string, { kind: InsightDatasetKind }>([["sections", { kind: InsightDatasetKind.Sections }]])
				);
				expect.fail("Should have thrown an error");
			} catch (err) {
				expect(err).to.be.instanceOf(InsightError);
			}
		});

		it("should accept a query with a wildcard", function () {
			const query = reader.parseQuery({
				WHERE: {
					IS: {
						sections_dept: "cps*",
					},
				},
				OPTIONS: {
					COLUMNS: ["sections_dept"],
				},
			});

			try {
				validator.validateQuery(
					query,
					new Map<string, { kind: InsightDatasetKind }>([["sections", { kind: InsightDatasetKind.Sections }]])
				);
			} catch (err) {
				expect.fail("Should not have thrown an error");
				err;
			}
		});

		it("should reject a query with an asterisk in the middle", function () {
			const query = reader.parseQuery({
				WHERE: {
					IS: {
						sections_dept: "cps*c*",
					},
				},
				OPTIONS: {
					COLUMNS: ["sections_dept"],
				},
			});

			try {
				validator.validateQuery(
					query,
					new Map<string, { kind: InsightDatasetKind }>([["sections", { kind: InsightDatasetKind.Sections }]])
				);
				expect.fail("Should have thrown an error");
			} catch (err) {
				expect(err).to.be.instanceOf(InsightError);
			}
		});

		it("should reject a query with an invalid key no underscore", function () {
			const query = reader.parseQuery({
				WHERE: {
					IS: {
						sectionsdept: "cpsc",
					},
				},
				OPTIONS: {
					COLUMNS: ["sections_dept"],
				},
			});

			try {
				validator.validateQuery(
					query,
					new Map<string, { kind: InsightDatasetKind }>([["sections", { kind: InsightDatasetKind.Sections }]])
				);
				expect.fail("Should have thrown an error");
			} catch (err) {
				expect(err).to.be.instanceOf(InsightError);
			}
		});

		it("should reject a query with an invalid key with extra underscore", function () {
			const query = reader.parseQuery({
				WHERE: {
					IS: {
						sec_tions_dept: "cps*c*",
					},
				},
				OPTIONS: {
					COLUMNS: ["sections_dept"],
				},
			});

			try {
				validator.validateQuery(
					query,
					new Map<string, { kind: InsightDatasetKind }>([["sections", { kind: InsightDatasetKind.Sections }]])
				);
				expect.fail("Should have thrown an error");
			} catch (err) {
				expect(err).to.be.instanceOf(InsightError);
			}
		});

		it("should validate a query with multiple numeric comparisons", function () {
			const query = reader.parseQuery({
				WHERE: {
					AND: [
						{
							GT: {
								sections_avg: 85,
							},
						},
						{
							LT: {
								sections_fail: 10,
							},
						},
						{
							EQ: {
								sections_year: 2020,
							},
						},
					],
				},
				OPTIONS: {
					COLUMNS: ["sections_avg", "sections_fail", "sections_year"],
					ORDER: "sections_avg",
				},
			});
			try {
				validator.validateQuery(
					query,
					new Map<string, { kind: InsightDatasetKind }>([["sections", { kind: InsightDatasetKind.Sections }]])
				);
			} catch (err) {
				expect.fail("Should not have thrown an error");
				err;
			}
		});

		it("should reject a query with mismatched dataset IDs", function () {
			const query = reader.parseQuery({
				WHERE: {
					GT: {
						sections_avg: 90,
					},
				},
				OPTIONS: {
					COLUMNS: ["rooms_fullname"],
					ORDER: "rooms_fullname",
				},
			});
			try {
				validator.validateQuery(
					query,
					new Map<string, { kind: InsightDatasetKind }>([["sections", { kind: InsightDatasetKind.Sections }]])
				);
				expect.fail("Should have thrown an error");
			} catch (err) {
				expect(err).to.be.instanceOf(InsightError);
			}
		});

		it("should validate a query with nested NOT operators", function () {
			const query = reader.parseQuery({
				WHERE: {
					NOT: {
						NOT: {
							NOT: {
								IS: {
									sections_dept: "cpsc",
								},
							},
						},
					},
				},
				OPTIONS: {
					COLUMNS: ["sections_dept"],
				},
			});
			try {
				validator.validateQuery(
					query,
					new Map<string, { kind: InsightDatasetKind }>([["sections", { kind: InsightDatasetKind.Sections }]])
				);
			} catch (err) {
				expect.fail("Should not have thrown an error");
				err;
			}
		});

		it("should reject a query with empty logic comparison array", function () {
			const query = reader.parseQuery({
				WHERE: {
					OR: [],
				},
				OPTIONS: {
					COLUMNS: ["sections_dept"],
				},
			});
			try {
				validator.validateQuery(
					query,
					new Map<string, { kind: InsightDatasetKind }>([["sections", { kind: InsightDatasetKind.Sections }]])
				);
				expect.fail("Should have thrown an error");
			} catch (err) {
				expect(err).to.be.instanceOf(InsightError);
			}
		});

		it("should reject a query with invalid numeric value type", function () {
			const query = reader.parseQuery({
				WHERE: {
					GT: {
						sections_avg: "90.5", // string instead of number
					},
				},
				OPTIONS: {
					COLUMNS: ["sections_avg"],
				},
			});
			try {
				validator.validateQuery(
					query,
					new Map<string, { kind: InsightDatasetKind }>([["sections", { kind: InsightDatasetKind.Sections }]])
				);
				expect.fail("Should have thrown an error");
			} catch (err) {
				expect(err).to.be.instanceOf(InsightError);
			}
		});

		it("should validate a query with deeply nested logic operators", function () {
			const query = reader.parseQuery({
				WHERE: {
					OR: [
						{
							AND: [
								{
									GT: {
										sections_avg: 90,
									},
								},
								{
									NOT: {
										IS: {
											sections_dept: "math",
										},
									},
								},
							],
						},
						{
							AND: [
								{
									LT: {
										sections_fail: 5,
									},
								},
								{
									EQ: {
										sections_year: 2020,
									},
								},
							],
						},
					],
				},
				OPTIONS: {
					COLUMNS: ["sections_dept", "sections_avg", "sections_fail"],
					ORDER: "sections_avg",
				},
			});
			try {
				validator.validateQuery(
					query,
					new Map<string, { kind: InsightDatasetKind }>([["sections", { kind: InsightDatasetKind.Sections }]])
				);
			} catch (err) {
				expect.fail("Should not have thrown an error");
				err;
			}
		});

		it("should reject a query with invalid wildcard pattern in IS", function () {
			const query = reader.parseQuery({
				WHERE: {
					IS: {
						sections_dept: "cp*sc*s", // invalid middle wildcard
					},
				},
				OPTIONS: {
					COLUMNS: ["sections_dept"],
				},
			});
			try {
				validator.validateQuery(
					query,
					new Map<string, { kind: InsightDatasetKind }>([["sections", { kind: InsightDatasetKind.Sections }]])
				);
				expect.fail("Should have thrown an error");
			} catch (err) {
				expect(err).to.be.instanceOf(InsightError);
			}
		});

		it("should reject a query with invalid keys inside object", function () {
			try {
				const query = reader.parseQuery({
					WHERE: {
						IS: {
							sections_dept: "cpsc",
							sections_avg: 90,
						},
					},
					OPTIONS: {
						COLUMNS: ["sections_dept"],
					},
				});
				validator.validateQuery(
					query,
					new Map<string, { kind: InsightDatasetKind }>([["sections", { kind: InsightDatasetKind.Sections }]])
				);
				expect.fail("Should have thrown an error");
			} catch (err) {
				expect(err).to.be.instanceOf(InsightError);
			}
		});

		it("should reject a query with invalid data in NOT", function () {
			try {
				const query = reader.parseQuery({
					WHERE: {
						NOT: "test",
					},
					OPTIONS: {
						COLUMNS: ["sections_dept"],
					},
				});
				validator.validateQuery(
					query,
					new Map<string, { kind: InsightDatasetKind }>([["sections", { kind: InsightDatasetKind.Sections }]])
				);
				expect.fail("Should have thrown an error");
			} catch (err) {
				expect(err).to.be.instanceOf(InsightError);
			}
		});

		it("should reject a query with no object inside", function () {
			try {
				const query = reader.parseQuery({
					WHERE: "query",
				});
				validator.validateQuery(
					query,
					new Map<string, { kind: InsightDatasetKind }>([["sections", { kind: InsightDatasetKind.Sections }]])
				);
				expect.fail("Should have thrown an error");
			} catch (err) {
				expect(err).to.be.instanceOf(InsightError);
			}
		});

		it("should validate an IS query with asterisks", function () {
			const query = reader.parseQuery({
				WHERE: {
					IS: {
						sections_dept: "*cpsc*",
					},
				},
				OPTIONS: {
					COLUMNS: ["sections_dept"],
				},
			});
			try {
				validator.validateQuery(
					query,
					new Map<string, { kind: InsightDatasetKind }>([["sections", { kind: InsightDatasetKind.Sections }]])
				);
			} catch (err) {
				expect.fail("Should not have thrown");
				err;
			}
		});

		it("should validate a simple TRANSFORMATION query", function () {
			const query = reader.parseQuery({
				WHERE: {
					IS: {
						sections_dept: "cpsc",
					},
				},
				OPTIONS: {
					COLUMNS: ["sections_dept"],
				},
				TRANSFORMATIONS: {
					GROUP: ["sections_dept"],
					APPLY: [],
				},
			});
			try {
				validator.validateQuery(
					query,
					new Map<string, { kind: InsightDatasetKind }>([["sections", { kind: InsightDatasetKind.Sections }]])
				);
			} catch (err) {
				expect.fail("Should not have thrown");
				err;
			}
		});

		it("should validate a simple APPLY query", function () {
			const query = reader.parseQuery({
				WHERE: {
					IS: {
						sections_dept: "cpsc",
					},
				},
				OPTIONS: {
					COLUMNS: ["sections_dept", "sections_id", "overallAvg"],
					ORDER: "sections_id",
				},
				TRANSFORMATIONS: {
					GROUP: ["sections_dept", "sections_id"],
					APPLY: [
						{
							overallAvg: {
								AVG: "sections_avg",
							},
						},
					],
				},
			});
			try {
				validator.validateQuery(
					query,
					new Map<string, { kind: InsightDatasetKind }>([["sections", { kind: InsightDatasetKind.Sections }]])
				);
			} catch (err) {
				expect.fail("Should not have thrown: " + (err as InsightError).message);
				err;
			}
		});

		it("should reject query with COLUMNS not in GROUP", function () {
			const query = reader.parseQuery({
				WHERE: {
					IS: {
						sections_dept: "cpsc",
					},
				},
				OPTIONS: {
					COLUMNS: ["sections_dept", "sections_avg"],
				},
				TRANSFORMATIONS: {
					GROUP: ["sections_dept"],
					APPLY: [],
				},
			});
			try {
				validator.validateQuery(
					query,
					new Map<string, { kind: InsightDatasetKind }>([["sections", { kind: InsightDatasetKind.Sections }]])
				);
				expect.fail("Should have thrown");
			} catch (err) {
				expect(err).to.be.instanceOf(InsightError);
			}
		});

		it("should validate simple Sort", function () {
			const query = reader.parseQuery({
				WHERE: {
					IS: {
						sections_dept: "cpsc",
					},
				},
				OPTIONS: {
					COLUMNS: ["sections_dept", "sections_avg"],
					ORDER: { dir: "UP", keys: ["sections_avg"] },
				},
			});
			try {
				validator.validateQuery(
					query,
					new Map<string, { kind: InsightDatasetKind }>([["sections", { kind: InsightDatasetKind.Sections }]])
				);
			} catch (err) {
				expect.fail("Should not have thrown: " + (err as InsightError).message);
			}
		});

		it("should reject Sort with invalid dir", function () {
			const query = reader.parseQuery({
				WHERE: {
					IS: {
						sections_dept: "cpsc",
					},
				},
				OPTIONS: {
					COLUMNS: ["sections_dept", "sections_avg"],
					ORDER: { dir: "U", keys: ["sections_avg"] },
				},
			});
			try {
				validator.validateQuery(
					query,
					new Map<string, { kind: InsightDatasetKind }>([["sections", { kind: InsightDatasetKind.Sections }]])
				);
				expect.fail("Should  have thrown");
			} catch (err) {
				expect(err).to.be.instanceOf(InsightError);
			}
		});

		it("should reject Sort with invalid keys", function () {
			const query = reader.parseQuery({
				WHERE: {
					IS: {
						sections_dept: "cpsc",
					},
				},
				OPTIONS: {
					COLUMNS: ["sections_dept", "sections_avg"],
					ORDER: { dir: "U", keys: 5 },
				},
			});
			const query2 = reader.parseQuery({
				WHERE: {
					IS: {
						sections_dept: "cpsc",
					},
				},
				OPTIONS: {
					COLUMNS: ["sections_dept", "sections_avg"],
					ORDER: { dir: "DOWN", keys: ["s"] },
				},
			});
			const query3 = reader.parseQuery({
				WHERE: {
					IS: {
						sections_dept: "cpsc",
					},
				},
				OPTIONS: {
					COLUMNS: ["sections_dept", "sections_avg"],
					ORDER: { dir: "UP", keys: [] },
				},
			});
			const query4 = reader.parseQuery({
				WHERE: {
					IS: {
						sections_dept: "cpsc",
					},
				},
				OPTIONS: {
					COLUMNS: ["sections_dept", "sections_avg"],
					ORDER: { dir: "DOWN", keys: ["sections_dept", "sections_hehe"] },
				},
			});
			try {
				validator.validateQuery(
					query,
					new Map<string, { kind: InsightDatasetKind }>([["sections", { kind: InsightDatasetKind.Sections }]])
				);
				expect.fail("Should  have thrown");
			} catch (err) {
				expect(err).to.be.instanceOf(InsightError);
			}
			try {
				validator.validateQuery(
					query2,
					new Map<string, { kind: InsightDatasetKind }>([["sections", { kind: InsightDatasetKind.Sections }]])
				);
				expect.fail("Should  have thrown");
			} catch (err) {
				expect(err).to.be.instanceOf(InsightError);
			}
			try {
				validator.validateQuery(
					query3,
					new Map<string, { kind: InsightDatasetKind }>([["sections", { kind: InsightDatasetKind.Sections }]])
				);
				expect.fail("Should  have thrown");
			} catch (err) {
				expect(err).to.be.instanceOf(InsightError);
			}
			try {
				validator.validateQuery(
					query4,
					new Map<string, { kind: InsightDatasetKind }>([["sections", { kind: InsightDatasetKind.Sections }]])
				);
				expect.fail("Should  have thrown");
			} catch (err) {
				expect(err).to.be.instanceOf(InsightError);
			}
		});
	});

	describe("getSInputString", function () {
		it("should remove asterisks from both ends of a string", function () {
			const input = "*hello*";
			const result = validator.getSInputString(input);
			expect(result).to.equal("hello");
		});
		it("should remove asterisk from the start of a string", function () {
			const input = "*hello";
			const result = validator.getSInputString(input);
			expect(result).to.equal("hello");
		});
		it("should remove asterisk from the end of a string", function () {
			const input = "hello*";
			const result = validator.getSInputString(input);
			expect(result).to.equal("hello");
		});
		it("should return the same string if there are no asterisks", function () {
			const input = "hello";
			const result = validator.getSInputString(input);
			expect(result).to.equal("hello");
		});
	});

	// describe("validateKeyId", function () {
	// 	it("should return true for valid key with existing dataset id", async function () {
	// 		const key = "sections_dept";
	// 		try {
	// 			validator.validateKeyId(key);
	// 		} catch (err) {
	// 			expect.fail("Should not have thrown an error");
	// 			err;
	// 		}
	// 	});
	// 	it("should return false for valid key with non-existing dataset id", async function () {
	// 		const key = "nonexistent_dept";
	// 		try {
	// 			validator.validateKeyId(key);
	// 			expect.fail("Should have thrown an error");
	// 		} catch (err) {
	// 			expect(err).to.be.instanceOf(InsightError);
	// 		}
	// 	});
	// });

	// describe("parseKey", function () {
	// 	it("should correctly parse a valid key", function () {
	// 		const key = "sections_dept";
	// 		const result = validator.parseKey(key);
	// 		expect(result).to.deep.equal(["sections", "dept"]);
	// 	});
	// 	it("should return an empty array for an invalid key", function () {
	// 		const key = "invalidkey";
	// 		const result = validator.parseKey(key);
	// 		expect(result).to.deep.equal([]);
	// 	});
	// });

	// describe("validateOptions", function () {
	// 	it("should validate options with valid columns and no order", async function () {
	// 		const options = reader.parseOptions({
	// 			COLUMNS: ["sections_dept", "sections_id"],
	// 		});
	// 		const result = await validator.validateOptions(options);
	// 		expect(result).to.equal(true);
	// 	});
	// 	it("should validate options with valid columns and valid order", async function () {
	// 		const options = reader.parseOptions({
	// 			COLUMNS: ["sections_dept", "sections_id"],
	// 			ORDER: "sections_id",
	// 		});
	// 		const result = await validator.validateOptions(options);
	// 		expect(result).to.equal(true);
	// 	});
	// 	it("should invalidate options with valid columns and invalid order", async function () {
	// 		const options = reader.parseOptions({
	// 			COLUMNS: ["sections_dept", "sections_id"],
	// 			ORDER: "sections_avg",
	// 		});
	// 		const result = await validator.validateOptions(options);
	// 		expect(result).to.equal(false);
	// 	});
	// 	it("should invalidate options with an invalid column", async function () {
	// 		const options = reader.parseOptions({
	// 			COLUMNS: ["sections_dept", "invalid_id"],
	// 		});
	// 		const result = await validator.validateOptions(options);
	// 		expect(result).to.equal(false);
	// 	});
	// });
});
