import { Section } from "../model/Section";
import { MComparison, SComparison } from "./QueryTypes";
import { InsightDatasetKind, InsightError, InsightResult } from "../controller/IInsightFacade";
import { BaseQueryEngine } from "./BaseQueryEngine";

export class SectionQueryEngine extends BaseQueryEngine<Section> {
	constructor(dataset: Section[]) {
		super(dataset);
	}

	protected getKind(): InsightDatasetKind {
		return InsightDatasetKind.Sections;
	}

	protected handleSComparison(filter: SComparison): Section[] {
		const input = filter.input;
		const field = filter.key.split("_").at(1) as string;
		const sections: Section[] = [];
		for (const section of this.dataset) {
			const value = SectionQueryEngine.getSectionSField(section, field);
			if (this.matchSInput(value, input)) {
				sections.push(section);
			}
		}
		return sections;
	}

	protected handleMComparisonLT(filter: MComparison): Section[] {
		const input = filter.input;
		const sections: Section[] = [];
		for (const section of this.dataset) {
			if (SectionQueryEngine.getSectionMField(section, filter.key.split("_").at(1) as string) < input) {
				sections.push(section);
			}
		}
		return sections;
	}

	protected handleMComparisonEQ(filter: MComparison): Section[] {
		const input = filter.input;
		const sections: Section[] = [];
		for (const section of this.dataset) {
			if (SectionQueryEngine.getSectionMField(section, filter.key.split("_").at(1) as string) === input) {
				sections.push(section);
			}
		}
		return sections;
	}

	protected handleMComparisonGT(filter: MComparison): Section[] {
		const input = filter.input;
		const sections: Section[] = [];
		for (const section of this.dataset) {
			if (SectionQueryEngine.getSectionMField(section, filter.key.split("_").at(1) as string) > input) {
				sections.push(section);
			}
		}
		return sections;
	}

	public generateResults(sections: Section[], columns: string[]): InsightResult[] {
		const results: InsightResult[] = [];

		for (const section of sections) {
			const result: InsightResult = {};
			for (const column of columns) {
				const [dataset, field] = column.split("_");
				dataset;
				if (["dept", "id", "instructor", "title", "uuid"].includes(field)) {
					result[column] = SectionQueryEngine.getSectionSField(section, field);
				} else if (["avg", "pass", "fail", "audit", "year"].includes(field)) {
					result[column] = SectionQueryEngine.getSectionMField(section, field);
				}
			}
			results.push(result);
		}

		return results;
	}

	public static getSectionSField(section: Section, attribute: string): string {
		switch (attribute) {
			case "dept":
				return section.dept;
			case "id":
				return section.id;
			case "instructor":
				return section.instructor;
			case "title":
				return section.title;
			case "uuid":
				return section.uuid;
			default:
				throw new InsightError("Invalid section attribute");
		}
	}

	public static getSectionMField(section: Section, attribute: string): number {
		switch (attribute) {
			case "avg":
				return section.avg;
			case "pass":
				return section.pass;
			case "fail":
				return section.fail;
			case "audit":
				return section.audit;
			case "year":
				return section.year;
			default:
				throw new InsightError("Invalid section attribute");
		}
	}
}
