interface Query {
	body: Body;
	options: Options;
}

interface Body {
	where: Filter;
}

type Filter = LogicComparison | MComparison | SComparison | Negation | EmptyFilter; // EMPTY
type Logic = "AND" | "OR";
type MComparator = "LT" | "GT" | "EQ";

interface EmptyFilter {
	type: "EMPTY";
}

interface LogicComparison {
	type: "LOGIC";
	op: Logic;
	filterList: Filter[]; // FILTER_LIST
}

interface MComparison {
	type: "MCOMPARISON";
	op: MComparator;
	key: mKey; // M_KEY
	input: number;
}

interface SComparison {
	type: "SCOMPARISON";
	op: "IS";
	key: sKey; // S_KEY
	input: string; // INPUT_STRING
}

interface Negation {
	type: "NEGATION";
	op: "NOT";
	filter: Filter;
}

interface Options {
	columns: key[]; // KEY_LIST
	order?: key; // KEY
}

type key = string; // KEY
type mKey = string; // M_KEY
type sKey = string; // S_KEY
