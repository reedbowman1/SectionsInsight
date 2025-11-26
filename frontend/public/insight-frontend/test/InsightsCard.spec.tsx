import { render, screen, waitFor } from "@testing-library/react";
import InsightsCard from "../src/components/InsightsCard";
import type { Dataset } from "../src/types";
import { describe, expect, it, vi } from "vitest";

describe("InsightsCard", () => {
	it("fetches insights and shows chart or message", async () => {
		const dataset: Dataset = { id: "d1", numRows: 5 };

		const mockResult = [
			{ label: "T1", value: 4 },
			{ label: "T2", value: 8 },
		];
		vi.spyOn(globalThis, "fetch").mockResolvedValue({ ok: true, json: async () => mockResult } as any);

		render(<InsightsCard dataset={dataset} />);

		expect(screen.getByText(/Loading insights/i)).toBeInTheDocument();

		await waitFor(() => expect(globalThis.fetch).toHaveBeenCalled());

		await waitFor(() => expect(screen.queryByText(/Loading insights/i)).not.toBeInTheDocument());
	});
});
