import { InsightDatasetKind, InsightError, InsightResult, ResultTooLargeError } from "../controller/IInsightFacade";
import { Filter, LogicComparison, MComparison, Negation, Options, Query, SComparison } from "./QueryTypes";
import { TransformEngine } from "./TransformEngine";

export abstract class BaseQueryEngine<T> {
	protected dataset: T[];
	protected static readonly MAX_RESULT_LENGTH = 5000;

	protected abstract getKind(): InsightDatasetKind;
	protected abstract generateResults(items: T[], columns: string[]): InsightResult[];
	protected abstract handleMComparisonLT(filter: MComparison): T[];
	protected abstract handleMComparisonGT(filter: MComparison): T[];
	protected abstract handleMComparisonEQ(filter: MComparison): T[];
	protected abstract handleSComparison(filter: SComparison): T[];

	constructor(dataset: T[]) {
		this.dataset = dataset;
	}

	public setDataset(dataset: T[]): void {
		this.dataset = dataset;
	}

	public performQuery(query: Query): InsightResult[] {
		const filtered = this.performQueryFilter(query.body.where);
		if (filtered.length > BaseQueryEngine.MAX_RESULT_LENGTH) throw new ResultTooLargeError();

		let results: InsightResult[];
		if (query.transformations) {
			const transformer = new TransformEngine<T>();
			results = transformer.performTransformations(filtered, query.transformations, this.getKind());
		} else results = this.generateResults(filtered, query.options.columns);

		return this.sortResults(query.options, results);
	}

	public performQueryFilter(filter: Filter): T[] {
		switch (filter.type) {
			case "EMPTY":
				const data: T[] = this.dataset;
				return data;
			case "LOGIC":
				return this.handleLogicComparison(filter as LogicComparison);
			case "MCOMPARISON":
				return this.handleMComparison(filter as MComparison);
			case "SCOMPARISON":
				return this.handleSComparison(filter as SComparison);
			case "NEGATION":
				return this.handleNegation(filter as Negation);
			default:
				throw new InsightError("Invalid filter type");
		}
	}

	private sortResults(options: Options, results: InsightResult[]): InsightResult[] {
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

	protected handleMComparison(filter: MComparison): T[] {
		switch (filter.op) {
			case "LT":
				return this.handleMComparisonLT(filter);
			case "GT":
				return this.handleMComparisonGT(filter);
			case "EQ":
				return this.handleMComparisonEQ(filter);
		}
	}

	protected handleNegation(filter: Negation): T[] {
		const allItems = this.performQueryFilter({
			type: "EMPTY",
			op: "EMPTY",
		});
		const negatedSet = new Set<T>(this.performQueryFilter(filter.filter));
		return allItems.filter((item) => !negatedSet.has(item));
	}

	protected handleLogicComparison(filter: LogicComparison): T[] {
		const filterList = filter.filterList;
		let results: T[] = [];
		if (filter.op === "AND") {
			results = this.handleAnd(filterList);
		} else if (filter.op === "OR") {
			results = this.handleOr(filterList);
		}
		return results;
	}

	protected handleAnd(filterList: Filter[]): T[] {
		const allResults: T[][] = filterList.map((subFilter) => this.performQueryFilter(subFilter));
		return allResults.reduce((acc, curr) => acc.filter((item) => curr.includes(item)));
	}

	protected handleOr(filterList: Filter[]): T[] {
		const results: T[] = [];
		const allResults: T[][] = [];

		for (const subFilter of filterList) {
			const subResults = this.performQueryFilter(subFilter);
			allResults.push(subResults);
		}
		const seen = new Set<T>();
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

	protected matchSInput(value: string, pattern: string): boolean {
		// exact match
		if (pattern === value) {
			return true;
		}

		const startsWithStar = pattern.startsWith("*");
		const endsWithStar = pattern.endsWith("*");

		// both start and end: contains
		if (startsWithStar && endsWithStar) {
			const inner = pattern.slice(1, -1);
			return value.includes(inner);
		}

		// starts with star: endsWith
		if (startsWithStar) {
			const inner = pattern.slice(1);
			return value.endsWith(inner);
		}

		// ends with star: startsWith
		if (endsWithStar) {
			const inner = pattern.slice(0, -1);
			return value.startsWith(inner);
		}

		// otherwise not matched (already handled exact above)
		return false;
	}
}
