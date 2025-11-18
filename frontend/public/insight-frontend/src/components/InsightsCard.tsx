import { Card } from "./ui/Card";
import { Bar } from "react-chartjs-2";
import type { Dataset } from "../types";

type Props = {
	dataset: Dataset;
};

export default function InsightsCard({ dataset }: Props) {
	return (
		<Card>
			<h2 style={{ fontSize: "20px", marginBottom: "10px" }}>Insights for {dataset.id}</h2>

			<Bar
				data={{
					labels: ["A", "B", "C"],
					datasets: [
						{
							label: "Example",
							data: [5, 10, 7],
							backgroundColor: ["#0074ff", "#ff9900", "#44cc44"],
						},
					],
				}}
			/>
		</Card>
	);
}
