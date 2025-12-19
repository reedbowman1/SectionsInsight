# SectionsInsight

A compact, local analytics service for university section data. Upload course datasets (ZIPs), validate and process them, store them in the backend, and request insights (average grade, pass/fail rate, total enrolment) per-year and per-course using a small TypeScript backend and a Vite/React frontend. It includes a query engine with validation and transformation phases to return structured results tailored to the UI.

**Tech stack**: Node.js + TypeScript backend, Vite + React frontend.

**Quick links**:

- Backend entry (compiled): `dist/src/App.js`
- Frontend app: `frontend/public/insight-frontend`

---

**Quick Start**

1. Install dependencies (project root):

```bash
npm install
```

2. Build and run the backend (project root):

```bash
npx tsc
node dist/src/App.js
```

3. Start the frontend (open a separate terminal):

```bash
cd frontend/public/insight-frontend
npm install
npm run dev
```

Open the frontend (usually at `http://localhost:5173`) and use the UI to upload datasets and request insights. Backend at `http://localhost:4321`.

---

**How to Use the App (UI)**

- Add Dataset: choose a dataset ID (non-empty, do not use underscores `_`), drag a ZIP file into the dropzone, and click Add.
- Datasets List: view uploaded datasets and click Delete to remove one.
- Insights: choose one or more datasets and select filters (department → course) to request insights. Choose insight mode (Average Grade, Pass/Fail Rate, Total Enrolment).

Note: The frontend will show no results if the selected filters do not match any uploaded data.

---

**Project Structure (high-level)**

The repository is organized to separate backend logic, data processing, query engine, and the frontend app:

![Project Structure Layout](docs/UML_Diagram.jpg)

Key source files:

- `src/dataProcessor/sectionsProcessor.ts` — parses sections from uploaded datasets.
- `src/dataUtils/datasetValidator.ts` — validates dataset contents and IDs.
- `src/queryEngine/QueryValidator.ts` — validates incoming query JSON.
- `src/queryEngine/TransformEngine.ts` — applies transformations and `APPLY` rules.

---

**API / Backend usage**

The frontend interacts with the backend. Typical operations are:

- Upload dataset (zip) via the UI — the frontend posts the file to the backend upload endpoint.
- Remove dataset — the frontend calls a delete endpoint.
- Query insights — the frontend sends a JSON query and receives a structured result.

If you want to call the backend directly, run the compiled server and inspect the routes in `src/rest/Server.ts` and controller files under `src/controller/`.

---

**Example data representation**

This is a screenshot of the frontend functionality representing insights of a given dataset of courses.

Adding, listing and deleting datasets:

![Sections frontend pg. 1](docs/screenshot_1.jpg)

Displaying dataset insights on a graph:

![Sections frontend pg. 2](docs/screenshot_2.jpg)

**Sample insight response (example)**

This is a representative output for an Average Grade insight grouped by year:

```json
[
	{
		"year": 2018,
		"averageGrade": 78.5,
		"totalEnrolment": 1200,
		"passRate": 0.91
	},
	{
		"year": 2019,
		"averageGrade": 80.2,
		"totalEnrolment": 1305,
		"passRate": 0.93
	}
]
```

The exact shape depends on the selected insight mode and frontend mapping.

---

**Algorithm & Implementation Details**

1. Dataset ingestion

- Uploaded ZIPs are parsed by `sectionsProcessor.ts` (and `roomsProcessor.ts` when applicable). Files inside the ZIP are read, normalized, and converted into `Section` or `Room` model instances.
- `datasetValidator.ts` enforces ID rules (non-empty, no `_`), checks file contents, and rejects invalid uploads.

2. Storage

- Processed datasets are kept in the backend's store (in-memory or persisted depending on implementation). Each dataset is keyed by its ID.

3. Query processing pipeline (high level)

- Validation: `QueryValidator` enforces that incoming query JSON follows the supported schema (filters, columns, transformations, options).
- Execution: the appropriate query engine (`SectionQueryEngine` or `RoomQueryEngine`) is selected by `QueryEngineFactory`.
- Transformations: `TransformEngine` applies `GROUP` and `APPLY` rules to compute aggregate values.
- Ordering & Slicing: the engine sorts, limits, and slices the result set based on `OPTIONS`.

4. Complexity & performance notes

- Parsing: linear in the size of the dataset files; ZIP extraction and JSON parsing dominate cost.
- Querying: aggregation costs depend on grouping cardinality. For large datasets, consider streaming aggregations or indexing by group keys.

5. Test coverage

- Tests are available under `test/` and `frontend/test/` for core validation, parsing, and query execution logic.

---

**Testing**

- To run backend tests:

```bash
npm test
```
