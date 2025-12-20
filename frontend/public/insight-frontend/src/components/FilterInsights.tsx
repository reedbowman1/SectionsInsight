import { useEffect, useState } from "react";
import { Card } from "./ui/Card";
import type { Dataset } from "../types";

const BASE_URL = "http://localhost:4321";

type FieldType = "string" | "number";

type FilterRow = {
	id: string;
	field: string;
	fieldType: FieldType;
	op: string;
	value: string;
};

const STRING_FIELDS = ["dept", "id", "instructor", "title", "uuid"];
const NUMBER_FIELDS = ["avg", "pass", "fail", "audit", "year"];

function mkId() {
	return Math.random().toString(36).slice(2, 9);
}

export default function FilterInsights({ datasets }: { datasets: Dataset[] }) {
	const [datasetId, setDatasetId] = useState<string>("");
	const [filters, setFilters] = useState<FilterRow[]>([]);
	const [results, setResults] = useState<any[]>([]);
	const [page, setPage] = useState<number>(1);
	const PAGE_SIZE = 50;
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		if (datasets && datasets.length > 0 && !datasetId) setDatasetId(datasets[0].id);
	}, [datasets, datasetId]);

	function addFilter() {
		setFilters((s) => [...s, { id: mkId(), field: STRING_FIELDS[0], fieldType: "string", op: "IS", value: "" }]);
	}

	function updateFilter(id: string, patch: Partial<FilterRow>) {
		setFilters((s) => s.map((r) => (r.id === id ? { ...r, ...patch } : r)));
	}

	function removeFilter(id: string) {
		setFilters((s) => s.filter((r) => r.id !== id));
	}

	function buildWhere(dataset: string) {
		if (filters.length === 0) return {};
		const clauses = filters.map((f) => {
			const key = `${dataset}_${f.field}`;
			if (f.fieldType === "number") {
				const num = Number(f.value);
				if (Number.isNaN(num)) throw new Error("Numeric filter value is not a number");
				const m =
					f.op === "EQ" ? { EQ: { [key]: num } } : f.op === "GT" ? { GT: { [key]: num } } : { LT: { [key]: num } };
				return m;
			}
			// string -> treat as "contains" by wrapping with leading/trailing asterisks
			let s = String(f.value ?? "");
			if (!s.startsWith("*")) s = `*${s}`;
			if (!s.endsWith("*")) s = `${s}*`;
			return { IS: { [key]: s } };
		});

		if (clauses.length === 1) return clauses[0];
		return { AND: clauses };
	}

	async function runQuery() {
		if (!datasetId) {
			setError("Select a dataset first");
			return;
		}
		setError(null);
		setLoading(true);
		setResults([]);
		setPage(1);

		let query: any;
		try {
			const where = buildWhere(datasetId);
			const columns = [
				`${datasetId}_dept`,
				`${datasetId}_id`,
				`${datasetId}_instructor`,
				`${datasetId}_title`,
				`${datasetId}_uuid`,
				`${datasetId}_avg`,
				`${datasetId}_pass`,
				`${datasetId}_fail`,
				`${datasetId}_audit`,
				`${datasetId}_year`,
			];

			query = {
				WHERE: where,
				OPTIONS: {
					COLUMNS: columns,
					ORDER: {
						dir: "UP",
						keys: [`${datasetId}_id`, `${datasetId}_year`],
					},
				},
			};
		} catch (e: any) {
			setLoading(false);
			setError(e.message || "Failed to build query");
			return;
		}

		try {
			const resp1 = await fetch(`${BASE_URL}/datasets/${datasetId}`, {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ metadata: { query } }),
			});
			if (resp1.ok) {
				const body = await resp1.json();
				const data = Array.isArray(body) ? body : (body?.result ?? body);
				const arr = Array.isArray(data) ? data : [];
				setResults(arr);
				setPage(1);
				setLoading(false);
				return;
			}
		} catch (e: any) {
			setError(e.message || "Query failed");
		} finally {
			setLoading(false);
		}
	}

	return (
		<Card>
			<h2 style={{ fontSize: 20, marginBottom: 8 }}>Filter-based Insights</h2>

			<div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 12 }}>
				<label>
					Dataset:
					<select style={{ marginLeft: 8 }} value={datasetId} onChange={(e) => setDatasetId(e.target.value)}>
						{datasets.map((d) => (
							<option key={d.id} value={d.id}>
								{d.id}
							</option>
						))}
					</select>
				</label>
				<button onClick={addFilter}>Add filter</button>
				<button onClick={runQuery} disabled={loading} style={{ marginLeft: "auto" }}>
					Run
				</button>
			</div>

			{filters.map((f) => (
				<div key={f.id} style={{ display: "flex", gap: 8, marginBottom: 8, alignItems: "center" }}>
					<select
						value={f.field}
						onChange={(e) => {
							const val = e.target.value;
							const type: FieldType = STRING_FIELDS.includes(val) ? "string" : "number";
							updateFilter(f.id, { field: val, fieldType: type, op: type === "string" ? "IS" : "EQ" });
						}}
					>
						<optgroup label="String fields">
							{STRING_FIELDS.map((s) => (
								<option key={s} value={s}>
									{s}
								</option>
							))}
						</optgroup>
						<optgroup label="Number fields">
							{NUMBER_FIELDS.map((s) => (
								<option key={s} value={s}>
									{s}
								</option>
							))}
						</optgroup>
					</select>

					<select value={f.op} onChange={(e) => updateFilter(f.id, { op: e.target.value })}>
						{f.fieldType === "string" ? (
							<>
								<option value="IS">IS</option>
							</>
						) : (
							<>
								<option value="EQ">=</option>
								<option value="LT">&lt;</option>
								<option value="GT">&gt;</option>
							</>
						)}
					</select>

					<input
						value={f.value}
						onChange={(e) => updateFilter(f.id, { value: e.target.value })}
						placeholder={f.fieldType === "string" ? "string value" : "number value"}
						style={{ width: 240 }}
					/>

					<button onClick={() => removeFilter(f.id)}>Remove</button>
				</div>
			))}

			{loading && <p>Loading…</p>}
			{error && <p style={{ color: "red" }}>{error}</p>}

			{results.length > 0 && (
				<div style={{ overflowX: "auto", marginTop: 12 }}>
					<table style={{ borderCollapse: "collapse", width: "100%" }}>
						<thead>
							<tr>
								<th>dept</th>
								<th>id</th>
								<th>instructor</th>
								<th>title</th>
								<th>uuid</th>
								<th>avg</th>
								<th>pass</th>
								<th>fail</th>
								<th>audit</th>
								<th>year</th>
							</tr>
						</thead>
						<tbody>
							{(() => {
								const total = results.length;
								const start = (page - 1) * PAGE_SIZE;
								const end = Math.min(start + PAGE_SIZE, total);
								const slice = results.slice(start, end);
								return slice.map((row, i) => (
									<tr key={start + i}>
										<td>{row?.[`${datasetId}_dept`] ?? row?.dept ?? ""}</td>
										<td>{row?.[`${datasetId}_id`] ?? row?.id ?? ""}</td>
										<td>{row?.[`${datasetId}_instructor`] ?? row?.instructor ?? ""}</td>
										<td>{row?.[`${datasetId}_title`] ?? row?.title ?? ""}</td>
										<td>{row?.[`${datasetId}_uuid`] ?? row?.uuid ?? ""}</td>
										<td>{row?.[`${datasetId}_avg`] ?? row?.avg ?? ""}</td>
										<td>{row?.[`${datasetId}_pass`] ?? row?.pass ?? ""}</td>
										<td>{row?.[`${datasetId}_fail`] ?? row?.fail ?? ""}</td>
										<td>{row?.[`${datasetId}_audit`] ?? row?.audit ?? ""}</td>
										<td>{row?.[`${datasetId}_year`] ?? row?.year ?? ""}</td>
									</tr>
								));
							})()}
						</tbody>
					</table>
					{results.length > PAGE_SIZE && (
						<div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 8 }}>
							<div>
								Showing {(page - 1) * PAGE_SIZE + 1} - {Math.min(page * PAGE_SIZE, results.length)} of {results.length}
							</div>
							<div style={{ display: "flex", gap: 8, alignItems: "center" }}>
								<button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1}>
									Prev
								</button>
								<span>
									Page {page} / {Math.ceil(results.length / PAGE_SIZE)}
								</span>
								<button
									onClick={() => setPage((p) => Math.min(Math.ceil(results.length / PAGE_SIZE), p + 1))}
									disabled={page >= Math.ceil(results.length / PAGE_SIZE)}
								>
									Next
								</button>
							</div>
						</div>
					)}
				</div>
			)}

			{results.length === 0 && !loading && <p style={{ marginTop: 12 }}>No results.</p>}
		</Card>
	);
}
