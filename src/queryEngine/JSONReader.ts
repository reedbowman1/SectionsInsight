import { InsightError } from "../controller/IInsightFacade";
import { Query, Body, Filter, LogicComparison, MComparison, SComparison, Negation, Options } from "./QueryTypes";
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
		const allowedKeys = ["WHERE", "OPTIONS"];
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

		return { body, options };
	}

	public parseFilter(raw: any): Filter {
		if (!raw || Object.keys(raw).length === 0) {
			return { type: "EMPTY", op: "EMPTY" } as Filter; // EMPTY filter
		}

		if ("AND" in raw || "OR" in raw) {
			const opr = "AND" in raw ? "AND" : "OR";
			const inner = raw[opr];
			if (!Array.isArray(inner)) {
				throw new InsightError(opr + " must be a non-empty array");
			}
			const filters = (inner as any[]).map((filter) => this.parseFilter(filter));
			return { type: "LOGIC", op: opr, filterList: filters } as LogicComparison;
		}

		if ("NOT" in raw) {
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

		if ("LT" in raw || "GT" in raw || "EQ" in raw) {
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

		if ("IS" in raw) {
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

		throw new InsightError("Invalid Query");
	}

	public parseOptions(raw: any): Options {
		if (!("COLUMNS" in raw)) {
			throw new InsightError("COLUMNS missing");
		}
		if (!Array.isArray(raw.COLUMNS)) {
			throw new InsightError("COLUMNS must be an array");
		}
		const columns = raw.COLUMNS as string[];
		const order = raw.ORDER as string | undefined;
		return { columns, order };
	}
}
