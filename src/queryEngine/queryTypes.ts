export interface Query {
	body: Body;
	options: Options;
}

export interface Body {
	where: Filter;
}

export type Filter = LogicComparison | MComparison | SComparison | Negation | EmptyFilter; // EMPTY
export type Logic = "AND" | "OR";
export type MComparator = "LT" | "GT" | "EQ";

export interface EmptyFilter {
	type: "EMPTY";
}

export interface LogicComparison {
	type: "LOGIC";
	op: Logic;
	filterList: Filter[]; // FILTER_LIST
}

export interface MComparison {
	type: "MCOMPARISON";
	op: MComparator;
	key: string; // M_KEY
	input: number;
}

export interface SComparison {
	type: "SCOMPARISON";
	op: "IS";
	key: string; // S_KEY
	input: string; // INPUT_STRING
}

export interface Negation {
	type: "NEGATION";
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
