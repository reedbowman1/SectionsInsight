import { expect } from "chai";
import { JSONReader } from "../../src/queryEngine/JSONReader";
import { SComparison } from "../../src/queryEngine/QueryTypes";
import { QueryValidator } from "../../src/queryEngine/QueryValidator";

describe("QueryValidator", function () {
	let validator: QueryValidator;
	let reader: JSONReader;
	before(function () {
		reader = new JSONReader();
		validator = new QueryValidator();
	});
	describe("validateQuery", function () {
		it("should reject empty columns and empty WHERE", function () {
			const query = reader.parseQuery({
				WHERE: {},
				OPTIONS: {
					COLUMNS: [],
				},
			});
			return expect(validator.validateQuery(query)).to.eventually.equal(false);
		});
		it("should accept a query with empty WHERE and a valid COLUMNS", function () {
			const query = reader.parseQuery({
				WHERE: {},
				OPTIONS: {
					COLUMNS: ["sections_dept"],
				},
			});
			return expect(validator.validateQuery(query)).to.eventually.equal(true);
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
			const r = validator.validateQuery(query);
			return expect(r).to.eventually.equal(true);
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
			const r = validator.validateQuery(query);
			return expect(r).to.eventually.equal(false);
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
			const r = validator.validateQuery(query);
			return expect(r).to.eventually.equal(true);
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
			const r = validator.validateQuery(query);
			return expect(r).to.eventually.equal(false);
		});

		it("should reject a query with options not in columns", function () {
			const query = reader.parseQuery({
				WHERE: {},
				OPTIONS: {
					COLUMNS: ["sections_dept"],
					ORDER: "sections_avg",
				},
			});
			const r = validator.validateQuery(query);
			return expect(r).to.eventually.equal(false);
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
			const r = validator.validateQuery(query);
			return expect(r).to.eventually.equal(true);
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
			const r = validator.validateQuery(query);
			return expect(r).to.eventually.equal(false);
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
			const r = validator.validateQuery(query);
			return expect(r).to.eventually.equal(false);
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
			const r = validator.validateQuery(query);
			return expect(r).to.eventually.equal(false);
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
			const r = validator.validateQuery(query);
			return expect(r).to.eventually.equal(true);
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
			const r = validator.validateQuery(query);
			return expect(r).to.eventually.equal(false);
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
			const r = validator.validateQuery(query);
			return expect(r).to.eventually.equal(false);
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
			const r = validator.validateQuery(query);
			return expect(r).to.eventually.equal(false);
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
			return expect(validator.validateQuery(query)).to.eventually.equal(true);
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
			return expect(validator.validateQuery(query)).to.eventually.equal(false);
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
			return expect(validator.validateQuery(query)).to.eventually.equal(true);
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
			return expect(validator.validateQuery(query)).to.eventually.equal(false);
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
			return expect(validator.validateQuery(query)).to.eventually.equal(false);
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
			return expect(validator.validateQuery(query)).to.eventually.equal(true);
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
			return expect(validator.validateQuery(query)).to.eventually.equal(false);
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

	describe("validateKeyId", function () {
		it("should return true for valid key with existing dataset id", async function () {
			const key = "sections_dept";
			const result = await validator.validateKeyId(key);
			expect(result).to.equal(true);
		});
		it("should return false for valid key with non-existing dataset id", async function () {
			const key = "nonexistent_dept";
			const result = await validator.validateKeyId(key);
			expect(result).to.equal(false);
		});
	});

	describe("parseKey", function () {
		it("should correctly parse a valid key", function () {
			const key = "sections_dept";
			const result = validator.parseKey(key);
			expect(result).to.deep.equal(["sections", "dept"]);
		});
		it("should return an empty array for an invalid key", function () {
			const key = "invalidkey";
			const result = validator.parseKey(key);
			expect(result).to.deep.equal([]);
		});
	});

	describe("validateFilter", function () {
		it("should validate a simple IS filter", async function () {
			const filter = reader.parseFilter({
				IS: {
					sections_dept: "cpsc",
				},
			}) as SComparison;
			const result = await validator.validateFilter(filter);
			expect(result).to.equal(true);
		});
		it("should validate an IS filter with asterisks", async function () {
			const filter = reader.parseFilter({
				IS: {
					sections_dept: "*cpsc*",
				},
			}) as SComparison;
			const result = await validator.validateFilter(filter);
			//console.log("result = ", result);
			expect(result).to.equal(true);
		});
	});

	describe("validateOptions", function () {
		it("should validate options with valid columns and no order", async function () {
			const options = reader.parseOptions({
				COLUMNS: ["sections_dept", "sections_id"],
			});
			const result = await validator.validateOptions(options);
			expect(result).to.equal(true);
		});
		it("should validate options with valid columns and valid order", async function () {
			const options = reader.parseOptions({
				COLUMNS: ["sections_dept", "sections_id"],
				ORDER: "sections_id",
			});
			const result = await validator.validateOptions(options);
			expect(result).to.equal(true);
		});
		it("should invalidate options with valid columns and invalid order", async function () {
			const options = reader.parseOptions({
				COLUMNS: ["sections_dept", "sections_id"],
				ORDER: "sections_avg",
			});
			const result = await validator.validateOptions(options);
			expect(result).to.equal(false);
		});
		it("should invalidate options with an invalid column", async function () {
			const options = reader.parseOptions({
				COLUMNS: ["sections_dept", "invalid_id"],
			});
			const result = await validator.validateOptions(options);
			expect(result).to.equal(false);
		});
	});
});
