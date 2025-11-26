import { render, screen, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom";
import userEvent from "@testing-library/user-event";
import DatasetUploader from "../src/components/DatasetUploader";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

describe("DatasetUploader", () => {
	const originalFileReader = globalThis.FileReader;

	beforeEach(() => {
		// mock FileReader so readAsDataURL resolves synchronously in tests
		class MockReader {
			result: string | null = null;
			onload: ((ev?: any) => any) | null = null;
			onerror: ((ev?: any) => any) | null = null;
			readAsDataURL(_file: File) {
				this.result = "data:application/zip;base64,VEVTVA==";
				if (this.onload) this.onload({ target: this });
			}
		}

		// @ts-ignore
		global.FileReader = MockReader;
	});

	afterEach(() => {
		// @ts-ignore
		global.FileReader = originalFileReader;
		vi.restoreAllMocks();
	});

	it("uploads a zip and shows success on OK response", async () => {
		const setDatasets = vi.fn();

		// mock fetch to respond with updated datasets
		const mockResp = [{ id: "test", numRows: 1 }];
		vi.spyOn(globalThis, "fetch").mockResolvedValue({
			ok: true,
			json: async () => mockResp,
		} as any);

		render(<DatasetUploader setDatasets={setDatasets} />);

		// type id
		const input = screen.getByPlaceholderText(/Dataset ID/i) as HTMLInputElement;
		await userEvent.type(input, "test");

		// attach file via input
		screen.getByRole("textbox", { hidden: true }) as HTMLInputElement | null;

		// fallback: find input element inside dropzone
		screen.getAllByRole("textbox", { hidden: true });

		// Instead, target the input by selector
		const hiddenInput = document.querySelector("input[type=file]") as HTMLInputElement | null;
		expect(hiddenInput).not.toBeNull();

		const file = new File(["content"], "sample.zip", { type: "application/zip" });
		await userEvent.upload(hiddenInput!, file);

		// click Add
		const addBtn = screen.getByRole("button", { name: /add/i });
		await userEvent.click(addBtn);

		await waitFor(() => expect(setDatasets).toHaveBeenCalledWith(mockResp));

		// success message
		expect(screen.getByText(/Dataset 'test' added\./i)).toBeInTheDocument();
	});
});
