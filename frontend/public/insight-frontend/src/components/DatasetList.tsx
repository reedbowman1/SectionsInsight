import { Card } from "./ui/Card";
import { Button } from "./ui/Button";
import type { Dataset } from "../types";

const BASE_URL = "http://localhost:5173";

type Props = {
	datasets: Dataset[];
	setDatasets: React.Dispatch<React.SetStateAction<Dataset[]>>;
};

export default function DatasetList({ datasets, setDatasets }: Props) {
	function removeDataset(id: string) {
		fetch(`${BASE_URL}/datasets/${id}`, { method: "DELETE" })
			.then(async (r) => {
				if (!r.ok) throw new Error(await r.text());
				return r.json();
			})
			.then(() => {
				setDatasets((prev: Dataset[]) => prev.filter((ds: Dataset) => ds.id !== id));
			})
			.catch((e) => console.error(e));
	}

	return (
		<Card>
			<h2 style={{ fontSize: "22px", marginBottom: "10px" }}>Current Datasets</h2>

			{datasets.map((d: Dataset) => (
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
			))}
		</Card>
	);
}
