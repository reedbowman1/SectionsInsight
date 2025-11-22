import { useMemo, useState } from "react";
import { Card } from "./ui/Card";
import { Bar } from "react-chartjs-2";
import type { Dataset } from "../types";

const BASE_URL = "http://localhost:4321";

type SeriesPoint = { term: string; value: number };

async function fetchMetricForDataset(datasetId: string | null, queryBody: any): Promise<SeriesPoint[]> {
  // If datasetId is null we still send query with datasetId=null and
  // allow server to respond across datasets when supported. Otherwise
  // include datasetId.
  const body = {
    ...queryBody,
    datasetId,
  };

  const res = await fetch(`${BASE_URL}/performQuery`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    // try /query fallback
    const r2 = await fetch(`${BASE_URL}/query`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!r2.ok) throw new Error(`Query failed ${r2.status}`);
    const data2 = await r2.json();
    return Array.isArray(data2) ? data2 : data2?.result ?? [];
  }
  const data = await res.json();
  return Array.isArray(data) ? data : data?.result ?? [];
}

function mergeSeries(seriesList: SeriesPoint[][]): SeriesPoint[] {
  const map = new Map<string, number[]>();
  for (const s of seriesList) {
    for (const p of s) {
      const arr = map.get(p.term) ?? [];
      arr.push(p.value);
      map.set(p.term, arr);
    }
  }
  const terms = Array.from(map.keys()).sort();
  return terms.map((t) => {
    const vals = map.get(t) ?? [];
    const avg = vals.reduce((a, b) => a + b, 0) / (vals.length || 1);
    return { term: t, value: avg };
  });
}

export default function GlobalInsights({ datasets }: { datasets: Dataset[] }) {
  const [datasetSelection, setDatasetSelection] = useState<string>("ALL");
  const [dept, setDept] = useState("");
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [chartData, setChartData] = useState<{ labels: string[]; values: number[] } | null>(null);

  const datasetIds = useMemo(() => datasets.map((d) => d.id), [datasets]);

  async function loadMetric(metricType: "avgGrade" | "passRate" | "deptEnrolment") {
    setLoading(true);
    setError(null);
    setChartData(null);

    try {
      const targetIds = datasetSelection === "ALL" ? datasetIds : [datasetSelection];
      // If server supports cross-dataset queries, we could send datasetId=null
      // with an aggregator. To be robust, fetch per dataset and merge client-side.
      const promises = targetIds.map((id) =>
        fetchMetricForDataset(id, {
          query: {
            type: metricType,
            dept: dept || undefined,
            code: code || undefined,
          },
        })
      );
      const results = await Promise.all(promises);
      const merged = mergeSeries(results as SeriesPoint[][]);
      setChartData({ labels: merged.map((m) => m.term), values: merged.map((m) => m.value) });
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
          <select value={datasetSelection} onChange={(e) => setDatasetSelection(e.target.value)} style={{ marginLeft: 8 }}>
            <option value="ALL">All datasets</option>
            {datasetIds.map((id) => (
              <option key={id} value={id}>
                {id}
              </option>
            ))}
          </select>
        </label>

        <label>
          Dept:
          <input value={dept} onChange={(e) => setDept(e.target.value.toUpperCase())} placeholder="e.g. CPSC" style={{ marginLeft: 8 }} />
        </label>

        <label>
          Code:
          <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="e.g. 310" style={{ marginLeft: 8, width: 70 }} />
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
