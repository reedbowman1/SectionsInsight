import userEvent from "@testing-library/user-event";
import DatasetList from "../src/components/DatasetList";
import type { Dataset } from "../src/types";
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

describe("DatasetList", () => {
	it("renders datasets and calls setDatasets after delete", async () => {
		const datasets: Dataset[] = [{ id: "d1", numRows: 10 }];
		const setDatasets = vi.fn();

		vi.spyOn(globalThis, "fetch").mockResolvedValue({ ok: true, json: async () => ({}) } as any);

		render(<DatasetList datasets={datasets} setDatasets={setDatasets} />);

		const del = await screen.findByRole("button", { name: /delete/i });
		await userEvent.click(del);

		// setDatasets should be called to remove the dataset from list
		expect(setDatasets).toHaveBeenCalled();
	});
});
