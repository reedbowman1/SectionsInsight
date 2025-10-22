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

	public constructor() {
		this.datasetIds = [];
	}

	public loadDatasetIds(ids: string[]): void {
		this.datasetIds = ids;
	}

	public validateQuery(query: Query, ids: string[]): void {
		this.loadDatasetIds(ids);
		this.validateOptions(query.options);
		this.validateFilter(query.body.where);
		if (query.transformations) {
			this.validateTransformations(query.transformations, query.options.columns);
		}
		return;
	}

	private validateTransformations(transformations: Transformations, columns: string[]): void {
		const cols = new Set<string>(columns);
		for (const item of transformations.group) {
			if (!columns.includes(item)) {
				throw new InsightError("Keys in COLUMNS must be in GROUP or APPLY when TRANSFORMATIONS is present");
			} else {
				cols.delete(item);
			}
		}
		this.validateApplyRules(transformations.apply, cols);
		if (cols.size > 0) {
			throw new InsightError("Keys in COLUMNS must be in GROUP or APPLY when TRANSFORMATIONS is present");
		}
		return;
	}

	private validateApplyRules(apply: ApplyRule[], cols: Set<string>): void {
		return;
	}

	public validateOptions(options: Options): void {
		const validKeys = ["dept", "id", "instructor", "title", "uuid", "avg", "pass", "fail", "audit", "year"];
		if (options.order && !options.columns.includes(options.order)) {
			throw new InsightError("ORDER key must be in COLUMNS");
			//return false;
		}

		if (options.columns.length === 0) {
			throw new InsightError("COLUMNS must be a non-empty array");
			//return false;
		}
		options.columns.map((key: string) => {
			const keyField = this.parseKey(key).at(1);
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
			//console.log("invalid op");
			throw new InsightError("Invalid query string");
		}
		if (typeof sFilter.input !== "string") {
			throw new InsightError("Invalid value type in IS, should be string");
		}
		if (this.getSInputString(sFilter.input).includes("*")) {
			//console.log("invalid input string");
			throw new InsightError("Asterisks (*) can only be the first or last characters of input strings");
		}
		const sField = this.parseKey(sFilter.key).at(1);
		if (sField !== "dept" && sField !== "id" && sField !== "instructor" && sField !== "title" && sField !== "uuid") {
			//console.log("invalid key");
			throw new InsightError("Invalid key " + sFilter.key + " in IS");
		}
		//console.log("validating key id for ", sFilter.key);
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
