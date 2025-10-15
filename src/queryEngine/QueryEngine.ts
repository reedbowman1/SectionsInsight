import { Section } from "../model/Section";
import { Options } from "./QueryTypes";
import { InsightError, InsightResult } from "../controller/IInsightFacade";

export class QueryEngine {
	private dataset: Section[];

	constructor(dataset: Section[]) {
		this.dataset = dataset;
	}

	public performQueryFilter(filter: any): Section[] {
		switch (filter.type) {
			case "EMPTY":
				const sections: Section[] = [];
				for (const section of this.dataset) {
					sections.push(section);
				}
				return sections;
			case "LOGIC":
				return this.handleLogicComparison(filter);
			case "MCOMPARISON":
				return this.handleMComparison(filter);
			case "SCOMPARISON":
				return this.handleSComparison(filter);
			case "NEGATION":
				return this.handleNegation(filter);
			default:
				throw new InsightError("Invalid filter type");
		}
	}

	public handleSComparison(filter: any): Section[] {
		const sections: Section[] = [];
		const input = filter.input;
		// TODO: implement wildcard matching
		for (const section of this.dataset) {
			if (this.getSectionSField(section, filter.key.split("_").at(1)) === input) {
				sections.push(section);
			}
		}
		return sections;
	}

	public handleMComparison(filter: any): Section[] {
		switch (filter.op) {
			case "LT":
				return this.handleMComparisonLT(filter);
			case "GT":
				return this.handleMComparisonGT(filter);
			case "EQ":
				return this.handleMComparisonEQ(filter);
			default:
				throw new InsightError("Invalid MComparator");
		}
	}
	private handleMComparisonLT(filter: any): Section[] {
		const sections: Section[] = [];
		const input = filter.input;
		for (const section of this.dataset) {
			if (this.getSectionMField(section, filter.key.split("_").at(1)) < input) {
				sections.push(section);
			}
		}
		return sections;
	}

	private handleMComparisonEQ(filter: any): Section[] {
		const sections: Section[] = [];
		const input = filter.input;
		for (const section of this.dataset) {
			if (this.getSectionMField(section, filter.key.split("_").at(1)) === input) {
				sections.push(section);
			}
		}
		return sections;
	}

	private handleMComparisonGT(filter: any): Section[] {
		const sections: Section[] = [];
		const input = filter.input;
		for (const section of this.dataset) {
			if (this.getSectionMField(section, filter.key.split("_").at(1)) > input) {
				sections.push(section);
			}
		}
		return sections;
	}

	public handleNegation(filter: any): Section[] {
		const allSections = this.performQueryFilter({ type: "EMPTY" });
		const negatedSections = this.performQueryFilter(filter.filter);
		const negatedSet = new Set(negatedSections);
		return allSections.filter((section) => !negatedSet.has(section));
	}

	public handleLogicComparison(filter: any): Section[] {
		const filterList = filter.filterList;
		let results: Section[] = [];
		if (filter.op === "AND") {
			results = this.handleAnd(filterList);
		} else if (filter.op === "OR") {
			results = this.handleOr(filterList);
		} else {
			throw new InsightError("Invalid logic operator");
		}
		return results;
	}

	public handleAnd(filterList: any[]): Section[] {
		const allResults: Section[][] = filterList.map((subFilter) => this.performQueryFilter(subFilter));
		if (allResults.length === 0) {
			return [];
		}
		return allResults.reduce((acc, curr) => acc.filter((item) => curr.includes(item)));
	}

	public handleOr(filterList: any[]): Section[] {
		const results: Section[] = [];
		const allResults: Section[][] = [];

		for (const subFilter of filterList) {
			const subResults = this.performQueryFilter(subFilter);
			allResults.push(subResults);
		}
		const seen = new Set<Section>();
		allResults.forEach((arr) => {
			arr.forEach((item) => {
				if (!seen.has(item)) {
					seen.add(item);
					results.push(item);
				}
			});
		});
		return results;
	}

	public getSectionSField(section: Section, attribute: string): string {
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

	public getSectionMField(section: Section, attribute: string): number {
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

	public async sortResults(sections: Section[], options: Options): Promise<InsightResult[]> {
		const results: InsightResult[] = [];

		for (const section of sections) {
			const result: InsightResult = {};
			for (const column of options.columns) {
				const [dataset, field] = column.split("_");
				dataset;
				if (["dept", "id", "instructor", "title", "uuid"].includes(field)) {
					result[column] = this.getSectionSField(section, field);
				} else if (["avg", "pass", "fail", "audit", "year"].includes(field)) {
					result[column] = this.getSectionMField(section, field);
				}
			}
			results.push(result);
		}

		// If order is specified, sort the results
		if (options.order) {
			results.sort((a, b) => {
				const aVal = a[options.order as string];
				const bVal = b[options.order as string];

				if (typeof aVal === "string" && typeof bVal === "string") {
					return aVal.localeCompare(bVal);
				}
				return Number(aVal) - Number(bVal);
			});
		}

		return results;
	}
}
