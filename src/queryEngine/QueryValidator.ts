import { InsightDatasetKind, InsightError } from "../controller/IInsightFacade";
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
	Sort,
} from "./QueryTypes";

export class QueryValidator {
	private datasets: Map<string, { kind: InsightDatasetKind }>;
	private validApplyKeys: Set<string>;
	private referencedDataset: string;

	public constructor() {
		this.referencedDataset = "";
		this.datasets = new Map();
		this.validApplyKeys = new Set<string>();
	}

	public loadDatasets(data: Map<string, { kind: InsightDatasetKind }>): void {
		this.datasets = data;
	}

	public validateQuery(query: Query, data: Map<string, { kind: InsightDatasetKind }>): string {
		this.referencedDataset = "";
		this.validApplyKeys.clear();
		this.loadDatasets(data);
		this.validateFilter(query.body.where);
		if (query.transformations) {
			this.validateTransformations(query.transformations, query.options.columns);
		}
		this.validateOptions(query.options);
		return this.referencedDataset;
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

		if (this.validApplyKeys.has(rule.applyKey)) throw new InsightError("Duplicate APPLY key " + rule.applyKey);
		this.validateKey(rule.field, rule.applyToken);
		this.validApplyKeys.add(rule.applyKey);
		return;
	}

	public validateOptions(options: Options): void {
		if (options.order && typeof options.order === "object") this.validateSort(options);
		if (typeof options.order === "string" && !options.columns.includes(options.order as string)) {
			throw new InsightError("ORDER key must be in COLUMNS");
			//return false;
		}

		this.validateColumns(options);
		return;
	}

	private validateSort(options: Options): void {
		const order = options.order as Sort;
		if (!(order.dir === "UP" || order.dir === "DOWN")) throw new InsightError("Invalid ORDER direction");
		if (order.keys.length < 1) throw new InsightError("ORDER keys must be a non-empty array");
		for (const key of order.keys) {
			if (!options.columns.includes(key)) throw new InsightError("All ORDER keys must be in COLUMNS");
		}
	}

	private validateColumns(options: Options): void {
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
			this.validateKey(key, "COLUMNS");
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
		this.validateKey(mFilter.key, mFilter.op);
		return;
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
		this.validateKey(sFilter.key, sFilter.op);
		return;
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

	private validateKey(key: string, token: string): void {
		if (key === "") throw new InsightError("Referenced dataset cannot be an empty string");
		const parts = key.split("_");
		if (parts.length !== 2) {
			throw new InsightError("Invalid key: " + key + " in " + token);
		}
		const id = String(parts.at(0));
		this.validateKeyId(id);
		const field = parts.at(1);
		if (!field) throw new InsightError("Invalid key: " + key + " in " + token);
		this.validateKeyField(field as string, token, this.datasets.get(id)?.kind as InsightDatasetKind);
		return;
	}

	private validateKeyField(field: string, token: string, kind: InsightDatasetKind): void {
		let validSFields: string[];
		let validMFields: string[];
		switch (kind) {
			case InsightDatasetKind.Sections:
				validMFields = ["avg", "pass", "fail", "audit", "year"];
				validSFields = ["dept", "id", "instructor", "title", "uuid"];
				break;
			case InsightDatasetKind.Rooms:
				validMFields = ["lat", "lon", "seats"];
				validSFields = ["fullname", "shortname", "number", "name", "address", "type", "furniture", "href"];
				break;
		}
		if (token === "COUNT" || token === "COLUMNS") {
			if (!validMFields.includes(field) && !validSFields.includes(field))
				throw new InsightError("Invalid key: " + field + " in " + token);
			return;
		}
		if (token === "IS") {
			if (!validSFields.includes(field)) throw new InsightError("Invalid key: " + field + " in " + token);
			return;
		}
		if (!validMFields.includes(field)) throw new InsightError("Invalid key: " + field + " in " + token);
		return;
	}

	public validateKeyId(id: string): void {
		if (this.referencedDataset !== "") {
			if (id !== this.referencedDataset) throw new InsightError('Referenced dataset "' + id + '" not added yet');
			return;
		}
		if (!this.datasets.has(id)) throw new InsightError('Referenced dataset "' + id + '" not added yet');
		this.referencedDataset = id;
		return;
	}
}
