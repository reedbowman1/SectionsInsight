import { useState } from "react";
import { useDropzone } from "react-dropzone";
import { Card } from "./ui/Card";
import { Button } from "./ui/Button";
import { Input } from "./ui/Input";
import type { Dataset } from "../types";

const BASE_URL = "http://localhost:4321";

type Props = {
	setDatasets: React.Dispatch<React.SetStateAction<Dataset[]>>;
};

export default function DatasetUploader({ setDatasets }: Props) {
	const [id, setId] = useState("");
	const [file, setFile] = useState<File | null>(null);
	const [error, setError] = useState("");
	const [success, setSuccess] = useState("");

	const { getRootProps, getInputProps, isDragActive } = useDropzone({
		onDrop: (acceptedFiles: File[]) => {
			if (acceptedFiles.length) setFile(acceptedFiles[0]);
		},
	});

	async function handleAdd() {
		setError("");
		setSuccess("");

		if (!file || !file.name.endsWith(".zip")) {
			setError("Please upload a .zip file.");
			return;
		}

		if (!id || id.includes("_") || /^\s*$/.test(id)) {
			setError("Invalid ID: cannot contain underscores or be empty.");
			return;
		}
		const dataUrl = await new Promise<string>((resolve, reject) => {
			const reader = new FileReader();
			reader.onload = () => resolve(String(reader.result));
			reader.onerror = () => reject(reader.error);
			reader.readAsDataURL(file);
		});

		const base64 = dataUrl.split(",")[1];
		try {
			const res = await fetch(`${BASE_URL}/datasets/${id}`, {
				method: "PUT",
				headers: { "Content-Type": "text/plain" },
				body: base64,
			});

			if (!res.ok) {
				const body = await res.text();
				throw new Error(body || `Upload failed with status ${res.status}`);
			}

			const listRes = await fetch(`${BASE_URL}/datasets`);
			if (!listRes.ok) {
				const body = await listRes.text();
				throw new Error(`Uploaded but failed to refresh dataset list: ${body || listRes.status}`);
			}
			const listBody = await listRes.json();
			const normalized = Array.isArray(listBody) ? listBody : (listBody?.result ?? []);
			setDatasets(normalized as Dataset[]);
			setSuccess(`Dataset '${id}' added.`);
			setFile(null);
			setId("");
		} catch (e) {
			setError((e as Error).message);
		}
	}

	return (
		<Card>
			<h2 style={{ fontSize: "22px", marginBottom: "10px" }}>Add Dataset</h2>

			<Input
				placeholder="Dataset ID"
				value={id}
				onChange={(e: React.ChangeEvent<HTMLInputElement>) => setId(e.target.value)}
			/>

			<div {...getRootProps()} className={`dropzone ${isDragActive ? "active" : ""}`}>
				<input {...getInputProps()} />
				{file ? <p>Uploaded: {file.name}</p> : <p>Drag & drop a ZIP file here</p>}
			</div>

			<Button onClick={handleAdd}>Add</Button>

			{error && <p style={{ color: "red" }}>{error}</p>}
			{success && <p style={{ color: "green" }}>{success}</p>}
		</Card>
	);
}
