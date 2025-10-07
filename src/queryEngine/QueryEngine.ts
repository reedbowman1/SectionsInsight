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
import { JSONReader } from "./JSONReader";
import { Query } from "./QueryTypes";
import { QueryValidator } from "./QueryValidator";

export class QueryEngine {
	private reader: JSONReader;
	private validator: QueryValidator;
	private datasets: Map<string, Section[]>;
	private dataset: Section[];
	private datasetKey: string;

	constructor(datasets: Map<string, Section[]>) {
		this.reader = new JSONReader();
		this.validator = new QueryValidator();
		this.datasets = datasets;
		this.dataset = [];
		this.datasetKey = "";
	}

	public async executeQuery(raw: unknown) {
		const query = this.reader.parseQuery(raw);
		if (!this.validator.validateQuery(query)) throw new InsightError("Invalid Query");
		const retrieval = this.datasets.get(this.retrieveDatasetId(query));
		if (retrieval) this.dataset = retrieval;
		else throw new InsightError("Invalid Dataset Referenced");
		this.datasetKey = this.retrieveDatasetId(query);
		const results = this.performQueryFilter(query.body.where);
		if (results.length > 5000) throw new ResultTooLargeError();
		return this.sortResults(results);
	}

	private performQueryFilter(filter: any): Section[] {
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

	private handleSComparison(filter: any): Section[] {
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

	private handleMComparison(filter: any): Section[] {
		const sections: Section[] = [];
		const input = filter.input;
		for (const section of this.dataset) {
			if (this.getSectionMField(section, filter.key.split("_").at(1)) === input) {
				sections.push(section);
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
		const results: InsightResult[] = [];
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

	private retrieveDatasetId(query: Query): string {
		if (query.options.columns.at(0) == undefined) throw new InsightError();
		const id = query.options.columns.at(0)?.split("_").at(0);
		if (!id) throw new InsightError("Columns references nonexistent dataset");
		else return id;
	}
}
