import { useMemo, useState, useEffect } from "react";
import { Card } from "./ui/Card";
import { Line } from "react-chartjs-2";
import {
	Chart as ChartJS,
	CategoryScale,
	LinearScale,
	PointElement,
	LineElement,
	Title,
	Tooltip,
	Legend,
} from "chart.js";

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend);

import type { Dataset } from "../types";

const BASE_URL = "http://localhost:4321";

async function fetchMetricForDataset(datasetId: string, queryBody: any): Promise<any[]> {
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
	if (Array.isArray(data)) return data;
	if (Array.isArray(data?.result)) return data.result;
	return [];
}

export default function GlobalInsights({ datasets }: { datasets: Dataset[] }) {
	const safeDatasets = useMemo(() => (Array.isArray(datasets) ? datasets : []), [datasets]);
	const datasetIds = useMemo(() => safeDatasets.map((d) => d.id), [safeDatasets]);

	const [datasetSelection, setDatasetSelection] = useState<string>("");
	const [dept, setDept] = useState("");
	const [code, setCode] = useState("");
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [chartData, setChartData] = useState<{ labels: string[]; values: number[] } | null>(null);

	const [metricTypeSelected, setMetricTypeSelected] = useState<"avgGrade" | "passRate" | "deptEnrolment" | "">("");

	const [noData, setNoData] = useState(false);

	useEffect(() => {
		if (!datasetSelection && datasetIds.length > 0) {
			setDatasetSelection(datasetIds[0]);
		}
	}, [datasetIds, datasetSelection]);

	async function loadMetric(metricType: "avgGrade" | "passRate" | "deptEnrolment") {
		if (!datasetSelection) {
			setError("Please select a dataset first.");
			return;
		}

		setLoading(true);
		setError(null);
		setChartData(null);
		setNoData(false);

		try {
			setMetricTypeSelected(metricType);
			const result = await fetchMetricForDataset(datasetSelection, {
				query: {
					type: metricType,
					dept: dept.toLowerCase() || undefined,
					code: code || undefined,
				},
			});

			const labels: string[] = [];
			const values: number[] = [];

			for (const item of result) {
				if (Array.isArray(item) && item.length >= 2) {
					labels.push(String(item[0]));
					values.push(Number(item[1]));
					continue;
				}

				if (item && typeof item === "object") {
					const labelKeys = ["year", "dept", "code", "name", "subject", "category", "term", "title"];
					const valueKeys = ["average", "value", "passRate", "enrolment", "enrollment", "total", "count"];

					let label: any = undefined;
					let value: any = undefined;
					let labelKeyUsed: string | undefined = undefined;

					for (const k of labelKeys) {
						if (k in item) {
							label = item[k];
							labelKeyUsed = k;
							break;
						}
					}

					for (const k of valueKeys) {
						if (k in item) {
							value = item[k];
							break;
						}
					}

					if (label === undefined) {
						for (const [k, v] of Object.entries(item)) {
							if (typeof v === "string" || typeof v === "number") {
								label = v;
								labelKeyUsed = k;
								break;
							}
						}
					}

					if (value === undefined) {
						for (const [k, v] of Object.entries(item)) {
							if (k === labelKeyUsed) continue;
							if (typeof v === "number") {
								value = v;
								break;
							}
						}

						if (value === undefined) {
							for (const [, v] of Object.entries(item)) {
								if (typeof v === "number") {
									value = v;
									break;
								}
							}
						}
					}

					labels.push(String(label ?? ""));
					values.push(Number(value ?? NaN));
					continue;
				}

				labels.push(String(item));
				values.push(Number(item as any));
			}

			const hasValidValues = values.length > 0 && values.some((v) => !Number.isNaN(v));
			if (labels.length === 0 || !hasValidValues) {
				setNoData(true);
				setChartData(null);
			} else {
				setNoData(false);
				setChartData({ labels, values });
			}
		} catch (e) {
			setError((e as Error).message || "Failed to load metric");
		} finally {
			setLoading(false);
		}
	}

	const metricLabelMap: Record<string, string> = {
		avgGrade: "Average Grade",
		passRate: "Pass/Fail Rate",
		deptEnrolment: "Total Enrollment",
	};

	const metricLabel = metricTypeSelected ? (metricLabelMap[metricTypeSelected] ?? "Metric") : "Metric";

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
					Total enrolment
				</button>
			</div>

			{loading && <p>Loading…</p>}
			{error && <p style={{ color: "red" }}>{error}</p>}

			{chartData && (
				<Line
					data={{
						labels: chartData.labels,
						datasets: [
							{
								label: metricLabel,
								data: chartData.values,
								borderColor: chartData.labels.map((_, i) => ["#0074ff", "#ff9900", "#44cc44"][i % 3]),
								backgroundColor: chartData.labels
									.map((_, i) => ["#0074ff", "#ff9900", "#44cc44"][i % 3])
									.map((c) => c + "33"),
								fill: false,
								tension: 0.25,
								pointRadius: 3,
							},
						],
					}}
					options={{
						responsive: true,
						plugins: {
							title: { display: true, text: "Insight Metrics" },
							legend: { display: true, position: "top" },
						},
						scales: {
							x: { title: { display: true, text: "Year" } },
							y: { beginAtZero: false, title: { display: true, text: metricLabel } },
						},
					}}
				/>
			)}

			{!loading && noData && <p>No data to display for the selected query.</p>}
			{!loading && !chartData && !noData && <p>No metric loaded.</p>}
		</Card>
	);
}
