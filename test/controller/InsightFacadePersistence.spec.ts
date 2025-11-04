import { expect } from "chai";
import InsightFacade from "../../src/controller/InsightFacade";
import { InsightDatasetKind, InsightError } from "../../src/controller/IInsightFacade";
import { getContentFromArchives } from "../TestUtil";
import fs from "fs-extra";
import path from "path";

describe("Data Persistence Tests", function () {
	let facade: InsightFacade;
	const dataDir = path.join(__dirname, "..", "..", "data");
	let persistTestContent: string;
	let persistentRoomContent: string;

	// Clean up before each test
	beforeEach(async function () {
		await fs.remove(dataDir);
		persistTestContent = await getContentFromArchives("pair.zip");
		persistentRoomContent = await getContentFromArchives("campus.zip");
		facade = new InsightFacade();
	});

	// Clean up after all tests
	after(async function () {
		await fs.remove(dataDir);
	});

	it("should create data directory when adding first sections dataset", async function () {
		// Verify directory doesn't exist
		const existsBefore = await fs.pathExists(dataDir);
		expect(existsBefore).to.be.false;

		await facade.addDataset("courses", persistTestContent, InsightDatasetKind.Sections);

		// Verify directory was created
		const existsAfter = await fs.pathExists(dataDir);
		expect(existsAfter).to.be.true;
	});

	// Same test as above but with rooms dataset
	it("should create data directory when adding first rooms dataset", async function () {
		const existsBefore = await fs.pathExists(dataDir);
		expect(existsBefore).to.be.false;

		await facade.addDataset("hotels", persistentRoomContent, InsightDatasetKind.Rooms);

		const existsAfter = await fs.pathExists(dataDir);
		expect(existsAfter).to.be.true;
	});

	it("should create both .json and .meta.json files", async function () {
		await facade.addDataset("courses", persistTestContent, InsightDatasetKind.Sections);

		const dataFile = path.join(dataDir, "courses.json");
		const metaFile = path.join(dataDir, "courses.meta.json");

		expect(await fs.pathExists(dataFile)).to.be.true;
		expect(await fs.pathExists(metaFile)).to.be.true;
	});

	it("should create both .json and .meta.json files for rooms dataset", async function () {
		await facade.addDataset("hotels", persistentRoomContent, InsightDatasetKind.Rooms);

		const dataFile = path.join(dataDir, "hotels.json");
		const metaFile = path.join(dataDir, "hotels.meta.json");

		expect(await fs.pathExists(dataFile)).to.be.true;
		expect(await fs.pathExists(metaFile)).to.be.true;
	});

	it("should persist data across InsightFacade instances", async function () {
		// Add dataset with first instance
		const ids1 = await facade.addDataset("courses", persistTestContent, InsightDatasetKind.Sections);
		expect(ids1).to.have.lengthOf(1);
		expect(ids1).to.include("courses");

		// Create new instance (simulates restart)
		const facade2 = new InsightFacade();

		// List datasets - should load from disk
		const datasets = await facade2.listDatasets();
		expect(datasets).to.have.lengthOf(1);
		expect(datasets[0].id).to.equal("courses");
		expect(datasets[0].kind).to.equal(InsightDatasetKind.Sections);
	});

	it("should persist multiple datasets across instances", async function () {
		await facade.addDataset("courses1", persistTestContent, InsightDatasetKind.Sections);
		await facade.addDataset("courses2", persistTestContent, InsightDatasetKind.Sections);

		const facade2 = new InsightFacade();

		const datasets = await facade2.listDatasets();
		expect(datasets).to.have.lengthOf(2);

		const ids = datasets.map((d) => d.id);
		expect(ids).to.include.members(["courses1", "courses2"]);
	});

	it("should load correct metadata from disk", async function () {
		await facade.addDataset("courses", persistTestContent, InsightDatasetKind.Sections);

		// Read metadata file directly
		const metaPath = path.join(dataDir, "courses.meta.json");
		const meta = await fs.readJSON(metaPath);

		expect(meta).to.have.property("kind");
		expect(meta.kind).to.equal(InsightDatasetKind.Sections);
	});

	it("should load correct dataset content from disk", async function () {
		await facade.addDataset("courses", persistTestContent, InsightDatasetKind.Sections);

		// Get numRows from first instance
		const datasets1 = await facade.listDatasets();
		const expectedRows = datasets1[0].numRows;

		// Create new instance and verify same data
		const facade2 = new InsightFacade();
		const datasets2 = await facade2.listDatasets();

		expect(datasets2[0].numRows).to.equal(expectedRows);
	});

	it("should handle empty data directory gracefully", async function () {
		// Ensure empty directory exists
		await fs.ensureDir(dataDir);

		// Create facade with empty directory
		const facade2 = new InsightFacade();
		const datasets = await facade2.listDatasets();

		expect(datasets).to.be.an("array");
		expect(datasets).to.have.lengthOf(0);
	});

	it("should skip corrupted data files on load", async function () {
		await facade.addDataset("courses", persistTestContent, InsightDatasetKind.Sections);

		// Corrupt the data file
		const corruptPath = path.join(dataDir, "courses.json");
		await fs.writeFile(corruptPath, "{ invalid json");

		// Create new instance - should handle corruption gracefully
		const facade2 = new InsightFacade();
		const datasets = await facade2.listDatasets();

		// Corrupted dataset should be skipped
		expect(datasets).to.have.lengthOf(0);
	});

	it("should skip incomplete datasets (missing metadata)", async function () {
		// Add valid dataset
		await facade.addDataset("courses", persistTestContent, InsightDatasetKind.Sections);

		// Delete metadata file
		const metaPath = path.join(dataDir, "courses.meta.json");
		await fs.remove(metaPath);

		// Create new instance
		const facade2 = new InsightFacade();
		const datasets = await facade2.listDatasets();

		// Incomplete dataset should be skipped
		expect(datasets).to.have.lengthOf(0);
	});

	it("should not duplicate datasets after restart", async function () {
		// Add dataset
		await facade.addDataset("courses", persistTestContent, InsightDatasetKind.Sections);

		// Create new instance (loads from disk)
		const facade2 = new InsightFacade();

		// Try to add same dataset - should fail
		try {
			await facade2.addDataset("courses", persistTestContent, InsightDatasetKind.Sections);
			expect.fail("Should have thrown InsightError");
		} catch (err) {
			expect(err).to.be.instanceOf(InsightError);
		}
	});

	it("should persist data even after failed subsequent additions", async function () {
		// Add valid dataset
		await facade.addDataset("courses", persistTestContent, InsightDatasetKind.Sections);

		// Try to add invalid dataset
		try {
			await facade.addDataset("invalid_id", persistTestContent, InsightDatasetKind.Sections);
		} catch (_err) {
			// Expected to fail
		}

		// Create new instance, original dataset should still be there
		const facade2 = new InsightFacade();
		const datasets = await facade2.listDatasets();

		expect(datasets).to.have.lengthOf(1);
		expect(datasets[0].id).to.equal("courses");
	});

	it("should maintain same section count after persistence", async function () {
		await facade.addDataset("courses", persistTestContent, InsightDatasetKind.Sections);

		const datasetsAfterAdd = await facade.listDatasets();
		const numRowsAfterAdd = datasetsAfterAdd[0].numRows;

		const facade2 = new InsightFacade();

		const datasetsAfterRead = await facade2.listDatasets();
		const numRowsAfterRead = datasetsAfterRead[0].numRows;

		// Verify they match
		expect(numRowsAfterRead).to.equal(numRowsAfterAdd);
	});

	it("should delete both .json and .meta.json files when removing dataset", async function () {
		await facade.addDataset("courses", persistTestContent, InsightDatasetKind.Sections);

		const dataPath = path.join(dataDir, "courses.json");
		const metaPath = path.join(dataDir, "courses.meta.json");

		// Verify files exist before removal
		const existsBefore = await Promise.all([fs.pathExists(dataPath), fs.pathExists(metaPath)]);

		expect(existsBefore[0]).to.be.true;
		expect(existsBefore[1]).to.be.true;

		await facade.removeDataset("courses");

		// Verify files are deleted after removal
		const existsAfter = await Promise.all([fs.pathExists(dataPath), fs.pathExists(metaPath)]);

		expect(existsAfter[0]).to.be.false;
		expect(existsAfter[1]).to.be.false;
	});
});
