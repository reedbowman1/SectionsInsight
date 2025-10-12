import { IInsightFacade, InsightDataset, InsightDatasetKind, InsightError, InsightResult } from "./IInsightFacade";
import { Section } from "../model/Section";
import { DatasetValidator } from "../dataUtils/datasetUtils";
import { DatasetProcessor } from "../dataProcessor/datasetProcessor";
/**
 * This is the main programmatic entry point for the project.
 * Method documentation is in IInsightFacade
 *
 */

export default class InsightFacade implements IInsightFacade {
	public datasets: Map<string, Section[]>;
	private dataDir: string;
	private processor: DatasetProcessor;

	constructor() {
		this.datasets = new Map();
		this.processor = new DatasetProcessor();
		this.dataDir = "./data";
	}

	public async addDataset(id: string, content: string, kind: InsightDatasetKind): Promise<string[]> {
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

		return Array.from(this.datasets.keys());
	}

	public async removeDataset(id: string): Promise<string> {
		// TODO: Remove this once you implement the methods!
		throw new Error(`InsightFacadeImpl::removeDataset() is unimplemented! - id=${id};`);
	}

	public async performQuery(query: unknown): Promise<InsightResult[]> {
		// TODO: Remove this once you implement the methods!
		throw new Error(`InsightFacadeImpl::performQuery() is unimplemented! - query=${query};`);
	}

	public async listDatasets(): Promise<InsightDataset[]> {
		// TODO: Remove this once you implement the methods!
		throw new Error(`InsightFacadeImpl::listDatasets is unimplemented!`);
	}
}
