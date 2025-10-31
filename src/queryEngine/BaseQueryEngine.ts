import { InsightDatasetKind, InsightResult, ResultTooLargeError } from "../controller/IInsightFacade";
import { Filter, Options, Query } from "./QueryTypes";
import { TransformEngine } from "./TransformEngine";

export abstract class BaseQueryEngine<T> {
	protected dataset: T[];
	protected static readonly MAX_RESULT_LENGTH = 5000;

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

	protected abstract getKind(): InsightDatasetKind;
	protected abstract performQueryFilter(filter: Filter): T[];
	protected abstract generateResults(items: T[], columns: string[]): InsightResult[];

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
