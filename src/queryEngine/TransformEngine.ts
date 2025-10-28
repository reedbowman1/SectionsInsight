import Decimal from "decimal.js";
import { InsightError, InsightResult } from "../controller/IInsightFacade";
import { Section } from "../model/Section";
import { ApplyRule, Transformations } from "./QueryTypes";
import { QueryEngine } from "./QueryEngine";

export class TransformEngine {
	public performTransformations(sections: Section[], trans: Transformations): InsightResult[] {
		const groups = this.performGroup(sections, trans.group);
		return this.performApply(trans.apply, groups, trans.group);
	}

	private performApply(apply: ApplyRule[], groups: InsightResult[][], groupKeys: string[]): InsightResult[] {
		const out: InsightResult[] = [];

		for (const group of groups) {
			const first = group[0];
			const row: any = {};

			for (const g of groupKeys) {
				row[g] = first[g];
			}

			if (apply.length === 0) {
				out.push(row as InsightResult);
				continue;
			}

			for (const rule of apply) {
				const token = rule.applyToken;

				if (token === "COUNT") {
					const values = group.map((s) => s[rule.field]);
					const unique = new Set<string>(values.map((v) => String(v)));
					row[rule.applyKey] = unique.size;
					continue;
				}

				const values = group.map((s) => {
					return s[rule.field] as number;
				});

				switch (token) {
					case "MAX": {
						row[rule.applyKey] = Math.max(...values);
						break;
					}
					case "MIN": {
						row[rule.applyKey] = Math.min(...values);
						break;
					}
					case "SUM": {
						const sum = values.reduce((acc, v) => acc + v, 0);
						// round to 2 decimals
						row[rule.applyKey] = Number(sum.toFixed(2));
						break;
					}
					case "AVG": {
						const sum = values.reduce((acc, v) => Decimal.add(acc, new Decimal(v)), new Decimal(0));
						const avg = values.length === 0 ? 0 : sum.toNumber() / values.length;
						// round to 2 decimals
						row[rule.applyKey] = Number(avg.toFixed(2));
						break;
					}
				}
			}
			out.push(row as InsightResult);
		}
		return out;
	}
	private performGroup(sections: Section[], group: string[]): InsightResult[][] {
		const map = new Map<string, InsightResult[]>();
		const prefix = group[0].split("_")[0];

		for (const section of sections) {
			const parts: string[] = group.map((g) => {
				const p = g.split("_");
				if (p.length !== 2) throw new InsightError("Invalid GROUP key: " + g);
				const field = p[1];
				// prefer string field, fallback to numeric field converted to string
				try {
					return String(QueryEngine.getSectionMField(section, field));
				} catch {
					return QueryEngine.getSectionSField(section, field);
				}
			});

			const compound = parts.join("||");
			if (!map.has(compound)) {
				map.set(compound, []);
			}

			const result: InsightResult = {};
			result[`${prefix}_dept`] = section.dept;
			result[`${prefix}_id`] = section.id;
			result[`${prefix}_avg`] = section.avg;
			result[`${prefix}_instructor`] = section.instructor;
			result[`${prefix}_title`] = section.title;
			result[`${prefix}_pass`] = section.pass;
			result[`${prefix}_fail`] = section.fail;
			result[`${prefix}_audit`] = section.audit;
			result[`${prefix}_uuid`] = section.uuid;
			result[`${prefix}_year`] = section.year;

			map.get(compound)!.push(result as InsightResult);
		}

		return Array.from(map.values());
	}
}
