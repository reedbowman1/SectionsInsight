import {
	InsightDatasetKind,
	InsightResult,
	InsightError,
	NotFoundError,
	ResultTooLargeError,
} from "../../src/controller/IInsightFacade";
import InsightFacade from "../../src/controller/InsightFacade";
import { clearDisk, getContentFromArchives, loadTestQuery } from "../TestUtil";

import { expect, use } from "chai";
import chaiAsPromised from "chai-as-promised";

use(chaiAsPromised);

export interface ITestQuery {
	title?: string;
	input: unknown;
	errorExpected: boolean;
	expected: any;
}

describe("InsightFacade", function () {
	let facade: InsightFacade;

	// Declare datasets used in tests. You should add more datasets like this!
	let sections: string;

	before(async function () {
		// This block runs once and loads the datasets.
		sections = await getContentFromArchives("pair.zip");

		// Just in case there is anything hanging around from a previous run of the test suite
		await clearDisk();
	});

	describe("AddDataset", function () {
		beforeEach(async function () {
			await clearDisk();
			facade = new InsightFacade();
		});

		// Free Mutant --- Rejecting AddDataset where ID is empty
		it("should reject adding with an empty dataset id", async function () {
			// Read the "Free Mutant Walkthrough" in the spec for tips on how to get started!
			try {
				await facade.addDataset("", sections, InsightDatasetKind.Sections);
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.instanceOf(InsightError);
			}
		});

		// Successfully add a Dataset with valid inputs
		it("should successfully add a valid dataset", async function () {
			const result = await facade.addDataset("ubc", sections, InsightDatasetKind.Sections);

			expect(result).to.be.an("array");
			expect(result).to.have.lengthOf(1);
			expect(result).to.include("ubc");
		});

		// Rejecting AddDataset where ID only contains a space
		it("should reject adding a whitespace dataset id", async function () {
			try {
				await facade.addDataset(" ", sections, InsightDatasetKind.Sections);
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.instanceOf(InsightError);
			}
		});

		// Rejecting AddDataset where ID contains an underscore
		it("should reject adding with underscore at the end of id", async function () {
			try {
				await facade.addDataset("ubc_", sections, InsightDatasetKind.Sections);
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.instanceOf(InsightError);
			}
		});

		// Rejecting adding with underscore at the start of id
		it("should reject adding with underscore at the start of id", async function () {
			try {
				await facade.addDataset("_ubc", sections, InsightDatasetKind.Sections);
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.instanceOf(InsightError);
			}
		});

		// Rejecting AddDataset where content being passed is invalid
		it("should reject invalid content input", async function () {
			try {
				await facade.addDataset("ubc1", "invalid_base64_string!@#", InsightDatasetKind.Sections);
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.instanceOf(InsightError);
			}
		});

		// Rejecting null content
		it("should reject null content input", async function () {
			try {
				await facade.addDataset("ubc1", null as any, InsightDatasetKind.Sections);
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.instanceOf(InsightError);
			}
		});

		// Reject adding with a newline passed into id
		it("should reject adding with a newline passed into id", async function () {
			try {
				await facade.addDataset("\n", sections, InsightDatasetKind.Sections);
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.instanceOf(InsightError);
			}
		});

		// Rejecting AddDataset where id is a tab character
		it("should reject adding a tab id", async function () {
			try {
				await facade.addDataset("\t", sections, InsightDatasetKind.Sections);
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.instanceOf(InsightError);
			}
		});

		// Rejecting Duplicate Dataset IDs
		it("should reject adding the same id twice", async function () {
			await facade.addDataset("ubc", sections, InsightDatasetKind.Sections);
			try {
				await facade.addDataset("ubc", sections, InsightDatasetKind.Sections);
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.instanceOf(InsightError);
			}
		});

		it("should handle case-sensitive dataset IDs correctly", async function () {
			await facade.addDataset("Test", sections, InsightDatasetKind.Sections);
			await facade.addDataset("test", sections, InsightDatasetKind.Sections);
			const result = await facade.addDataset("TEST", sections, InsightDatasetKind.Sections);

			expect(result).to.have.lengthOf(3);
			expect(result).to.include.members(["Test", "test", "TEST"]);
		});

		it("should store sections in the datasets map", async function () {
			await facade.addDataset("ubc", sections, InsightDatasetKind.Sections);

			const stored = facade.datasets.get("ubc");
			expect(stored).to.not.be.undefined;
			expect(stored).to.be.an("array");
			expect(stored!.length).to.be.greaterThan(0);
		});

		it("should parse sections with all required fields", async function () {
			await facade.addDataset("ubc", sections, InsightDatasetKind.Sections);

			const stored = facade.datasets.get("ubc");
			const firstSection = stored![0];

			// Check all fields exist
			expect(firstSection).to.have.property("dept");
			expect(firstSection).to.have.property("id");
			expect(firstSection).to.have.property("avg");
			expect(firstSection).to.have.property("instructor");
			expect(firstSection).to.have.property("title");
			expect(firstSection).to.have.property("pass");
			expect(firstSection).to.have.property("fail");
			expect(firstSection).to.have.property("audit");
			expect(firstSection).to.have.property("uuid");
			expect(firstSection).to.have.property("year");

			// Check types
			expect(firstSection.dept).to.be.a("string");
			expect(firstSection.id).to.be.a("string");
			expect(firstSection.avg).to.be.a("number");
			expect(firstSection.instructor).to.be.a("string");
			expect(firstSection.title).to.be.a("string");
			expect(firstSection.pass).to.be.a("number");
			expect(firstSection.fail).to.be.a("number");
			expect(firstSection.audit).to.be.a("number");
			expect(firstSection.uuid).to.be.a("string");
			expect(firstSection.year).to.be.a("number");
		});

		it("should add multiple datasets successfully", async function () {
			await facade.addDataset("ubc", sections, InsightDatasetKind.Sections);
			await facade.addDataset("sfu", sections, InsightDatasetKind.Sections);
			const result = await facade.addDataset("bcit", sections, InsightDatasetKind.Sections);

			expect(result).to.have.lengthOf(3);
			expect(result).to.include.members(["ubc", "sfu", "bcit"]);

			// Verify all are stored
			expect(facade.datasets.has("ubc")).to.be.true;
			expect(facade.datasets.has("sfu")).to.be.true;
			expect(facade.datasets.has("bcit")).to.be.true;
		});

		it("should parse numeric fields correctly", async function () {
			await facade.addDataset("ubc", sections, InsightDatasetKind.Sections);

			const stored = facade.datasets.get("ubc")!;
			const section = stored[0];

			expect(section.avg).to.be.a("number");
			expect(section.pass).to.be.a("number");
			expect(section.fail).to.be.a("number");
			expect(section.audit).to.be.a("number");
			expect(section.year).to.be.a("number");

			// Check reasonable ranges
			expect(section.avg).to.be.at.least(0).and.at.most(100);
			expect(section.pass).to.be.at.least(0);
			expect(section.fail).to.be.at.least(0);
			expect(section.audit).to.be.at.least(0);
		});
	});

	describe("PerformQuery", function () {
		/**
		 * Loads the TestQuery specified in the test name and asserts the behaviour of performQuery.
		 *
		 * Note: the 'this' parameter is automatically set by Mocha and contains information about the test.
		 */
		async function checkQuery(this: Mocha.Context): Promise<void> {
			if (!this.test) {
				throw new Error(
					"Invalid call to checkQuery." +
						"Usage: 'checkQuery' must be passed as the second parameter of Mocha's it(..) function." +
						"Do not invoke the function directly."
				);
			}
			// Destructuring assignment to reduce property accesses
			const { input, expected, errorExpected } = await loadTestQuery(this.test.title);
			let result: InsightResult[] = []; // dummy value before being reassigned
			try {
				result = await facade.performQuery(input);
			} catch (err) {
				if (!errorExpected) {
					expect.fail(`performQuery threw unexpected error: ${err}`);
				}

				// Add logic for different kinds of error

				// If InsightError is expected
				if (expected === "InsightError") {
					expect(err).to.be.instanceOf(InsightError);
				}
				if (expected === "NotFoundError") {
					expect(err).to.be.instanceOf(NotFoundError);
				}
				if (expected === "ResultTooLarge") {
					expect(err).to.be.instanceOf(ResultTooLargeError);
				}

				return;
			}
			if (errorExpected) {
				expect.fail(`performQuery resolved when it should have rejected with ${expected}`);
			}
			// TODO: replace this failing assertion with your assertions. You will need to reason about the code in this function
			// to determine what to put here :)
			expect(result).to.deep.equal(expected);
		}

		before(async function () {
			facade = new InsightFacade();

			// Add the datasets to InsightFacade once.
			// Will *fail* if there is a problem reading ANY dataset.
			const loadDatasetPromises: Promise<string[]>[] = [
				facade.addDataset("sections", sections, InsightDatasetKind.Sections),
			];

			try {
				await Promise.all(loadDatasetPromises);
			} catch (err) {
				throw new Error(`In PerformQuery Before hook, dataset(s) failed to be added. \n${err}`);
			}
		});

		after(async function () {
			await clearDisk();
		});

		// Examples demonstrating how to test performQuery using the JSON Test Queries.
		// The relative path to the query file must be given in square brackets.
		it("[valid/simple.json] SELECT dept, avg WHERE avg > 97", checkQuery);
		it("[invalid/invalid.json] Query missing WHERE", checkQuery);
	});
});
