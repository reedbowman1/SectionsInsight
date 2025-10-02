import { expect } from "chai";
import { parseFilter, parseOptions, parseQuery } from "../../src/queryEngine/JSONReader";
import { Negation, SComparison } from "../../src/queryEngine/QueryTypes";
import { InsightError } from "../../src/controller/IInsightFacade";

describe("JSONReader", function () {
	describe("parseQuery", function () {
		it("should reject an empty query", () => {
			try {
				parseQuery(null);
				expect.fail("Should have thrown an error");
			} catch (err) {
				expect(err).to.be.instanceOf(InsightError);
			}
		});

		it("should reject a non-object query", () => {
			try {
				parseQuery("hello");
				expect.fail("Should have thrown an error");
			} catch (err) {
				expect(err).to.be.instanceOf(InsightError);
			}
		});

		it("should reject a non-object query", () => {
			try {
				parseQuery("hello");
				expect.fail("Should have thrown an error");
			} catch (err) {
				expect(err).to.be.instanceOf(InsightError);
			}
		});

		it("should reject a query not containing WHERE", () => {
			try {
				parseQuery({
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
				parseQuery({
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
				parseQuery({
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

		it("should return a valid query for a valid input", () => {
			try {
				const result = parseQuery({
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
	});

	describe("parseFilter", function () {
		it("should parse an empty filter as match all", () => {
			let result;
			try {
				result = parseFilter({});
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
				result = parseFilter({ AND: [] });
			} catch (err) {
				expect.fail("Incorrectly threw an Error");
			}
			//console.log(result);
			expect(result.type).to.deep.equal("LOGIC");
		});

		it("should return the correct filter type for a simple IS", () => {
			let result;
			try {
				result = parseFilter({ IS: [] });
			} catch (err) {
				expect.fail("Incorrectly threw an Error");
			}
			//console.log(result);
			expect(result.type).to.deep.equal("SCOMPARISON");
		});

		it("should return the correct filter type for a simple MCOMPARISON", () => {
			let result;
			try {
				result = parseFilter({ GT: [] });
			} catch (err) {
				expect.fail("Incorrectly threw an Error");
			}
			//console.log(result);
			expect(result.type).to.deep.equal("MCOMPARISON");
		});

		it("should return the correct filter type for a simple NEGATION", () => {
			let result;
			try {
				result = parseFilter({ NOT: [] });
			} catch (err) {
				expect.fail("Incorrectly threw an Error");
			}
			//console.log(result);
			expect(result.type).to.deep.equal("NEGATION");
		});

		it("should return a valid nested IS inside a NOT", () => {
			let result;
			try {
				result = parseFilter({ NOT: { IS: { courses_dept: "cpsc" } } });
			} catch (err) {
				expect.fail("Incorrectly threw an Error");
			}
			//console.log(result);
			expect(result.type).to.deep.equal("NEGATION");
			expect((result as Negation).filter.type).to.deep.equal("SCOMPARISON");
		});

		it("should reject with an invalid filter", () => {
			try {
				parseFilter({ NOT: { ARE: { sections_id: "cpsc" } } });
				expect.fail();
			} catch (err) {
				expect(err).to.be.instanceOf(InsightError);
			}
		});
	});

	describe("parseOptions", function () {
		it("should return a valid options interface given no order and one column", function () {
			try {
				const result = parseOptions({ COLUMNS: ["sections_id"] });
				expect(result.order).to.deep.equal(undefined);
				expect(result.columns).to.deep.equal(["sections_id"]);
			} catch (err) {
				expect.fail();
			}
		});

		it("should return a valid options interface given order and one column", function () {
			try {
				const result = parseOptions({ COLUMNS: ["sections_id"], ORDER: "sections_id" });
				expect(result.order).to.deep.equal("sections_id");
				expect(result.columns).to.deep.equal(["sections_id"]);
			} catch (err) {
				expect.fail();
			}
		});

		it("should reject options with no columns", function () {
			try {
				parseOptions({});
				expect.fail();
			} catch (err) {
				expect(err).to.be.instanceOf(InsightError);
			}
		});

		it("should reject options with no columns and only order", function () {
			try {
				parseOptions({ ORDER: "sections_id" });
				expect.fail();
			} catch (err) {
				expect(err).to.be.instanceOf(InsightError);
			}
		});

		it("should reject options with no array in columns", function () {
			try {
				parseOptions({ COLUMNS: "sections_id" });
				expect.fail();
			} catch (err) {
				expect(err).to.be.instanceOf(InsightError);
			}
		});
	});
});
