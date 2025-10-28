import { InsightError } from "../controller/IInsightFacade";
import {
	Filter,
	LogicComparison,
	Query,
	MComparison,
	SComparison,
	Options,
	Negation,
	Transformations,
	ApplyRule,
} from "./QueryTypes";

export class QueryValidator {
	private datasetIds: string[];
	private validApplyKeys: Set<string>;

	public constructor() {
		this.datasetIds = [];
		this.validApplyKeys = new Set<string>();
	}

	public loadDatasetIds(ids: string[]): void {
		this.datasetIds = ids;
	}

	public validateQuery(query: Query, ids: string[]): void {
		this.validApplyKeys.clear();
		this.loadDatasetIds(ids);
		this.validateFilter(query.body.where);
		if (query.transformations) {
			this.validateTransformations(query.transformations, query.options.columns);
		}
		this.validateOptions(query.options);
		return;
	}

	private validateTransformations(transformations: Transformations, columns: string[]): void {
		for (const rule of transformations.apply) {
			this.validateApplyRule(rule);
		}

		for (const key of columns) {
			if (!transformations.group.includes(key)) {
				let included = 0;
				for (const applyRule of transformations.apply) {
					if (key === applyRule.applyKey) {
						included = 1;
						break;
					}
				}
				if (!included)
					throw new InsightError("Keys in COLUMNS must be in GROUP or APPLY when TRANSFORMATIONS is present");
			}
		}
		return;
	}

	private validateApplyRule(rule: ApplyRule): void {
		if (typeof rule.applyKey !== "string" || rule.applyKey.length === 0 || rule.applyKey.includes("_")) {
			throw new InsightError("Invalid query string");
		}
		const allowed = ["MAX", "MIN", "AVG", "SUM", "COUNT"];
		if (!allowed.includes(rule.applyToken)) {
			throw new InsightError("Invalid transformation operator");
		}

		if (typeof rule.field !== "string") {
			throw new InsightError("Invalid apply rule target key");
		}
		this.validateKeyId(rule.field);
		if (rule.applyToken !== "COUNT") {
			const mField = this.parseKey(rule.field)[1];
			if (mField !== "avg" && mField !== "pass" && mField !== "fail" && mField !== "audit" && mField !== "year") {
				throw new InsightError("Invalid key type in " + rule.applyToken);
			}
		}
		this.validApplyKeys.add(rule.applyKey);
		return;
	}

	public validateOptions(options: Options): void {
		if (options.order && !options.columns.includes(options.order)) {
			throw new InsightError("ORDER key must be in COLUMNS");
			//return false;
		}

		if (options.columns.length === 0) {
			throw new InsightError("COLUMNS must be a non-empty array");
			//return false;
		}
		options.columns.map((key: string) => {
			if (!key.includes("_")) {
				if (this.validApplyKeys.has(key)) {
					return;
				} else {
					throw new InsightError("Invalid key: " + key + " in COLUMNS");
				}
			}
			this.validateKeyId(key);
			const keyField = this.parseKey(key).at(1);
			const validKeys = ["dept", "id", "instructor", "title", "uuid", "avg", "pass", "fail", "audit", "year"];
			if (typeof keyField !== "string" || !validKeys.includes(keyField)) {
				throw new InsightError("Invalid key: " + key + " in COLUMNS");
			}
			this.validateKeyId(key);
		});
		return;
	}

	public validateFilter(filter: Filter): void {
		switch (filter.type) {
			case "EMPTY":
				return;
			case "LOGIC":
				return this.validateLogic(filter as LogicComparison);
			case "NEGATION":
				this.validateFilter((filter as Negation).filter);
				return;
			case "MCOMPARISON":
				this.validateMComparison(filter as MComparison);
				return;
			case "SCOMPARISON":
				return this.validateSComparison(filter as SComparison);
			default:
				return;
		}
	}
	private validateLogic(logicFilter: LogicComparison): void {
		if (logicFilter.filterList.length === 0) {
			throw new InsightError(logicFilter.op + " must be a non-empty array");
		}
		logicFilter.filterList.map((f: Filter) => this.validateFilter(f));
		return;
	}

	private validateMComparison(mFilter: MComparison): void {
		if (mFilter.op !== "LT" && mFilter.op !== "GT" && mFilter.op !== "EQ") {
			throw new InsightError("Invalid query string");
		}
		if (typeof mFilter.input !== "number") {
			throw new InsightError("Invalid value type in " + mFilter.op + ", should be number");
		}
		const mField = this.parseKey(mFilter.key).at(1);
		if (mField !== "avg" && mField !== "pass" && mField !== "fail" && mField !== "audit" && mField !== "year") {
			throw new InsightError("Invalid key " + mFilter.key + " in " + mFilter.op);
		}
		this.validateKeyId(mFilter.key);
	}

	private validateSComparison(sFilter: SComparison): void {
		if (sFilter.op !== "IS") {
			throw new InsightError("Invalid query string");
		}
		if (typeof sFilter.input !== "string") {
			throw new InsightError("Invalid value type in IS, should be string");
		}
		if (this.getSInputString(sFilter.input).includes("*")) {
			throw new InsightError("Asterisks (*) can only be the first or last characters of input strings");
		}
		const sField = this.parseKey(sFilter.key).at(1);
		if (sField !== "dept" && sField !== "id" && sField !== "instructor" && sField !== "title" && sField !== "uuid") {
			throw new InsightError("Invalid key " + sFilter.key + " in IS");
		}
		this.validateKeyId(sFilter.key);
		return;
	}

	public parseKey(key: string): string[] {
		const parts = key.split("_");
		if (parts.length !== 2) {
			return [];
		}
		return parts;
	}

	public getSInputString(input: string): string {
		// Check if string starts AND ends with asterisk
		if (input.startsWith("*") && input.endsWith("*")) {
			return input.slice(1, -1);
		}

		// Check if string only starts with asterisk
		if (input.startsWith("*")) {
			return input.slice(1);
		}

		// Check if string only ends with asterisk
		if (input.endsWith("*")) {
			return input.slice(0, -1);
		}

		// String contains no asterisks
		return input;
	}

	public validateKeyId(key: string): void {
		const id = this.parseKey(key).at(0);
		if (!id) throw new InsightError("Referenced dataset cannot be an empty string");
		if (!this.datasetIds.includes(id)) throw new InsightError('Referenced dataset "' + id + '" not added yet');
	}
}
