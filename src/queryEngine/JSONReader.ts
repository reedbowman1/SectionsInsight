import { InsightError } from "../controller/IInsightFacade";
import { Query, Body, Filter, LogicComparison, MComparison, SComparison, Negation, Options } from "./QueryTypes";
export class JSONReader {
	public parseQuery(raw: unknown): Query {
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

		// Check for extra keys
		const allowedKeys = ["WHERE", "OPTIONS"];
		const queryKeys = Object.keys(obj);
		const hasExtraKeys = queryKeys.some((key) => !allowedKeys.includes(key));
		if (hasExtraKeys) {
			throw new InsightError("Query contains invalid fields");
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
			const filters = (raw[opr] as any[]).map((filter) => this.parseFilter(filter));
			return { type: "LOGIC", op: opr, filterList: filters } as LogicComparison;
		}

		if ("NOT" in raw) {
			return { type: "NEGATION", op: "NOT", filter: this.parseFilter(raw.NOT) } as Negation;
		}

		if ("LT" in raw || "GT" in raw || "EQ" in raw) {
			const opr = "LT" in raw ? "LT" : "GT" in raw ? "GT" : "EQ";
			const inner = raw[opr];
			const keyIn = Object.keys(inner)[0];
			const valIn = inner[keyIn];
			return { type: "MCOMPARISON", op: opr, key: keyIn, input: valIn } as MComparison;
		}

		if ("IS" in raw) {
			const inner = raw.IS;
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
// Example usage:
// const reader = new JSONReader('./queries.json');
// const queries = reader.readQueries();
// console.log(queries);

// const q = parseQuery({
// 	WHERE: {
// 		AND: [
// 			{
// 				OR: [
// 					{
// 						LT: {
// 							sections_avg: 60,
// 						},
// 					},
// 					{
// 						GT: {
// 							sections_pass: 100,
// 						},
// 					},
// 				],
// 			},
// 			{
// 				EQ: {
// 					sections_year: 2010,
// 				},
// 			},
// 			{
// 				NOT: {
// 					IS: {
// 						sections_instructor: "v*",
// 					},
// 				},
// 			},
// 			{
// 				IS: {
// 					sections_dept: "cps*",
// 				},
// 			},
// 		],
// 	},
// 	OPTIONS: {
// 		COLUMNS: ["sections_dept", "sections_id", "sections_avg", "sections_instructor", "sections_year"],
// 		ORDER: "sections_avg",
// 	},
// });

// console.log(q);
// console.log((q.body.where as LogicComparison).filterList);
// console.log(((q.body.where as LogicComparison).filterList.at(0) as LogicComparison).filterList);
