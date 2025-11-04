import { InsightError } from "../controller/IInsightFacade";
import {
	Query,
	Body,
	Filter,
	LogicComparison,
	MComparison,
	SComparison,
	Negation,
	Options,
	Transformations,
	ApplyRule,
	Sort,
} from "./QueryTypes";
export class JSONReader {
	public parseQuery(raw: unknown): Query {
		if (typeof raw !== "object" || raw === null) {
			throw new InsightError("Query must be an object");
		}
		const obj = raw as object;

		if (!("WHERE" in obj)) {
			throw new InsightError("Query missing WHERE");
		}
		if (!("OPTIONS" in obj)) {
			throw new InsightError("Query missing OPTIONS");
		}

		// Check for extra keys
		const allowedKeys = ["WHERE", "OPTIONS", "TRANSFORMATIONS"];
		const queryKeys = Object.keys(obj);
		const hasExtraKeys = queryKeys.some((key) => !allowedKeys.includes(key));
		if (hasExtraKeys) {
			throw new InsightError("Query contains invalid fields");
		}
		if (obj.WHERE === null || typeof obj.WHERE !== "object") {
			throw new InsightError("WHERE must be an object");
		}
		const body: Body = { where: this.parseFilter(obj.WHERE) };
		const options: Options = this.parseOptions(obj.OPTIONS);
		if ("TRANSFORMATIONS" in obj) {
			const transformations: Transformations = this.parseTransformations(obj.TRANSFORMATIONS);
			return { body, options, transformations };
		}

		return { body, options };
	}

	private parseTransformations(raw: any): Transformations {
		if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
			throw new InsightError("TRANSFORMATIONS not well typed");
		}
		if (!("GROUP" in raw)) throw new InsightError("TRANSFORMATIONS missing GROUP");
		if (!("APPLY" in raw)) throw new InsightError("TRANSFORMATIONS missing APPLY");
		return { group: this.parseGroup(raw.GROUP), apply: this.parseApply(raw.APPLY) };
	}

	private parseApply(APPLY: any): ApplyRule[] {
		if (!Array.isArray(APPLY)) {
			throw new InsightError("APPLY must be an array");
		}
		return (APPLY as any[]).map((filter) => this.parseApplyRule(filter));
	}

	private parseApplyRule(rule: any): ApplyRule {
		// rule must be an object with exactly one key: the new apply key
		if (typeof rule !== "object" || rule === null) {
			throw new InsightError("Invalid APPLY rule");
		}
		const keys = Object.keys(rule);
		if (keys.length !== 1) throw new InsightError("Invalid query string");
		const k = keys[0];

		const inner = rule[k];
		if (typeof inner !== "object") {
			throw new InsightError("APPLY rule value must be an object");
		}
		const innerKeys = Object.keys(inner);
		if (innerKeys.length !== 1) throw new InsightError("Invalid APPLY operation");

		const op = innerKeys[0];
		const key = inner[op];

		// return a simple ApplyRule object (cast to ApplyRule to satisfy types)
		return { applyKey: k, applyToken: op, field: key } as ApplyRule;
	}

	private parseGroup(GROUP: any): string[] {
		if (!Array.isArray(GROUP) || GROUP.length < 1) {
			throw new InsightError("GROUP must be a non-empty array");
		}
		return GROUP as string[];
	}

	public parseFilter(raw: any): Filter {
		if (!raw || Object.keys(raw).length === 0) {
			return { type: "EMPTY", op: "EMPTY" } as Filter; // EMPTY filter
		}

		if ("AND" in raw || "OR" in raw) {
			return this.parseLogic(raw);
		}

		if ("NOT" in raw) {
			return this.parseNegation(raw);
		}

		if ("LT" in raw || "GT" in raw || "EQ" in raw) {
			return this.parseMComparison(raw);
		}

		if ("IS" in raw) {
			return this.parseSComparison(raw);
		}

		throw new InsightError("Invalid Query");
	}

	private parseSComparison(raw: any): SComparison {
		const inner = raw.IS;
		if (typeof inner !== "object" || inner === null || Array.isArray(inner)) {
			throw new InsightError("IS must be object");
		}
		const keys = Object.keys(inner);
		if (keys.length !== 1) {
			throw new InsightError("IS should only have 1 key, has " + keys.length);
		}
		const keyIn = Object.keys(inner)[0];
		const valIn = inner[keyIn];
		return { type: "SCOMPARISON", op: "IS", key: keyIn, input: valIn } as SComparison;
	}

	private parseMComparison(raw: any): MComparison {
		const opr = "LT" in raw ? "LT" : "GT" in raw ? "GT" : "EQ";
		const inner = raw[opr];
		if (typeof inner !== "object" || inner === null || Array.isArray(inner)) {
			throw new InsightError(opr + " must be object");
		}
		const keys = Object.keys(inner);
		if (keys.length !== 1) {
			throw new InsightError(opr + " should only have 1 key, has " + keys.length);
		}
		const keyIn = Object.keys(inner)[0];
		const valIn = inner[keyIn];
		return { type: "MCOMPARISON", op: opr, key: keyIn, input: valIn } as MComparison;
	}

	private parseNegation(raw: any): Negation {
		const inner = raw.NOT;
		if (typeof inner !== "object" || inner === null || Array.isArray(inner)) {
			throw new InsightError("NOT must be object");
		}
		const keys = Object.keys(inner);
		if (keys.length !== 1) {
			throw new InsightError("NOT should only have 1 key, has " + keys.length);
		}
		return { type: "NEGATION", op: "NOT", filter: this.parseFilter(inner) } as Negation;
	}

	private parseLogic(raw: any): LogicComparison {
		const opr = "AND" in raw ? "AND" : "OR";
		const inner = raw[opr];
		if (!Array.isArray(inner)) {
			throw new InsightError(opr + " must be a non-empty array");
		}
		const filters = (inner as any[]).map((filter) => this.parseFilter(filter));
		return { type: "LOGIC", op: opr, filterList: filters } as LogicComparison;
	}

	public parseOptions(raw: any): Options {
		if (!("COLUMNS" in raw)) {
			throw new InsightError("COLUMNS missing");
		}
		if (!Array.isArray(raw.COLUMNS)) {
			throw new InsightError("COLUMNS must be an array");
		}
		const columns = raw.COLUMNS as string[];
		if (!raw.ORDER || typeof raw.ORDER === "string") {
			const order = raw.ORDER as string | undefined;
			return { columns, order };
		} else if (typeof raw.ORDER === "object") {
			const order = this.parseSort(raw.ORDER);
			return { columns, order };
		} else {
			throw new InsightError("Invalid ORDER type");
		}
	}
	private parseSort(raw: any): Sort {
		if (!raw.dir) throw new InsightError("ORDER missing 'dir' key");
		if (!raw.keys) throw new InsightError("ORDER missing 'keys' key");
		if (Object.keys(raw).length !== 2) throw new InsightError("Extra keys in ORDER");
		return { dir: raw.dir, keys: raw.keys };
	}
}
