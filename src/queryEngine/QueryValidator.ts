import { Filter, LogicComparison, Query } from "./QueryTypes";

export function validateQuery(query: Query): boolean {
	if (query.body.where.type === "EMPTY") {
		return true;
	}
	return validateFilter(query.body.where) && validateOptions(query.options);
}

function validateOptions(options: any): boolean {
	return true; // TODO: implement
}

function validateFilter(where: Filter): boolean {
	switch (where.type) {
		case "LOGIC":
			for (const filter of (where as LogicComparison).filterList) {
				switch (filter.type) {
					case "MCOMPARISON":
						if (!validateFilter(filter)) return false;
						break;
					case "SCOMPARISON":
						if (!validateFilter(filter)) return false;
						break;
					default:
						return false;
				}
			}
			break;
		case "NEGATION":
			return validateFilter(where); // TODO: implement
		case "MCOMPARISON":
			return true; // TODO: implement
		case "SCOMPARISON":
			return true; // TODO: implement
		default:
			return true; // TODO: implement
	}
	return true;
}
