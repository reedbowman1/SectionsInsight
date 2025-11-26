import { useEffect, useState } from "react";
import DatasetUploader from "./components/DatasetUploader";
import DatasetList from "./components/DatasetList";
import GlobalInsights from "./components/GlobalInsights";
import ErrorBoundary from "./components/ErrorBoundary";
import type { Dataset } from "./types";

const BASE_URL = "http://localhost:4321";

export default function App() {
	const [datasets, setDatasets] = useState<Dataset[]>([]);

	useEffect(() => {
		fetch(`${BASE_URL}/datasets`)
			.then(async (r) => {
				if (!r.ok) {
					// swallow errors but don't crash
					return [] as Dataset[];
				}
				const body = await r.json();
				// normalize response shape: either an array or { result: [...] }
				const normalized: Dataset[] = Array.isArray(body) ? body : (body?.result ?? []);
				return normalized;
			})
			.then((data) => setDatasets(data as Dataset[]))
			.catch(() => {});
	}, []);

	return (
		<div className="container">
			<h1 style={{ fontSize: "32px", fontWeight: "bold" }}>Sections Insight</h1>

			<DatasetUploader setDatasets={setDatasets} />

			<DatasetList datasets={datasets} setDatasets={setDatasets} />

			<ErrorBoundary>
				<GlobalInsights datasets={datasets} />
			</ErrorBoundary>
		</div>
	);
}
