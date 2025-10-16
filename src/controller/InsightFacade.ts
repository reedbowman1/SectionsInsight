import {
	IInsightFacade,
	InsightDataset,
	InsightDatasetKind,
	InsightError,
	InsightResult,
	NotFoundError,
	ResultTooLargeError,
} from "./IInsightFacade";
import { Section } from "../model/Section";
import { DatasetValidator } from "../dataUtils/datasetUtils";
import { DatasetProcessor } from "../dataProcessor/datasetProcessor";
import path from "path";
import fs from "fs-extra";
import { QueryEngine } from "../queryEngine/QueryEngine";
import { JSONReader } from "../queryEngine/JSONReader";
import { Query } from "../queryEngine/QueryTypes";
import { QueryValidator } from "../queryEngine/QueryValidator";
/**
 * This is the main programmatic entry point for the project.
 * Method documentation is in IInsightFacade
 *
 */

export default class InsightFacade implements IInsightFacade {
	private datasets: Map<string, Section[]>;
	private metadata: Map<string, { kind: InsightDatasetKind }>;
	private dataDir: string;
	private processor: DatasetProcessor;
	private initialized: boolean = false;
	private reader: JSONReader;
	private validator: QueryValidator;
	private static readonly MAX_RESULT_LENGTH = 5000;

	constructor() {
		this.datasets = new Map();
		this.metadata = new Map();
		this.processor = new DatasetProcessor();
		this.dataDir = path.join(__dirname, "..", "..", "data");
		this.reader = new JSONReader();
		this.validator = new QueryValidator();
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
		const sections = await this.processor.processZipContent(content);

		// Sotring files to memeory in map
		this.datasets.set(id, sections);
		this.metadata.set(id, { kind });

		await this.saveToDisk(id, sections, kind);

		return Array.from(this.datasets.keys());
	}

	private async saveToDisk(id: string, sections: Section[], kind: InsightDatasetKind): Promise<void> {
		// Ensure the data directory exists (creates it if it doesn't)
		await fs.ensureDir(this.dataDir);

		// Save the sections data
		const dataPath = path.join(this.dataDir, `${id}.json`);
		const metaPath = path.join(this.dataDir, `${id}.meta.json`);

		try {
			// Write both files in parallel - both must complete
			await Promise.all([fs.writeJSON(dataPath, sections), fs.writeJSON(metaPath, { kind })]);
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
				if (result) {
					this.datasets.set(result.id, result.sections);
					this.metadata.set(result.id, result.meta);
				}
			}
		} catch (_error) {
			// Start fresh with empty datasets
		}
	}

	private async loadSingleDataset(
		file: string
	): Promise<{ id: string; sections: Section[]; meta: { kind: InsightDatasetKind } } | undefined> {
		const id = file.replace(".json", "");
		const filePath = path.join(this.dataDir, file);
		const metaPath = path.join(this.dataDir, `${id}.meta.json`);

		try {
			const [dataExists, metaExists] = await Promise.all([fs.pathExists(filePath), fs.pathExists(metaPath)]);

			if (!dataExists || !metaExists) {
				return undefined;
			}

			const [sections, meta] = await Promise.all([fs.readJSON(filePath), fs.readJSON(metaPath)]);

			if (!Array.isArray(sections) || !meta?.kind) {
				return undefined;
			}

			return { id, sections, meta };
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
			throw new InsightError("Invalid query string");
		}
		const currDatasets = await this.listDatasets();
		const currIds = new Array<string>();
		for (const item of currDatasets) {
			currIds.push(item.id);
		}
		this.validator.validateQuery(query, currIds);
		const retrieval = this.datasets.get(this.retrieveDatasetId(query));
		let engine: QueryEngine;
		if (retrieval) engine = new QueryEngine(retrieval);
		else {
			throw new InsightError("Invalid Dataset Referenced");
		}
		const results = engine.performQueryFilter(query.body.where);
		if (results.length > InsightFacade.MAX_RESULT_LENGTH) throw new ResultTooLargeError();
		return engine.sortResults(results, query.options);
	}

	private retrieveDatasetId(query: Query): string {
		if (query.options.columns.at(0) === undefined) throw new InsightError();
		const id = query.options.columns.at(0)?.split("_").at(0);
		if (!id) throw new InsightError("Columns references nonexistent dataset");
		else return id;
	}

	public async listDatasets(): Promise<InsightDataset[]> {
		await this.ensureInitialized();

		const result: InsightDataset[] = [];

		for (const [id, sections] of this.datasets.entries()) {
			const meta = this.metadata.get(id);
			if (meta) {
				result.push({
					id,
					kind: meta.kind,
					numRows: sections.length,
				});
			}
		}

		return result;
	}
}
