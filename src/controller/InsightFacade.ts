import JSZip = require("jszip");
import { IInsightFacade, InsightDataset, InsightDatasetKind, InsightResult } from "./IInsightFacade";
import { Section } from "./Section";
/**
 * This is the main programmatic entry point for the project.
 * Method documentation is in IInsightFacade
 *
 */

export default class InsightFacade implements IInsightFacade {
	private datasets: Map<string, Section[]>;
	private dataDir: string;

	constructor() {
		this.datasets = new Map();
		this.dataDir = "./data";
	}

	public async addDataset(id: string, content: string, kind: InsightDatasetKind): Promise<string[]> {
		// TODO: Remove this once you implement the methods!
		// throw new Error(
		// 	`InsightFacadeImpl::addDataset() is unimplemented! - id=${id}; content=${content?.length}; kind=${kind}`
		// );

		// TODO : Write helper functions to determine valid inputs to addDataset's paramters

		// Helper function for processing zip content
		const sections = await this.processZipContent(content);

		// Sotring files to memeory in map
		this.datasets.set(id, sections);

		return Array.from(this.datasets.keys());
	}

	private async processZipContent(content: string): Promise<Section[]> {
		const sections: Section[] = [];

		// Decoding from base64 to binary
		const bufferContent = Buffer.from(content, "base64");

		// loading the zip file using JSZip
		const zip = await JSZip.loadAsync(bufferContent);

		// Getting the course section file names
		const fileNames = Object.keys(zip.files);
		const courseFiles = fileNames.filter((name) => {
			return name.startsWith("courses/") && name.endsWith(".json") && !zip.files[name].dir;
		});

		// Process each JSON file
		for (const fileName of courseFiles) {
			const file = zip.files[fileName];
			const fileContent = await file.async("string");

			try {
				const jsonData = JSON.parse(fileContent);

				// Goes through the array of sections fro each course attributed to "Results"
				if (jsonData.result && Array.isArray(jsonData.result)) {
					for (const courseData of jsonData.result) {
						const section = this.parseSection(courseData);
						if (section !== null) {
							sections.push(section);
						}
					}
				}
			} catch (error) {
				// Skip if invalid JSON File
				continue;
			}
		}

		return sections;
	}

	private parseSection(courseData: any): Section | null {
		try {
			// List of required fields for our implementation
			const requiredFields = ["Subject", "Course", "Avg", "Professor", "Title", "Pass", "Fail", "Audit", "id"];

			// Check to see if all required fields are in course data object
			for (const field of requiredFields) {
				if (!(field in courseData)) {
					return null;
				}
			}


			return {
				dept: String(courseData.Subject),
				id: String(courseData.Course),
				avg: Number(courseData.Avg),
				instructor: String(courseData.Professor),
				title: String(courseData.Title),
				pass: Number(courseData.Pass),
				fail: Number(courseData.Fail),
				audit: Number(courseData.Audit),
				uuid: String(courseData.id),
				year: Number(courseData.year)
			};
		} catch (error) {
			return null;
		}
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
