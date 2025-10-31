import { Filter, LogicComparison, MComparison, Negation, SComparison } from "./QueryTypes";
import { InsightDatasetKind, InsightError, InsightResult } from "../controller/IInsightFacade";
import { Room } from "../model/Room";
import { BaseQueryEngine } from "./BaseQueryEngine";

export class RoomQueryEngine extends BaseQueryEngine<Room> {
	constructor(dataset: Room[]) {
		super(dataset);
	}

	protected getKind(): InsightDatasetKind {
		return InsightDatasetKind.Rooms;
	}

	public performQueryFilter(filter: Filter): Room[] {
		switch (filter.type) {
			case "EMPTY":
				const rooms: Room[] = [];
				for (const room of this.dataset) {
					rooms.push(room);
				}
				return rooms;
			case "LOGIC":
				return this.handleLogicComparison(filter as LogicComparison);
			case "MCOMPARISON":
				return this.handleMComparison(filter as MComparison);
			case "SCOMPARISON":
				return this.handleSComparison(filter as SComparison);
			case "NEGATION":
				return this.handleNegation(filter as Negation);
			default:
				throw new InsightError("Invalid filter type");
		}
	}

	public handleSComparison(filter: SComparison): Room[] {
		const input = filter.input;
		const field = filter.key.split("_").at(1) as string;
		const rooms: Room[] = [];
		for (const room of this.dataset) {
			const value = this.getRoomSField(room, field);
			if (this.matchSInput(value, input)) {
				rooms.push(room);
			}
		}
		return rooms;
	}

	public handleMComparison(filter: MComparison): Room[] {
		switch (filter.op) {
			case "LT":
				return this.handleMComparisonLT(filter);
			case "GT":
				return this.handleMComparisonGT(filter);
			case "EQ":
				return this.handleMComparisonEQ(filter);
		}
	}
	private handleMComparisonLT(filter: MComparison): Room[] {
		const input = filter.input;
		const rooms: Room[] = [];
		for (const room of this.dataset) {
			if (this.getRoomMField(room, filter.key.split("_").at(1) as string) < input) {
				rooms.push(room);
			}
		}
		return rooms;
	}

	private handleMComparisonEQ(filter: MComparison): Room[] {
		const input = filter.input;
		const rooms: Room[] = [];
		for (const room of this.dataset) {
			if (this.getRoomMField(room, filter.key.split("_").at(1) as string) === input) {
				rooms.push(room);
			}
		}
		return rooms;
	}

	private handleMComparisonGT(filter: MComparison): Room[] {
		const input = filter.input;
		const rooms: Room[] = [];
		for (const room of this.dataset) {
			if (this.getRoomMField(room, filter.key.split("_").at(1) as string) > input) {
				rooms.push(room);
			}
		}
		return rooms;
	}

	public handleNegation(filter: Negation): Room[] {
		const allItems = this.performQueryFilter({
			type: "EMPTY",
			op: "EMPTY",
		});
		const negatedSections = this.performQueryFilter(filter.filter);
		const negatedSet = new Set<Room>(negatedSections);
		return allItems.filter((item) => !negatedSet.has(item));
	}

	public handleLogicComparison(filter: LogicComparison): Room[] {
		const filterList = filter.filterList;
		let results: Room[] = [];
		if (filter.op === "AND") {
			results = this.handleAnd(filterList);
		} else if (filter.op === "OR") {
			results = this.handleOr(filterList);
		}
		return results;
	}

	public handleAnd(filterList: Filter[]): Room[] {
		const allResults: Room[][] = filterList.map((subFilter) => this.performQueryFilter(subFilter));
		return allResults.reduce((acc, curr) => acc.filter((item) => curr.includes(item)));
	}

	public handleOr(filterList: Filter[]): Room[] {
		const results: Room[] = [];
		const allResults: Room[][] = [];

		for (const subFilter of filterList) {
			const subResults = this.performQueryFilter(subFilter);
			allResults.push(subResults);
		}
		const seen = new Set<Room>();
		allResults.forEach((arr) => {
			arr.forEach((item) => {
				if (!seen.has(item)) {
					seen.add(item);
					results.push(item);
				}
			});
		});
		return results;
	}

	private getRoomMField(room: Room, attribute: string): number {
		switch (attribute) {
			case "lat":
				return room.lat;
			case "lon":
				return room.lon;
			case "seats":
				return room.seats;
			default:
				throw new InsightError("Invalid room attribute");
		}
	}

	private getRoomSField(room: Room, attribute: string): string {
		switch (attribute) {
			case "fullname":
				return room.fullname;
			case "shortname":
				return room.shortname;
			case "number":
				return room.number;
			case "name":
				return room.name;
			case "address":
				return room.address;
			case "type":
				return room.type;
			case "furniture":
				return room.furniture;
			case "href":
				return room.href;
			default:
				throw new InsightError("Invalid room attribute");
		}
	}

	protected generateResults(rooms: Room[], columns: string[]): InsightResult[] {
		const results: InsightResult[] = [];

		for (const room of rooms) {
			const result: InsightResult = {};
			for (const column of columns) {
				const [dataset, field] = column.split("_");
				dataset;
				if (["fullname", "shortname", "number", "name", "address", "type", "furniture", "href"].includes(field)) {
					result[column] = this.getRoomSField(room, field);
				} else if (["avg", "pass", "fail", "audit", "year"].includes(field)) {
					result[column] = this.getRoomMField(room, field);
				}
			}
			results.push(result);
		}

		return results;
	}
}
