import {
	InsightDatasetKind,
	InsightResult,
	InsightError,
	ResultTooLargeError,
	NotFoundError,
} from "../../src/controller/IInsightFacade";
import InsightFacade from "../../src/controller/InsightFacade";
import { Sort } from "../../src/queryEngine/QueryTypes";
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

	let sections: string;
	let rooms: string;

	before(async function () {
		// Loading datasets
		sections = await getContentFromArchives("pair.zip");
		rooms = await getContentFromArchives("campus.zip");

		// Clearing disk
		await clearDisk();
	});

	describe("AddDataset", function () {
		beforeEach(async function () {
			await clearDisk();
			facade = new InsightFacade();
		});

		it("should accept raw data", async function () {
			let datasets;
			try {
				await facade.addDataset(
					"sections",
					"UEsDBBQAAAAAAOOIKVsAAAAAAAAAAAAAAAALACAAb25lX2NvdXJzZS91eAsAAQT1AQAABBQAAABVVA0AByvBwGgrwcBoK8HAaFBLAwQUAAgACADjiClbAAAAAAAAAAAAAAAAEgAgAG9uZV9jb3Vyc2UvU1dFRDEwMHV4CwABBPUBAAAEFAAAAFVUDQAHK8HAaCvBwGgrwcBovZRda9swFIb/SjjXwkh2HNe6K+vGLgYtdDDGGMWtT2KtilUk2V5X+t93rMTESQ3J2rLLo/OhV+d90BNYdI32IH88gVdob1CtKv94s1QtghScbU5rVaN/BJkw+Kq8phSgxvXMdVgqV80EMLjGO69MTSnO+/gCfaE0hbAd4rDFmmb7zoCcM7j0FVqQdMcX04FMs6FO/e4VmIaSgoEq6V5+loi9dNAZ8uHwD1oTRu3dRKVBczj0lbL9G4aipVpuwytrluicofvgvrDaeWvWbKaxLkj7eVMqv2tbjRo3c8ww9pvyVWmxC7K+Y9HPi7lIhgX4rlcVSq99WWIL8iyKFww+1tZojeGhY3WDDWzsDcjFeBM7IR7rEHymMpA5bfgD7dD1ZgnOg0PObRzqKLoqnAMZ5ww+BZ+o87xdkSQeJX1vsX5oqACa27u+t7n9RQZT3HsOz2yKl+wAl8WJuMRHcREvcJmihe9oiadome/RIv4nLeI9aBFZJPIxLnE2gQs/wCXZx0W8CZd0wEVsccny17EiDmHJT4LFtGgLrY8Ck54EzOh7SaaASY8Ds/gnYF5JSHwyIUkk5mNC0ilCDj+U/B0JSecvCYkycRSSnwxsUd/TW3n2/BdQSwcIi+EnctMBAACYBgAAUEsDBBQACAAIAOOIKVsAAAAAAAAAAAAAAAAdACAAX19NQUNPU1gvb25lX2NvdXJzZS8uX1NXRUQxMDB1eAsAAQT1AQAABBQAAABVVA0AByvBwGgrwcBoM8HAaGNgFWNnYGJg8E1MVvAPVohQgAKQGAMnEBsxMDDmAWkgn3EBA1HAMSQkCMIC6WDkADJmoClhhorzMzCIJ+fn6iUWFOSk6oWkVpS45iXnp2TmpUP0iwMJAQYGKYSanMTiktLi1JSUxJJU5YBgqD3qQKKSgcEcoS43tSQRqCbRKtvXxScxKTUnPjctOyXRKCsxpaKwqjizsCIvxdi80Kw8PT0TqLm0JE3XwtrQ2MTI0NzSwmTtgQMZIIO3fjomD6I/ff32XkfgXXsmJ2vud6PND9zuvz7NxGN61f6JyqJLi40Nlr9xUCs89XGPwLsexw0G+3d2FRipdHy57c7/f4lLlNLNb8F7slQ2pWS+vT2lUGpij3fmXqnnj65laaisiD+v0rfz4QyeL/7ydvEPN9dcOv9wvb7bBd6g+15btL3XngIAUEsHCI2+FGpAAQAAoAEAAFBLAQIUAxQAAAAAAOOIKVsAAAAAAAAAAAAAAAALABgAAAAAAAAAAADtQQAAAABvbmVfY291cnNlL3V4CwABBPUBAAAEFAAAAFVUBQABK8HAaFBLAQIUAxQACAAIAOOIKVuL4Sdy0wEAAJgGAAASABgAAAAAAAAAAACkgUkAAABvbmVfY291cnNlL1NXRUQxMDB1eAsAAQT1AQAABBQAAABVVAUAASvBwGhQSwECFAMUAAgACADjiClbjb4UakABAACgAQAAHQAYAAAAAAAAAAAApIF8AgAAX19NQUNPU1gvb25lX2NvdXJzZS8uX1NXRUQxMDB1eAsAAQT1AQAABBQAAABVVAUAASvBwGhQSwUGAAAAAAMAAwAMAQAAJwQAAAAA",
					InsightDatasetKind.Sections
				);
				datasets = facade.listDatasets();
			} catch (err) {
				expect.fail("Should not have thrown!" + (err as InsightError).message);
			}
			expect(datasets).to.have.lengthOf(1);
		});

		// Free Mutant --- Rejecting AddDataset where ID is empty
		it("should reject adding with an empty dataset id", async function () {
			try {
				await facade.addDataset("", sections, InsightDatasetKind.Sections);
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.instanceOf(InsightError);
			}
		});

		// Successfully add a Dataset with valid inputs
		it("should successfully add a valid sections dataset", async function () {
			const result = await facade.addDataset("ubc", sections, InsightDatasetKind.Sections);

			expect(result).to.be.an("array");
			expect(result).to.have.lengthOf(1);
			expect(result).to.include("ubc");
		});

		it("should successfully add a valid rooms dataset", async function () {
			const result = await facade.addDataset("rooms", rooms, InsightDatasetKind.Rooms);

			expect(result).to.be.an("array");
			expect(result).to.include("rooms");

			const datasets = await facade.listDatasets();
			const roomsDataset = datasets.find((d) => d.id === "rooms");
			expect(roomsDataset).to.not.be.undefined;
			expect(roomsDataset!.kind).to.equal(InsightDatasetKind.Rooms);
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

		it("should reject string content input", async function () {
			try {
				await facade.addDataset("ubc1", "invalid_string_content", InsightDatasetKind.Sections);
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

			// const stored = facade.datasets.get("ubc");
			// expect(stored).to.not.be.undefined;
			// expect(stored).to.be.an("array");
			// expect(stored!.length).to.be.greaterThan(0);
		});

		it("should parse sections with all required fields", async function () {
			await facade.addDataset("sections", sections, InsightDatasetKind.Sections);
			const result = await facade.performQuery({
				WHERE: {
					AND: [
						{
							IS: {
								sections_id: "310",
							},
						},
						{
							IS: {
								sections_dept: "cpsc",
							},
						},
					],
				},
				OPTIONS: {
					COLUMNS: ["sections_dept", "sections_id", "sections_avg"],
					ORDER: "sections_avg",
				},
			});
			expect(result).to.have.lengthOf(39);
		});

		it("should add multiple datasets successfully", async function () {
			await facade.addDataset("ubc", sections, InsightDatasetKind.Sections);
			await facade.addDataset("sfu", sections, InsightDatasetKind.Sections);
			const result = await facade.addDataset("bcit", sections, InsightDatasetKind.Sections);

			expect(result).to.have.lengthOf(3);
			expect(result).to.include.members(["ubc", "sfu", "bcit"]);

			// Verify all are stored
			// expect(facade.datasets.has("ubc")).to.be.true;
			// expect(facade.datasets.has("sfu")).to.be.true;
			// expect(facade.datasets.has("bcit")).to.be.true;
		});

		// it("should parse numeric fields correctly", async function () {
		// 	await facade.addDataset("ubc", sections, InsightDatasetKind.Sections);

		// 	const stored = facade.datasets.get("ubc")!;
		// 	const section = stored[0];

		// 	expect(section.avg).to.be.a("number");
		// 	expect(section.pass).to.be.a("number");
		// 	expect(section.fail).to.be.a("number");
		// 	expect(section.audit).to.be.a("number");
		// 	expect(section.year).to.be.a("number");

		// 	expect(section.avg).to.be.at.least(0).and.at.most(100);
		// 	expect(section.pass).to.be.at.least(0);
		// 	expect(section.fail).to.be.at.least(0);
		// 	expect(section.audit).to.be.at.least(0);
		// });
	});

	// Testing RemoveDataSet Method
	describe("RemoveDataSet", function () {
		beforeEach(async function () {
			await clearDisk();
			facade = new InsightFacade();
		});

		// Rejecting an empty ID string for removeDataSet
		it("should reject removal with an empty dataset id", async function () {
			try {
				await facade.removeDataset("");
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.instanceOf(InsightError);
			}
		});

		// Rejecting an ID string with only whitespace for removeDataset
		it("should reject removal with a whitespace dataset id", async function () {
			try {
				await facade.removeDataset(" ");
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.instanceOf(InsightError);
			}
		});

		// Rejecting an ID string with underscore for removeDataset
		it("should reject removal with an underscore dataset id", async function () {
			try {
				await facade.removeDataset("ubc_");
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.instanceOf(InsightError);
			}
		});

		// It should reject removal when dataset doesn't exist
		it("should reject removal with non existent dataset", async function () {
			try {
				await facade.removeDataset("nonexistentset");
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.instanceOf(NotFoundError);
			}
		});

		it("should succesfully remove existing dataset", async function () {
			await facade.addDataset("ubc", sections, InsightDatasetKind.Sections);
			const removedID = await facade.removeDataset("ubc");

			// Verifiy proper output of removeDataset method
			expect(removedID).to.equal("ubc");

			// Verify list of datasets is now empty
			const datasets = await facade.listDatasets();
			expect(datasets).to.be.an("array").that.is.empty;
		});

		// Rejecting removing a dataset that has already been removed
		it("should reject removing a dataset that has already been removed", async function () {
			await facade.addDataset("ubc", sections, InsightDatasetKind.Sections);
			await facade.removeDataset("ubc");

			try {
				await facade.removeDataset("ubc");
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.instanceOf(NotFoundError);
			}
		});

		// Reject removing dataset that has a tab space id
		it("should reject removing a dataset that has a tab space id", async function () {
			try {
				await facade.removeDataset("	");
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.instanceOf(InsightError);
			}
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
				if (expected === "InsightError") {
					expect(err).to.be.instanceOf(InsightError);
				} else if (expected === "ResultTooLargeError") {
					expect(err).to.be.instanceOf(ResultTooLargeError);
				}
				return;
			}
			if (errorExpected) {
				expect.fail(`performQuery resolved when it should have rejected with ${expected}`);
			}
			//expect(result).to.deep.equal(expected);

			(expected as InsightResult[]).forEach((item: InsightResult) => {
				expect(result).to.deep.include(item);
			});

			result.forEach((item: InsightResult) => {
				expect(expected as InsightResult[]).to.deep.include(item);
			});

			const options = (input as any).OPTIONS;
			if (options?.ORDER?.dir) {
				checkSorted(options.ORDER as Sort, result, 0);
			} else if (options?.ORDER) {
				const orderKey = options.ORDER;
				for (let i = 0; i < result.length - 1; i++) {
					const a = (result[i] as any)[orderKey];
					const b = (result[i + 1] as any)[orderKey];
					// console.log("A: " + a + " is less than B: " + b + " RESULT: " + (String(a).localeCompare(String(b)) <= 0));
					// numeric ascending when both numbers, otherwise lexicographic ascending
					const cmp = typeof a === "number" && typeof b === "number" ? a <= b : String(a).localeCompare(String(b)) <= 0;
					expect(cmp, `result not sorted ascending (low->high) by ${orderKey} at index ${i}`).to.be.true;
				}
			}
		}

		function checkSorted(order: Sort, result: InsightResult[], keyIndex: number): void {
			const orderKey = order.keys[keyIndex];
			for (let i = 0; i < result.length - 1; i++) {
				let a = (result[i] as any)[orderKey];
				let b = (result[i + 1] as any)[orderKey];
				if (a === b && order.keys[keyIndex + 1]) {
					const equalResults: InsightResult[] = [];
					while (result[i + 1] && (result[i] as any)[orderKey] === (result[i + 1] as any)[orderKey]) {
						equalResults.push(result[i]);
						i++;
					}
					equalResults.push(result[i]);
					checkSorted(order, equalResults, keyIndex + 1);
					a = (result[i] as any)[orderKey];
					if (!result[i + 1]) continue;
					b = (result[i + 1] as any)[orderKey];
				}

				if (order.dir === "UP") {
					const cmp = typeof a === "number" && typeof b === "number" ? a <= b : String(a).localeCompare(String(b)) <= 0;
					expect(cmp, `result not sorted ascending (low->high) by ${orderKey} at index ${i}`).to.be.true;
				} else {
					const cmp = typeof a === "number" && typeof b === "number" ? a >= b : String(a).localeCompare(String(b)) >= 0;
					expect(cmp, `result not sorted ascending (high->low) by ${orderKey} at index ${i}`).to.be.true;
				}
			}
		}

		before(async function () {
			facade = new InsightFacade();
			// Add the datasets to InsightFacade once.
			// Will *fail* if there is a problem reading ANY dataset.
			const loadDatasetPromises: Promise<string[]>[] = [
				facade.addDataset("sections", sections, InsightDatasetKind.Sections),
				facade.addDataset("rooms", rooms, InsightDatasetKind.Rooms),
			];

			try {
				await Promise.all(loadDatasetPromises);
			} catch (err) {
				throw new Error(`In PerformQuery Before hook, dataset(s) failed to be added. \n${err}`);
			}
		});
		it('should reject query with asterisk "in the middle" asterisks', async function () {
			try {
				await facade.performQuery({ WHERE: { IS: { sections_dept: "input*string" } }, OPTIONS: {} });
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.instanceOf(InsightError);
			}
		});

		it("should reject query not using EBNF", async function () {
			try {
				await facade.performQuery("string");
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.instanceOf(InsightError);
			}
		});

		it("should reject query with too many results", async function () {
			try {
				await facade.performQuery({
					WHERE: {},
					OPTIONS: {
						COLUMNS: ["sections_dept"],
					},
				});
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.instanceOf(ResultTooLargeError);
			}
		});

		it("should reject query with invalid input", async function () {
			try {
				await facade.performQuery("test");
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.instanceOf(InsightError);
			}
		});

		it("should accept a query with a valid input", async function () {
			try {
				const result = await facade.performQuery({
					WHERE: {
						GT: {
							sections_avg: 97,
						},
					},
					OPTIONS: {
						COLUMNS: ["sections_dept", "sections_avg"],
						ORDER: "sections_avg",
					},
				});
				expect(result).to.be.an("array");
			} catch (err) {
				expect.fail("Should not have thrown!");
				err;
			}
		});

		it("should accept a query with a different dataset name", async function () {
			try {
				await facade.addDataset("ubc", sections, InsightDatasetKind.Sections);
				const result = await facade.performQuery({
					WHERE: {
						AND: [
							{
								IS: {
									ubc_id: "310",
								},
							},
							{
								IS: {
									ubc_dept: "cpsc",
								},
							},
						],
					},
					OPTIONS: {
						COLUMNS: ["ubc_dept", "ubc_avg"],
						ORDER: "ubc_avg",
					},
				});
				expect(result).to.be.an("array");
				expect(result).to.have.lengthOf(39);
			} catch (err) {
				expect.fail("Should not have thrown!");
				err;
			}
		});

		it("should reject a query with a nonexistent key", async function () {
			try {
				await facade.performQuery({
					WHERE: {
						IS: {
							sections_dept: "nonexistent",
						},
					},
					OPTIONS: {},
				});
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.instanceOf(InsightError);
			}
		});

		it("should reject query with an ORDER key not specified in the COLUMN KEY_LIST array", async function () {
			try {
				await facade.performQuery({
					WHERE: {},
					OPTIONS: {
						COLUMNS: ["sections_dept", "sections_avg"],
						ORDER: "sections_id",
					},
				});
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.instanceOf(InsightError);
			}
		});

		after(async function () {
			await clearDisk();
		});

		// Examples demonstrating how to test performQuery using the JSON Test Queries.
		// The relative path to the query file must be given in square brackets.
		it("[valid/simple.json] SELECT dept, avg WHERE avg > 97", checkQuery);
		it("[valid/validWildcard.json] Query with valid Wildcard", checkQuery);
		it("[valid/nonexistentDepartment.json] Query with nonexistent department", checkQuery);
		it("[valid/complexTest.json] complex query", checkQuery);
		it("[valid/queryWithNot.json] Query containing NOT", checkQuery);
		it("[valid/complexQueryWithAllFilters.json] Query containing all possible filters", checkQuery);
		it("[valid/aNDWithNoResults.json] Query returning no results with an AND", checkQuery);
		it("[valid/startsWithWildcard.json] Query using a starts with wildcard", checkQuery);
		it("[valid/validSimpleTransformation.json] Query with a simple transformation", checkQuery);
		it("[valid/gROUPOnNumericField.json] Query with GROUP including numeric field", checkQuery);
		it("[valid/manyGroupKeys.json] Query with many GROUP keys", checkQuery);
		it("[valid/simpleApplyQuery.json] Query with a simple APPLY", checkQuery);
		it("[valid/allApplyFilters.json] Query with all APPLY filters", checkQuery);
		it("[valid/unusedKeys.json] Query with unused COLUMN keys", checkQuery);
		it("[valid/simpleSort.json] Query with a simple Sort", checkQuery);
		it("[valid/complexSort.json] Query with a complex Sort", checkQuery);
		it("[valid/validRoomTest.json] Query with a simple Room type", checkQuery);
		it("[valid/complexRoomQuery.json] Query with a complex Room type", checkQuery);
		it("[valid/simpleRoomTest.json] Query with a simple Room query", checkQuery);
		it("[valid/validComplexAvgAndSum.json] Query with a complex SUM and AVG calc", checkQuery);
		it("[valid/roomsAllGroupFilters.json] Query with all group filters of Rooms", checkQuery);

		it("[invalid/invalid.json] Query missing WHERE", checkQuery);
		it("[invalid/asteriskInMiddleOfString.json] query with asterisk 'in the middle'", checkQuery);
		it("[invalid/nonexistentDataset.json] Query with Nonexistent Dataset", checkQuery);
		it("[invalid/tooManyResults.json] Query returning too many results", checkQuery);
		it("[invalid/orderNonexistent.json] Order key not in column list", checkQuery);
		it("[invalid/oPTIONSMissingCOLUMNS.json] Query with OPTIONS missing COLUMNS", checkQuery);
		it("[invalid/mfieldInvalid.json] Query with invalid mfield", checkQuery);
		it("[invalid/invalidKeyTypeInGT.json] Query with invalid key type in GT", checkQuery);
		it("[invalid/complexTooMany.json] Complex result is too big using NOT IS", checkQuery);
		it("[invalid/moreThanOneDataset.json] Query with more than one dataset referenced", checkQuery);
		it("[invalid/invalidKeyTypeInsideIS.json] Query with invalid key type inside IS", checkQuery);
		it("[invalid/invalidFilterKey.json] Query with invalid filter key", checkQuery);
		it("[invalid/invalidValueTypeInGT.json] Query with invalid value type of string in GT", checkQuery);
		it("[invalid/missingOPTIONS.json] Query missing OPTIONS", checkQuery);
		it("[invalid/emptyANDArray.json] Query with empty AND array", checkQuery);
		it("[invalid/columnsArrayIsEmpty.json] Query with empty columns array", checkQuery);
		it("[invalid/invalidORObject.json] Query with invalid OR object", checkQuery);
		it("[invalid/multipleKeysInGT.json] Query with multiple keys in GT", checkQuery);
		it("[invalid/noKeysInNOT.json] Query with no keys in NOT", checkQuery);
		it("[invalid/columnsNotInTransformations.json] Query with COLUMNS not present in APPLY or GROUP", checkQuery);
		it("[invalid/invalidApplyRuleTargetKey.json] Query invalid APPLYRULE KEY", checkQuery);
		it("[invalid/invalidApplyKeyString.json] Query with underscore in Apply Key", checkQuery);
		it("[invalid/emptyApplyKey.json] Query with empty Apply Key", checkQuery);
		it("[invalid/invalidTransformationOperator.json] Query with invalid transformation operator", checkQuery);
		it("[invalid/invalidApplyTargetKey.json] Query with invalid apply rule target key", checkQuery);
		it("[invalid/invalidApplyTargetDataset.json] Query with invalid apply rule target key dataset", checkQuery);
		it("[invalid/invalidAPPLYKeyType.json] Query with invalid apply key target for AVG", checkQuery);
		it("[invalid/invalidKeyInColumns.json] Query with invalid key in COLUMNS", checkQuery);
		it("[invalid/invalidKeyInSum.json] Query with invalid key in SUM", checkQuery);
		it("[invalid/duplicateApplyKey.json] Query with duplicate applyKey", checkQuery);
	});
});
