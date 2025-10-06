// class Dataset {
// 	id: string;
// 	kind: InsightDatasetKind;
// 	sections: Section[];
// 	numRows: number;
// }

export interface Dataset {
	id: string;
	kind: string;
	sections: Section[];
	numRows: number;
}

export interface Section {
	dept: string;
	id: string;
	avg: number;
	instructor: string;
	title: string;
	pass: number;
	fail: number;
	audit: number;
	uuid: string;
	year: number;
}

import { InsightError, ResultTooLargeError, InsightResult } from "../controller/IInsightFacade";
import { Query } from "./QueryTypes";

export class QueryEngine {
	query: Query;
	datasets: Dataset[];

	constructor(query: Query) {
		this.query = query;
		this.datasets = [{ id: "", kind: "", sections: [], numRows: 0 }]; // Placeholder until datasets are implemented
	}

	public executeQuery() {
		const results = this.performQueryFilter(this.query.body.where);
		if (results.length > 5000) throw new ResultTooLargeError();
		return this.sortResults(results);
	}

	private performQueryFilter(filter: any): Section[] {
		switch (filter.type) {
			case "EMPTY":
				let sections: Section[] = [];
				for (const dataset of this.datasets) {
					for (const section of dataset.sections) {
						sections.push(section);
					}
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

	private handleSComparison(filter: any): Section[] {
		let sections: Section[] = [];
		const input = filter.input;
		const keyParts = filter.key.split("_");
		for (const dataset of this.datasets) {
			if (dataset.id === keyParts[0]) {
				// TODO: implement wildcard matching
				for (const section of dataset.sections) {
					if (this.getSectionSField(section, keyParts[1]) === input) {
						sections.push(section);
					}
				}
			}
		}
		return sections;
	}

	private handleMComparison(filter: any): Section[] {
		let sections: Section[] = [];
		const input = filter.input;
		const keyParts = filter.key.split("_");
		for (const dataset of this.datasets) {
			if (dataset.id === keyParts[0]) {
				for (const section of dataset.sections) {
					if (this.getSectionMField(section, keyParts[1]) === input) {
						sections.push(section);
					}
				}
			}
		}
		return sections;
	}

	private handleNegation(filter: any): Section[] {
		const allSections = this.performQueryFilter({ type: "EMPTY" });
		const negatedSections = this.performQueryFilter(filter.filter);
		const negatedSet = new Set(negatedSections);
		return allSections.filter((section) => !negatedSet.has(section));
	}

	private handleLogicComparison(filter: any): Section[] {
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

	private handleAnd(filterList: any[]): Section[] {
		let results: Section[] = [];
		const allResults: Section[][] = [];
		for (const subFilter of filterList) {
			const subResults = this.performQueryFilter(subFilter);
			allResults.push(subResults);
		}
		if (allResults.length > 0) {
			results = allResults[0];
			allResults.slice(1).forEach((currentArray) => {
				results = results.filter((item) => currentArray.some((other) => other === item));
			});
		}
		return results;
	}

	private handleOr(filterList: any[]): Section[] {
		let results: Section[] = [];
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

	private getSectionSField(section: Section, attribute: string): string {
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

	private getSectionMField(section: Section, attribute: string): number {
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

	private async sortResults(sections: Section[]): Promise<InsightResult[]> {
		let results: InsightResult[] = [];
		for (const section of sections) {
			const result: InsightResult = {
				dept: section.dept,
				id: section.id,
				avg: section.avg,
				instructor: section.instructor,
				title: section.title,
				pass: section.pass,
				fail: section.fail,
				audit: section.audit,
				uuid: section.uuid,
				year: section.year,
			};
			results.push(result);
		}

		return results;
	}
}
