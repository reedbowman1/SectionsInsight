import { expect } from "chai";
import { JSONReader } from "../../src/queryEngine/JSONReader";
import { LogicComparison, Negation, SComparison, Sort } from "../../src/queryEngine/QueryTypes";
import { InsightError } from "../../src/controller/IInsightFacade";

describe("JSONReader", function () {
	let reader: JSONReader;
	before(function () {
		reader = new JSONReader();
	});
	describe("parseQuery", function () {
		it("should reject an empty query", () => {
			try {
				reader.parseQuery(null);
				expect.fail("Should have thrown an error");
			} catch (err) {
				expect(err).to.be.instanceOf(InsightError);
			}
		});

		it("should reject a non-object query", () => {
			try {
				reader.parseQuery("hello");
				expect.fail("Should have thrown an error");
			} catch (err) {
				expect(err).to.be.instanceOf(InsightError);
			}
		});

		it("should reject a non-object query", () => {
			try {
				reader.parseQuery("hello");
				expect.fail("Should have thrown an error");
			} catch (err) {
				expect(err).to.be.instanceOf(InsightError);
			}
		});

		it("should reject a query not containing WHERE", () => {
			try {
				reader.parseQuery({
					IS: {
						sections_dept: "cps*",
					},

					OPTIONS: {
						COLUMNS: ["sections_dept"],
					},
				});
				expect.fail("Should have thrown an error");
			} catch (err) {
				expect(err).to.be.instanceOf(InsightError);
			}
		});

		it("should reject a query not containing OPTIONS", () => {
			try {
				reader.parseQuery({
					WHERE: {
						IS: {
							sections_dept: "cps*",
						},
					},
				});
				expect.fail("Should have thrown an error");
			} catch (err) {
				expect(err).to.be.instanceOf(InsightError);
			}
		});

		it("should reject a query with extra keys", () => {
			try {
				reader.parseQuery({
					WHERE: {
						IS: {
							sections_dept: "cps*",
						},
					},
					OPTIONS: {
						COLUMNS: ["sections_dept"],
					},
					EXTRA: "field",
				});
				expect.fail("Should have thrown an error");
			} catch (err) {
				expect(err).to.be.instanceOf(InsightError);
			}
		});

		it("should return a valid query with simple TRANSFORMATIONS", () => {
			let result;
			try {
				result = reader.parseQuery({
					WHERE: {
						IS: {
							sections_dept: "cps*",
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
			} catch (err) {
				expect.fail(typeof err + (err as Error).message);
				err;
			}
			expect(result.transformations).to.deep.equal({
				group: ["sections_dept"],
				apply: [],
			});
		});

		it("should return a valid query with multiple GROUPS", () => {
			let result;
			try {
				result = reader.parseQuery({
					WHERE: {
						IS: {
							sections_dept: "cps*",
						},
					},
					OPTIONS: {
						COLUMNS: ["sections_dept", "sections_id"],
					},
					TRANSFORMATIONS: {
						GROUP: ["sections_dept", "sections_id"],
						APPLY: [],
					},
				});
			} catch (err) {
				expect.fail(typeof err + (err as Error).message);
				err;
			}
			expect(result.transformations).to.deep.equal({
				group: ["sections_dept", "sections_id"],
				apply: [],
			});
		});

		it("should return a valid query with simple APPLY", () => {
			let result;
			try {
				result = reader.parseQuery({
					WHERE: {
						IS: {
							sections_dept: "cpsc",
						},
					},
					OPTIONS: {
						COLUMNS: ["sections_dept", "overallAvg"],
					},
					TRANSFORMATIONS: {
						GROUP: ["sections_dept"],
						APPLY: [
							{
								overallAvg: {
									AVG: "sections_avg",
								},
							},
						],
					},
				});
			} catch (err) {
				expect.fail(typeof err + (err as Error).message);
			}
			expect(result.transformations).to.deep.equal({
				group: ["sections_dept"],
				apply: [
					{
						applyKey: "overallAvg",
						applyToken: "AVG",
						field: "sections_avg",
					},
				],
			});
		});

		it("should reject a query with invalid TRANSFORMATIONS", () => {
			try {
				reader.parseQuery({
					WHERE: {
						IS: {
							sections_dept: "cps*",
						},
					},
					OPTIONS: {
						COLUMNS: ["sections_dept"],
					},
					TRANSFORMATIONS: "test",
				});
				expect.fail("Should have thrown an error");
			} catch (err) {
				expect((err as InsightError).message).to.deep.equal("TRANSFORMATIONS not well typed");
				err;
			}
		});

		it("should reject a query with non-array APPLY", () => {
			try {
				reader.parseQuery({
					WHERE: {
						IS: {
							sections_dept: "cps*",
						},
					},
					OPTIONS: {
						COLUMNS: ["sections_dept"],
					},
					TRANSFORMATIONS: {
						GROUP: ["sections_dept"],
						APPLY: "test",
					},
				});
				expect.fail("Should have thrown an error");
			} catch (err) {
				expect((err as InsightError).message).to.deep.equal("APPLY must be an array");
				err;
			}
		});

		it("should reject a query with non-object ApplyRule", () => {
			try {
				reader.parseQuery({
					WHERE: {
						IS: {
							sections_dept: "cps*",
						},
					},
					OPTIONS: {
						COLUMNS: ["sections_dept"],
					},
					TRANSFORMATIONS: {
						GROUP: ["sections_dept"],
						APPLY: [
							{
								overallAvg: {
									AVG: "sections_avg",
								},
							},
							"test",
						],
					},
				});
				expect.fail("Should have thrown an error");
			} catch (err) {
				expect((err as InsightError).message).to.deep.equal("Invalid APPLY rule");
				err;
			}
		});

		it("should reject a query with non-object ApplyRule value", () => {
			try {
				reader.parseQuery({
					WHERE: {
						IS: {
							sections_dept: "cps*",
						},
					},
					OPTIONS: {
						COLUMNS: ["sections_dept"],
					},
					TRANSFORMATIONS: {
						GROUP: ["sections_dept"],
						APPLY: [
							{
								overallAvg: "sections_avg",
							},
						],
					},
				});
				expect.fail("Should have thrown an error");
			} catch (err) {
				expect((err as InsightError).message).to.deep.equal("APPLY rule value must be an object");
				err;
			}
		});

		it("should reject a query with empty array GROUP", () => {
			try {
				reader.parseQuery({
					WHERE: {
						IS: {
							sections_dept: "cps*",
						},
					},
					OPTIONS: {
						COLUMNS: ["sections_dept"],
					},
					TRANSFORMATIONS: {
						GROUP: [],
						APPLY: [],
					},
				});
				expect.fail("Should have thrown an error");
			} catch (err) {
				expect((err as InsightError).message).to.deep.equal("GROUP must be a non-empty array");
				err;
			}
			try {
				reader.parseQuery({
					WHERE: {
						IS: {
							sections_dept: "cps*",
						},
					},
					OPTIONS: {
						COLUMNS: ["sections_dept"],
					},
					TRANSFORMATIONS: {
						GROUP: "test",
						APPLY: [],
					},
				});
				expect.fail("Should have thrown an error");
			} catch (err) {
				expect((err as InsightError).message).to.deep.equal("GROUP must be a non-empty array");
				err;
			}
		});

		it("should return a valid query for a valid input", () => {
			try {
				const result = reader.parseQuery({
					WHERE: {
						IS: {
							sections_dept: "cps*",
						},
					},
					OPTIONS: {
						COLUMNS: ["sections_dept"],
					},
				});
				expect(result.body.where.op).to.deep.equal("IS");
				expect((result.body.where as SComparison).input).to.deep.equal("cps*");
				expect((result.body.where as SComparison).key).to.deep.equal("sections_dept");
				expect(result.options.columns).to.deep.equal(["sections_dept"]);
			} catch (err) {
				expect.fail("Incorrectly threw an Error");
				err;
			}
		});

		it("should return a valid query for a valid complex input", () => {
			try {
				const result = reader.parseQuery({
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
						ORDER: "sections_avg",
					},
				});
				expect(result.body.where.op).to.deep.equal("AND");
				expect((result.body.where as LogicComparison).filterList.at(0)?.op).to.deep.equal("IS");
				expect((result.body.where as LogicComparison).filterList.at(1)?.op).to.deep.equal("OR");
				expect(
					((result.body.where as LogicComparison).filterList.at(1) as LogicComparison).filterList.at(0)?.op
				).to.deep.equal("GT");
				expect(
					((result.body.where as LogicComparison).filterList.at(1) as LogicComparison).filterList.at(1)?.op
				).to.deep.equal("LT");
				expect((result.body.where as LogicComparison).filterList.at(2)?.op).to.deep.equal("NOT");
			} catch (err) {
				expect.fail("Incorrectly threw an Error");
				err;
			}
		});

		it("should reject a query with a non-object WHERE", () => {
			try {
				reader.parseQuery({
					WHERE: "test",
				});
				expect.fail("Should have thrown an error");
			} catch (err) {
				expect(err).to.be.instanceOf(InsightError);
			}
		});
	});

	describe("parseFilter", function () {
		it("should parse an empty filter as match all", () => {
			let result;
			try {
				result = reader.parseFilter({});
			} catch (err) {
				expect.fail("Incorrectly threw an Error");
				err;
			}
			//console.log(result);
			expect(result.type).to.deep.equal("EMPTY");
		});

		it("should return the correct filter type for a simple LOGICCOMPARISON", () => {
			let result;
			try {
				result = reader.parseFilter({ AND: [] });
			} catch (err) {
				expect.fail("Incorrectly threw an Error");
				err;
			}
			//console.log(result);
			expect(result.type).to.deep.equal("LOGIC");
		});

		it("should return the correct filter type for a simple IS", () => {
			let result;
			try {
				result = reader.parseFilter({ IS: { sections_id: "cpsc" } });
			} catch (err) {
				expect.fail("Incorrectly threw an Error");
				err;
			}
			//console.log(result);
			expect(result.type).to.deep.equal("SCOMPARISON");
		});

		it("should return the correct filter type for a simple MCOMPARISON", () => {
			let result;
			try {
				result = reader.parseFilter({ GT: { sections_avg: 90 } });
			} catch (err) {
				expect.fail("Incorrectly threw an Error");
				err;
			}
			//console.log(result);
			expect(result.type).to.deep.equal("MCOMPARISON");
		});

		it("should return a valid nested IS inside a NOT", () => {
			let result;
			try {
				result = reader.parseFilter({ NOT: { IS: { courses_dept: "cpsc" } } });
			} catch (err) {
				expect.fail("Incorrectly threw an Error");
				err;
			}
			//console.log(result);
			expect(result.type).to.deep.equal("NEGATION");
			expect((result as Negation).filter.type).to.deep.equal("SCOMPARISON");
		});

		it("should reject with an invalid filter", () => {
			try {
				reader.parseFilter({ NOT: { ARE: { sections_id: "cpsc" } } });
				expect.fail();
			} catch (err) {
				expect(err).to.be.instanceOf(InsightError);
			}
		});
	});

	describe("parseOptions", function () {
		it("should return a valid options interface given no order and one column", function () {
			try {
				const result = reader.parseOptions({ COLUMNS: ["sections_id"] });
				expect(result.order).to.deep.equal(undefined);
				expect(result.columns).to.deep.equal(["sections_id"]);
			} catch (err) {
				expect.fail();
				err;
			}
		});

		it("should return a valid options interface given order with Sort object", function () {
			try {
				const result = reader.parseOptions({ COLUMNS: ["sections_id"], ORDER: { dir: "UP", keys: ["sections_id"] } });
				expect(typeof result.order === "object");
				expect((result.order as Sort).dir).to.deep.equal("UP");
				expect((result.order as Sort).keys).to.deep.equal(["sections_id"]);
				expect(result.columns).to.deep.equal(["sections_id"]);
			} catch (err) {
				expect.fail();
				err;
			}
		});

		it("should reject an invalid ORDER type", function () {
			try {
				reader.parseOptions({ COLUMNS: ["sections_id"], ORDER: 5 });
				expect.fail("Should have thrown");
			} catch (err) {
				expect(err).to.be.instanceOf(InsightError);
				expect((err as InsightError).message).to.deep.equal("Invalid ORDER type");
				err;
			}
		});

		it("should reject an invalid Sort", function () {
			try {
				reader.parseOptions({ COLUMNS: ["sections_id"], ORDER: { keys: ["sections_id"] } });
				expect.fail("Should have thrown");
			} catch (err) {
				expect(err).to.be.instanceOf(InsightError);
				expect((err as InsightError).message).to.deep.equal("ORDER missing 'dir' key");
				err;
			}

			try {
				reader.parseOptions({ COLUMNS: ["sections_id"], ORDER: { dir: "UP" } });
				expect.fail("Should have thrown");
			} catch (err) {
				expect(err).to.be.instanceOf(InsightError);
				expect((err as InsightError).message).to.deep.equal("ORDER missing 'keys' key");
				err;
			}

			try {
				reader.parseOptions({
					COLUMNS: ["sections_id"],
					ORDER: { dir: "UP", keys: ["sections_id"], extra: "extra" },
				});
				expect.fail("Should have thrown");
			} catch (err) {
				expect(err).to.be.instanceOf(InsightError);
				expect((err as InsightError).message).to.deep.equal("Extra keys in ORDER");
				err;
			}
		});

		it("should return a valid options interface given order and one column", function () {
			try {
				const result = reader.parseOptions({ COLUMNS: ["sections_id"], ORDER: "sections_id" });
				expect(result.order).to.deep.equal("sections_id");
				expect(result.columns).to.deep.equal(["sections_id"]);
			} catch (err) {
				expect.fail();
				err;
			}
		});

		it("should reject options with no columns", function () {
			try {
				reader.parseOptions({});
				expect.fail();
			} catch (err) {
				expect(err).to.be.instanceOf(InsightError);
			}
		});

		it("should reject options with no columns and only order", function () {
			try {
				reader.parseOptions({ ORDER: "sections_id" });
				expect.fail();
			} catch (err) {
				expect(err).to.be.instanceOf(InsightError);
			}
		});

		it("should reject options with no array in columns", function () {
			try {
				reader.parseOptions({ COLUMNS: "sections_id" });
				expect.fail();
			} catch (err) {
				expect(err).to.be.instanceOf(InsightError);
			}
		});
	});
});
