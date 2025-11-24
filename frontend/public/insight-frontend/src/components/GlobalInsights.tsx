import { useMemo, useState } from "react";
import { Card } from "./ui/Card";
import { Bar } from "react-chartjs-2";
import type { Dataset } from "../types";

const BASE_URL = "http://localhost:4321";

type SeriesPoint = { year: string; value: number };

async function fetchMetricForDataset(datasetId: string, queryBody: any): Promise<SeriesPoint[]> {
	const body = {
		...queryBody,
		datasetId,
	};

	const res = await fetch(`${BASE_URL}/query`, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(body),
	});
	if (!res.ok) throw new Error(`Query failed ${res.status}`);
	const data = await res.json();
	return Array.isArray(data) ? data : (data?.result ?? []);
}

export default function GlobalInsights({ datasets }: { datasets: Dataset[] }) {
	const datasetIds = useMemo(() => datasets.map((d) => d.id), [datasets]);
	const [datasetSelection, setDatasetSelection] = useState<string>(datasetIds[0] ?? "");
	const [dept, setDept] = useState("");
	const [code, setCode] = useState("");
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [chartData, setChartData] = useState<{ labels: string[]; values: number[] } | null>(null);

	async function loadMetric(metricType: "avgGrade" | "passRate" | "deptEnrolment") {
		if (!datasetSelection) {
			setError("Please select a dataset first.");
			return;
		}

		setLoading(true);
		setError(null);
		setChartData(null);

		try {
			const result = await fetchMetricForDataset(datasetSelection, {
				query: {
					type: metricType,
					dept: dept || undefined,
					code: code || undefined,
				},
			});
			setChartData({ labels: result.map((m) => m.year), values: result.map((m) => m.value) });
		} catch (e) {
			setError((e as Error).message || "Failed to load metric");
		} finally {
			setLoading(false);
		}
	}

	return (
		<Card>
			<h2 style={{ fontSize: 20, marginBottom: 8 }}>Global Insights</h2>

			<div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 8 }}>
				<label>
					Dataset:
					<select
						value={datasetSelection}
						onChange={(e) => setDatasetSelection(e.target.value)}
						style={{ marginLeft: 8 }}
					>
						{datasetIds.map((id) => (
							<option key={id} value={id}>
								{id}
							</option>
						))}
					</select>
				</label>{" "}
				<label>
					Dept:
					<input
						value={dept}
						onChange={(e) => setDept(e.target.value.toUpperCase())}
						placeholder="e.g. CPSC"
						style={{ marginLeft: 8 }}
					/>
				</label>
				<label>
					Code:
					<input
						value={code}
						onChange={(e) => setCode(e.target.value.toUpperCase())}
						placeholder="e.g. 310"
						style={{ marginLeft: 8, width: 70 }}
					/>
				</label>
			</div>

			<div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
				<button onClick={() => loadMetric("avgGrade")} disabled={loading}>
					Avg grade/time
				</button>
				<button onClick={() => loadMetric("passRate")} disabled={loading}>
					Avg pass/fail rate
				</button>
				<button onClick={() => loadMetric("deptEnrolment")} disabled={loading}>
					Dept total enrolment
				</button>
			</div>

			{loading && <p>Loading…</p>}
			{error && <p style={{ color: "red" }}>{error}</p>}

			{chartData && (
				<Bar
					data={{
						labels: chartData.labels,
						datasets: [
							{
								label: "Metric",
								data: chartData.values,
								backgroundColor: chartData.labels.map((_, i) => ["#0074ff", "#ff9900", "#44cc44"][i % 3]),
							},
						],
					}}
				/>
			)}

			{!loading && !chartData && <p>No metric loaded.</p>}
		</Card>
	);
}
