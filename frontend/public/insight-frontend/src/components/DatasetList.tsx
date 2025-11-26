import { useState, useMemo } from "react";
import { Card } from "./ui/Card";
import { Button } from "./ui/Button";
import type { Dataset } from "../types";

const BASE_URL = "http://localhost:4321";

type Props = {
	datasets: Dataset[];
	setDatasets: React.Dispatch<React.SetStateAction<Dataset[]>>;
};

export default function DatasetList({ datasets, setDatasets }: Props) {
	const [message, setMessage] = useState<string | null>(null);
	const safeDatasets = useMemo(() => (Array.isArray(datasets) ? datasets : []), [datasets]);
	function removeDataset(id: string) {
		fetch(`${BASE_URL}/datasets/${id}`, { method: "DELETE" })
			.then(async (r) => {
				if (!r.ok) throw new Error(await r.text());
				return r.json();
			})
			.then(() => {
				setDatasets((prev: Dataset[]) => prev.filter((ds: Dataset) => ds.id !== id));
				setMessage(`Dataset '${id}' removed.`);
				window.setTimeout(() => setMessage(null), 3000);
			})
			.catch((e) => {
				console.error(e);
				setMessage(`Failed to remove dataset '${id}': ${(e as Error).message}`);
				window.setTimeout(() => setMessage(null), 4000);
			});
	}

	return (
		<Card>
			<h2 style={{ fontSize: "22px", marginBottom: "10px" }}>Current Datasets</h2>

			{message && <p style={{ color: message.startsWith("Failed") ? "red" : "green" }}>{message}</p>}

			{safeDatasets.length === 0 ? (
				<p style={{ fontStyle: "italic", color: "gray" }}>No datasets added</p>
			) : (
				safeDatasets.map((d: Dataset) => (
					<div
						key={d.id}
						style={{
							display: "flex",
							justifyContent: "space-between",
							marginBottom: "10px",
						}}
					>
						<span>
							{d.id} — {d.numRows} rows
						</span>
						<Button danger onClick={() => removeDataset(d.id)}>
							Delete
						</Button>
					</div>
				))
			)}
		</Card>
	);
}
