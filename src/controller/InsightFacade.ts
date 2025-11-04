import {
	IInsightFacade,
	InsightDataset,
	InsightDatasetKind,
	InsightError,
	InsightResult,
	NotFoundError,
} from "./IInsightFacade";
import { Section } from "../model/Section";
import { Room } from "../model/Room";
import { DatasetValidator } from "../dataUtils/datasetValidator";
import { SectionsProcessor } from "../dataProcessor/sectionsProcessor";
import path from "path";
import fs from "fs-extra";
import { BaseQueryEngine } from "../queryEngine/BaseQueryEngine";
import { JSONReader } from "../queryEngine/JSONReader";
import { Query } from "../queryEngine/QueryTypes";
import { QueryValidator } from "../queryEngine/QueryValidator";
import { SectionQueryEngine } from "../queryEngine/SectionQueryEngine";
import { RoomQueryEngine } from "../queryEngine/RoomQueryEngine";
import { QueryEngineFactory } from "../queryEngine/QueryEngineFactory";
import { RoomsProcessor } from "../dataProcessor/roomsProcessor";
/**
 * This is the main programmatic entry point for the project.
 * Method documentation is in IInsightFacade
 *
 */

export default class InsightFacade implements IInsightFacade {
	private datasets: Map<string, Section[] | Room[]>;
	private metadata: Map<string, { kind: InsightDatasetKind }>;
	private dataDir: string;
	private processor: SectionsProcessor;
	private roomsProcessor: RoomsProcessor;
	private initialized: boolean = false;
	private reader: JSONReader;
	private validator: QueryValidator;
	private factory: QueryEngineFactory;

	constructor() {
		this.datasets = new Map();
		this.metadata = new Map();
		this.processor = new SectionsProcessor();
		this.roomsProcessor = new RoomsProcessor();
		this.dataDir = path.join(__dirname, "..", "..", "data");
		this.reader = new JSONReader();
		this.validator = new QueryValidator();
		this.factory = new QueryEngineFactory();
	}

	private async ensureInitialized(): Promise<void> {
		if (!this.initialized) {
			await this.loadDatasetsFromDisk();
			this.initialized = true;
		}
	}

	public async addDataset(id: string, content: string, kind: InsightDatasetKind): Promise<string[]> {
		await this.ensureInitialized();

		// Check if ID currently exists
		if (this.datasets.has(id)) {
			throw new InsightError("Cannot have duplicate dataset IDs");
		}

		// Use DatasetValidator class to help validate parameters
		DatasetValidator.validateId(id);
		DatasetValidator.validateContent(content);
		DatasetValidator.validateKind(kind);

		// Call processZipContent function from DatasetProcessor Class

		let data;

		if (kind === InsightDatasetKind.Sections) {
			data = await this.processor.processZipContent(content);
		} else if (kind === InsightDatasetKind.Rooms) {
			data = await this.roomsProcessor.processRoomsDataset(content);
		} else {
			throw new InsightError(`Unsupported data kind: ${kind}`);
		}

		if (!data) {
			throw new InsightError("Failed to process dataset: no data returned");
		}

		// Storing files to memory in map
		this.datasets.set(id, data);
		this.metadata.set(id, { kind });

		await this.saveToDisk(id, data, kind);

		return Array.from(this.datasets.keys());
	}

	private async saveToDisk(id: string, data: Section[] | Room[], kind: InsightDatasetKind): Promise<void> {
		// Ensure the data directory exists (creates it if it doesn't)
		await fs.ensureDir(this.dataDir);

		// Save the sections data
		const dataPath = path.join(this.dataDir, `${id}.json`);
		const metaPath = path.join(this.dataDir, `${id}.meta.json`);

		try {
			// Write both files in parallel, both must complete
			await Promise.all([fs.writeJSON(dataPath, data), fs.writeJSON(metaPath, { kind })]);
		} catch (error) {
			// If either write fails, clean up both
			await Promise.allSettled([fs.remove(dataPath), fs.remove(metaPath)]);
			throw error;
		}
	}

