import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import DatasetUploader from "../src/components/DatasetUploader";
import { describe, expect, it, vi } from "vitest";

describe("DatasetUploader", () => {
	it("shows an error when a non-zip file is uploaded", async () => {
		const mockSetDatasets = vi.fn();
		render(<DatasetUploader setDatasets={mockSetDatasets} />);

		const file = new File(["test"], "data.txt", { type: "text/plain" });

		const dropzone = screen.getByText(/drag & drop/i).parentElement!;
		await userEvent.upload(dropzone.querySelector("input")!, file);

		await userEvent.click(screen.getByRole("button", { name: /add/i }));

		expect(await screen.findByText(/please upload a \.zip file/i)).not.toBeNull();
	});

	it("shows the uploaded ZIP file name", async () => {
		const mockSetDatasets = vi.fn();

		render(<DatasetUploader setDatasets={mockSetDatasets} />);

		const zipFile = new File(["dummy"], "example.zip", { type: "application/zip" });

		const dropInput = screen.getByText(/drag & drop/i).parentElement!.querySelector("input")!;

		await userEvent.upload(dropInput, zipFile);

		const uploaded = await screen.findByText("Uploaded: example.zip");
		expect(uploaded).not.toBeNull();
	});
});
