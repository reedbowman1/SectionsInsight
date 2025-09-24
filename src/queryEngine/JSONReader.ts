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
	EmptyFilter,
} from "./QueryTypes";

export function parseQuery(raw: unknown): Query {
	if (typeof raw !== "object" || raw === null) {
		throw new InsightError("Query must be an object");
	}
	const obj = raw as any;

	if (!("WHERE" in obj)) {
		throw new InsightError("Query missing WHERE");
	}
	if (!("OPTIONS" in obj)) {
		throw new InsightError("Query missing OPTIONS");
	}

	const body: Body = { where: parseFilter(obj.WHERE) };
	const options: Options = parseOptions(obj.OPTIONS);

	return { body, options };
}

function parseFilter(raw: any): Filter {
	// empty WHERE means match all
	if (!raw || Object.keys(raw).length === 0) {
		return {} as EmptyFilter;
	}

	if ("AND" in raw || "OR" in raw) {
		const opr = "AND" in raw ? "AND" : "OR";
		const filters = (raw[opr] as any[]).map(parseFilter);
		return { op: opr, filterList: filters } as LogicComparison;
	}

	if ("NOT" in raw) {
		return { filter: parseFilter(raw.NOT) } as Negation;
	}

	if ("LT" in raw || "GT" in raw || "EQ" in raw) {
		const opr = "LT" in raw ? "LT" : "GT" in raw ? "GT" : "EQ";
		const inner = raw[opr];
		const keyIn = Object.keys(inner)[0];
		const valIn = inner[keyIn];
		return { op: opr, key: keyIn, input: valIn } as MComparison;
	}

	if ("IS" in raw) {
		const inner = raw.IS;
		const keyIn = Object.keys(inner)[0];
		const valIn = inner[keyIn];
		return { op: "IS", key: keyIn, input: valIn } as SComparison;
	}

	throw new InsightError("Invalid Query");
}

function parseOptions(raw: any): Options {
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

// Example usage:
// const reader = new JSONReader('./queries.json');
// const queries = reader.readQueries();
// console.log(queries);
