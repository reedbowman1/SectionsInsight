export interface Query {
	body: Body;
	options: Options;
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

export interface EmptyFilter {
	type: string;
	op: "EMPTY";
}

export interface LogicComparison {
	type: string;
	op: Logic;
	filterList: Filter[]; // FILTER_LIST
}

export interface MComparison {
	type: string;
	op: MComparator;
	key: string; // M_KEY
	input: number;
}

export interface SComparison {
	type: string;
	op: "IS";
	key: string; // S_KEY
	input: string; // INPUT_STRING
}

export interface Negation {
	type: string;
	op: "NOT";
	filter: Filter;
}

export interface Options {
	columns: string[]; // KEY_LIST
	order?: string; // KEY
}

// export type key = string; // KEY
// export type mKey = string; // M_KEY
// export type sKey = string; // S_KEY
