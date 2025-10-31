import { InsightDatasetKind } from "../controller/IInsightFacade";
import { Room } from "../model/Room";
import { Section } from "../model/Section";
import { BaseQueryEngine } from "./BaseQueryEngine";
import { RoomQueryEngine } from "./RoomQueryEngine";
import { SectionQueryEngine } from "./SectionQueryEngine";
export class QueryEngineFactory {
	public createEngine(kind: InsightDatasetKind, dataset: Room[] | Section[]): BaseQueryEngine<Room | Section> {
		if (kind === InsightDatasetKind.Sections) {
			return new SectionQueryEngine(dataset as Section[]);
		}
		return new RoomQueryEngine(dataset as Room[]);
	}
}
