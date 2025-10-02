import { expect } from "chai";
import { parseFilter, parseOptions, parseQuery } from "../../src/queryEngine/JSONReader";
import { Negation, SComparison } from "../../src/queryEngine/QueryTypes";
import { InsightError } from "../../src/controller/IInsightFacade";
import { QueryValidator } from "../../src/queryEngine/QueryValidator";

describe("QueryValidator", function () {
	let validator: QueryValidator;
	describe("validateQuery", function () {
		beforeEach(function () {
			validator = new QueryValidator();
		});
		it("should accept empty columns and empty WHERE", function () {
			const query = parseQuery({
				WHERE: {},
				OPTIONS: {
					COLUMNS: [],
				},
			});
			return expect(validator.validateQuery(query)).to.eventually.equal(true);
		});
		it("should accept a query with empty WHERE and a valid COLUMNS", function () {
			const query = parseQuery({
				WHERE: {},
				OPTIONS: {
					COLUMNS: ["sections_dept"],
				},
			});
			return expect(validator.validateQuery(query)).to.eventually.equal(true);
		});
		it("should accept a query with simple IS", function () {
			const query = parseQuery({
				WHERE: {
					IS: {
						sections_dept: "cpsc",
					},
				},
				OPTIONS: {
					COLUMNS: ["sections_dept"],
				},
			});
			return expect(validator.validateQuery(query)).to.eventually.equal(true);
		});
	});
});
