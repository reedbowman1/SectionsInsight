export interface Query {
	body: Body;
	options: Options;
	transformations?: Transformations;
}

export interface Body {
	where: Filter;
}

export interface BaseFilter {
	type: string;
	op: FilterOperator;
}

export type FilterOperator = Logic | MComparator | "IS" | "NOT" | "EMPTY";

export type Filter = BaseFilter; // EMPTY
export type Logic = "AND" | "OR";
export type MComparator = "LT" | "GT" | "EQ";

export interface LogicComparison extends BaseFilter {
	type: string;
	op: Logic;
	filterList: Filter[]; // FILTER_LIST
}

export interface MComparison extends BaseFilter {
	type: string;
	op: MComparator;
	key: string; // M_KEY
	input: number;
}

export interface SComparison extends BaseFilter {
	type: string;
	op: "IS";
	key: string; // S_KEY
	input: string; // INPUT_STRING
}

export interface Negation extends BaseFilter {
	type: string;
	op: "NOT";
	filter: Filter;
}

export interface Options {
	columns: string[]; // ANYKEY_LIST
	order?: /*Sort |*/ string; // ANYKEY
}

// export interface Sort {
// 	dir: "UP" | "DOWN";
// 	keys: string[]; // ANYKEY_LIST
// }

export interface Transformations {
	group: string[]; // ANYKEY_LIST
	apply: ApplyRule[]; // APPLY_RULES
}

export interface ApplyRule {
	applyKey: string; // APPLY_KEY
	applyToken: ApplyToken;
	field: string; // M_KEY
}

export type ApplyToken = "MAX" | "MIN" | "AVG" | "SUM" | "COUNT";
