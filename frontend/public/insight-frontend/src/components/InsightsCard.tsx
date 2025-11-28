import { useEffect, useState } from "react";
import { Card } from "./ui/Card";
import { Bar } from "react-chartjs-2";
import type { Dataset } from "../types";

const BASE_URL = "http://localhost:4321";

type Props = {
	dataset: Dataset;
};

type ChartData = {
	labels: string[];
	values: number[];
};

function extractChartData(results: any[]): ChartData | null {
	if (!Array.isArray(results) || results.length === 0) return null;

	if (results.every((r) => r && typeof r === "object" && "label" in r && "value" in r)) {
		return {
			labels: results.map((r) => String(r.label)),
			values: results.map((r) => Number(r.value)),
		};
	}

	const keys = Object.keys(results[0]);
	if (keys.length >= 2) {
		const labelKey = keys.find((k) => typeof results[0][k] === "string") ?? keys[0];
		const valueKey = keys.find((k) => typeof results[0][k] === "number" || !isNaN(Number(results[0][k]))) ?? keys[1];

		const labels = results.map((r) => String(r[labelKey]));
		const values = results.map((r) => Number(r[valueKey]) || 0);
		return { labels, values };
	}

	return null;
}

export default function InsightsCard({ dataset }: Props) {
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [chart, setChart] = useState<ChartData | null>(null);

	useEffect(() => {
		let cancelled = false;
		setLoading(true);
		setError(null);
		setChart(null);

		const queryBody = {
			datasetId: dataset.id,
			query: {
				type: "summary",
			},
		};

		fetch(`${BASE_URL}/performQuery`, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify(queryBody),
		})
			.then(async (r) => {
				if (!r.ok) {
					throw new Error(`Unexpected status ${r.status}`);
				}
				return r.json();
			})
			.catch(async (firstErr) => {
				try {
					const r2 = await fetch(`${BASE_URL}/query`, {
						method: "POST",
						headers: { "Content-Type": "application/json" },
						body: JSON.stringify(queryBody),
					});
					if (!r2.ok) throw new Error(`Query error ${r2.status}`);
					return r2.json();
				} catch (e) {
					throw firstErr;
				}
			})
			.then((data) => {
				if (cancelled) return;
				const results = Array.isArray(data) ? data : (data?.result ?? data);
				const extracted = Array.isArray(results) ? extractChartData(results) : null;
				if (extracted) setChart(extracted);
				else setError("No chartable insights available for this dataset.");
			})
			.catch((e) => {
				if (cancelled) return;
				setError((e as Error).message || "Failed to load insights");
			})
			.finally(() => {
				if (!cancelled) setLoading(false);
			});

		return () => {
			cancelled = true;
		};
	}, [dataset.id]);

	return (
		<Card>
			<h2 style={{ fontSize: "20px", marginBottom: "10px" }}>
				Insights for {dataset.id}
				{typeof dataset.numRows === "number" && (
					<span style={{ marginLeft: 8, fontSize: 12 }}>({dataset.numRows} rows)</span>
				)}
			</h2>

			{loading && <p>Loading insights…</p>}
			{error && <p style={{ color: "red" }}>{error}</p>}

			{!loading && !error && chart && (
				<Bar
					data={{
						labels: chart.labels,
						datasets: [
							{
								label: "Insight",
								data: chart.values,
								backgroundColor: chart.labels.map((_, i) => ["#0074ff", "#ff9900", "#44cc44"][i % 3]),
							},
						],
					}}
					options={{ responsive: true }}
				/>
			)}

			{!loading && !error && !chart && <p>No insights available.</p>}
		</Card>
	);
}
