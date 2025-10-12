import { InsightError } from "../controller/IInsightFacade";
import { Section } from "../model/Section";
import JSZip from "jszip";

export class DatasetProcessor {
	/* Function processZipContent that calls on other helper methods to process
       and parse course sections.
       1. Encode Base64 String into Binary 
       2. Create zip object using JSZip from Binary Buffer
       3. Find course JSON files from zip
       4. Extract sections from each individual course
       */

	private static OVERALL_SECTION_YEAR = 1900;

	public async processZipContent(content: string): Promise<Section[]> {
		const Buffer = this.decodeBase64(content);
		const zip = await this.getZip(Buffer);
		const courseFiles = this.getCourses(zip);
		const sections = await this.getSections(courseFiles, zip);
		return sections;
	}

	private decodeBase64(content: string): Buffer {
		try {
			return Buffer.from(content, "base64");
		} catch {
			throw new InsightError("Invalid Base64 content");
		}
	}

	private async getZip(buffer: Buffer): Promise<JSZip> {
		try {
			return await JSZip.loadAsync(buffer);
		} catch {
			throw new InsightError("Invalid zip file");
		}
	}

	private getCourses(zip: JSZip): string[] {
		const fileNames = Object.keys(zip.files);
		return fileNames.filter((name) => {
			return name.startsWith("courses/") && name.endsWith(".json") && !zip.files[name].dir;
		});
	}

	private async getSections(courses: string[], zip: JSZip): Promise<Section[]> {
		const sectionPromises = courses.map(async (courseName) => this.extractSections(zip.files[courseName]));

		const sections = await Promise.all(sectionPromises);

		return sections.flat();
	}

	private async extractSections(file: JSZip.JSZipObject): Promise<Section[]> {
		const sections: Section[] = [];

		try {
			const fileContent = await file.async("string");
			const jsonData = JSON.parse(fileContent);

			if (!jsonData.result || !Array.isArray(jsonData.result)) {
				return sections;
			}

			for (const courseData of jsonData.result) {
				const section = this.parseSection(courseData);
				if (section !== null) {
					sections.push(section);
				}
			}
		} catch {
			return sections;
		}
		return sections;
	}

	private parseSection(courseData: any): Section | null {
		if (this.hasRequiredFields(courseData)) {
			let year: number;
			if (courseData.Section === "overall") {
				year = DatasetProcessor.OVERALL_SECTION_YEAR;
			} else if ("Year" in courseData) {
				year = Number(courseData.Year);
			} else {
				year = DatasetProcessor.OVERALL_SECTION_YEAR;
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
				year: year,
			};
		}
		return null;
	}

	private hasRequiredFields(courseData: any): boolean {
		const requiredFields = ["Subject", "Course", "Avg", "Professor", "Title", "Pass", "Fail", "Audit", "id"];

		for (const field in requiredFields) {
			if (!(field in courseData)) {
				return false;
			}
		}
		return true;
	}
}
