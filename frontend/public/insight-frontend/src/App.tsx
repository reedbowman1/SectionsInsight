import { useEffect, useState } from "react";
import DatasetUploader from "./components/DatasetUploader";
import DatasetList from "./components/DatasetList";
import GlobalInsights from "./components/GlobalInsights";
import type { Dataset } from "./types";

const BASE_URL = "http://localhost:4321";

export default function App() {
	const [datasets, setDatasets] = useState<Dataset[]>([]);

	useEffect(() => {
		fetch(`${BASE_URL}/datasets`)
			.then((r) => r.json())
			.then((data) => setDatasets(data as Dataset[]))
			.catch(() => {});
	}, []);

	return (
		<div className="container">
			<h1 style={{ fontSize: "32px", fontWeight: "bold" }}>Sections Insight</h1>

			<DatasetUploader setDatasets={setDatasets} />

			<DatasetList datasets={datasets} setDatasets={setDatasets} />

			<GlobalInsights datasets={datasets} />
		</div>
	);
}
