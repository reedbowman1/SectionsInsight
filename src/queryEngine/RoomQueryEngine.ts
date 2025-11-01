import { MComparison, SComparison } from "./QueryTypes";
import { InsightDatasetKind, InsightError, InsightResult } from "../controller/IInsightFacade";
import { Room } from "../model/Room";
import { BaseQueryEngine } from "./BaseQueryEngine";

export class RoomQueryEngine extends BaseQueryEngine<Room> {
	constructor(dataset: Room[]) {
		super(dataset);
	}

	public getKind(): InsightDatasetKind {
		return InsightDatasetKind.Rooms;
	}

	protected handleSComparison(filter: SComparison): Room[] {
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

	protected handleMComparisonLT(filter: MComparison): Room[] {
		const input = filter.input;
		const rooms: Room[] = [];
		for (const room of this.dataset) {
			if (this.getRoomMField(room, filter.key.split("_").at(1) as string) < input) {
				rooms.push(room);
			}
		}
		return rooms;
	}

	protected handleMComparisonEQ(filter: MComparison): Room[] {
		const input = filter.input;
		const rooms: Room[] = [];
		for (const room of this.dataset) {
			if (this.getRoomMField(room, filter.key.split("_").at(1) as string) === input) {
				rooms.push(room);
			}
		}
		return rooms;
	}

	protected handleMComparisonGT(filter: MComparison): Room[] {
		const input = filter.input;
		const rooms: Room[] = [];
		for (const room of this.dataset) {
			if (this.getRoomMField(room, filter.key.split("_").at(1) as string) > input) {
				rooms.push(room);
			}
		}
		return rooms;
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
}