	private async loadDatasetsFromDisk(): Promise<void> {
		try {
			await fs.ensureDir(this.dataDir);
			const files = await fs.readdir(this.dataDir);
			const dataFiles = files.filter((f) => f.endsWith(".json") && !f.endsWith(".meta.json"));

			const loadPromises = dataFiles.map(async (file) => this.loadSingleDataset(file));
			const results = await Promise.all(loadPromises);

			for (const result of results) {
				if (!result) continue;

				if (result.meta.kind === InsightDatasetKind.Sections || result.meta.kind === InsightDatasetKind.Rooms) {
					this.datasets.set(result.id, result.data);
					this.metadata.set(result.id, result.meta);
				}
			}
		} catch (_error) {
			// Start fresh with empty datasets
		}
	}

	private async loadSingleDataset(
		file: string
	): Promise<
		| { id: string; data: Section[]; meta: { kind: InsightDatasetKind } }
		| { id: string; data: Room[]; meta: { kind: InsightDatasetKind.Rooms } }
		| undefined
	> {
		const id = file.replace(".json", "");
		const filePath = path.join(this.dataDir, file);
		const metaPath = path.join(this.dataDir, `${id}.meta.json`);

		try {
			const [dataExists, metaExists] = await Promise.all([fs.pathExists(filePath), fs.pathExists(metaPath)]);

			if (!dataExists || !metaExists) {
				return undefined;
			}

			const [data, meta] = await Promise.all([fs.readJSON(filePath), fs.readJSON(metaPath)]);

			if (!Array.isArray(data) || !meta?.kind) {
				return undefined;
			}

			if (meta.kind === InsightDatasetKind.Sections) {
				return { id, data: data as Section[], meta };
			} else if (meta.kind === InsightDatasetKind.Rooms) {
				return { id, data: data as Room[], meta };
			} else {
				return undefined;
			}
		} catch (_error) {
			return undefined;
		}
	}

	public async removeDataset(id: string): Promise<string> {
		// Step 1: Check that ID is valid
		// Step 2: Check to see if ID exists
		// Step 3: Remove ID from datasets & metadata
		// Step 4: Remove ID-associated information from persistent storage

		// Ensure initialization
		await this.ensureInitialized();

		// Step 1
		DatasetValidator.validateId(id);

		// Step 2
		if (!this.datasets.has(id)) {
			throw new NotFoundError("This dataset doesn't exist");
		}

		// Step 3
		this.datasets.delete(id);
		this.metadata.delete(id);

		// Step 4
		const dataPath = path.join(this.dataDir, `${id}.json`);
		const metaPath = path.join(this.dataDir, `${id}.meta.json`);

		try {
			await Promise.all([fs.remove(dataPath), fs.remove(metaPath)]);
			return id;
		} catch (error) {
			throw new InsightError(`Failed to remove dataset files: ${error}`);
		}
	}

	public async performQuery(raw: unknown): Promise<InsightResult[]> {
		await this.ensureInitialized();
		let query: Query;
		try {
			query = this.reader.parseQuery(raw);
		} catch (err) {
			if (!(err instanceof InsightError)) {
				throw new InsightError("Invalid query string");
			}
			throw err;
		}
		await this.listDatasets();
		const datasetId = this.validator.validateQuery(query, this.metadata);
		let engine: BaseQueryEngine<Room | Section>;
		const kind = this.metadata.get(datasetId)?.kind!;
		if (kind === InsightDatasetKind.Sections) {
			engine = new SectionQueryEngine(this.datasets.get(datasetId) as Section[]);
		} else engine = new RoomQueryEngine(this.datasets.get(datasetId) as Room[]);

		engine = this.factory.createEngine(kind, this.datasets.get(datasetId)!);
		return engine.performQuery(query);
	}

	public async listDatasets(): Promise<InsightDataset[]> {
		await this.ensureInitialized();

		const result: InsightDataset[] = [];

		for (const [id, data] of this.datasets.entries()) {
			const meta = this.metadata.get(id);
			if (meta) {
				result.push({
					id,
					kind: meta.kind,
					numRows: data.length,
				});
			}
		}

		return result;
	}
}
