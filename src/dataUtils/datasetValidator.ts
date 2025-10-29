import { InsightError } from "../controller/IInsightFacade";
import { InsightDatasetKind } from "../controller/IInsightFacade";

export class DatasetValidator {
	public static validateId(id: string): void {
		// check if id is null
		if (id === null) {
			throw new InsightError("ID Cannot be null or undefined");
		}

		// Check for empty string
		if (id.trim().length === 0) {
			throw new InsightError("ID Cannot be empty");
		}

		// Check for underscores
		if (id.includes("_")) {
			throw new InsightError("ID Cannot contain underscores");
		}
	}

	public static validateContent(content: string): void {
		if (content === null) {
			throw new InsightError("Content cannot be null");
		}

		if (content.trim().length === 0) {
			throw new InsightError("Content cannot be empty");
		}
	}

	public static validateKind(kind: InsightDatasetKind): void {
		if (!(kind === InsightDatasetKind.Sections || kind === InsightDatasetKind.Rooms)) {
			throw new InsightError("Kind must be either Sections or Rooms");
		}
	}
}
