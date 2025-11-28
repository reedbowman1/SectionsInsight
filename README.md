# Project Setup

- **Backend server** (Node.js)
- **Frontend app** (Vite/React)

Follow the steps below to run each.

## Backend

### 1. Install dependencies

From the project root:

```bash
npm install
```

### 2. Build the server and start

From the project root:

```bash
npx tsc
node dist/src/App.js
```

The backend should now be running (**usually on port 4321**).

## Frontend

### 1. Navigate to frontend directory

```bash
cd frontend/public/insight-frontend
```

### 2. Install dependencies and start

From the project root:

```bash
npm install
npm run dev
```

This starts the frontend (usually at http://localhost:5173/).

---

# Using the App

Once the frontend is running, open it in your browser. You will find three main sections:

## 1. Uploading a Dataset (ZIP File)

1. Go to the Add Dataset section.

2. Enter a Dataset ID

3. IDs must not be empty, IDs cannot contain underscores \_

4. Drag and drop a .zip file into the dropzone.

5. Click **Add**.

If successful, the dataset will appear in the dataset list.

## 2. Removing a Dataset

1. Go to the Datasets list section.

2. Each dataset will have a Delete button.

3. Click it to remove a dataset from the backend.

4. The list will refresh automatically.

## 3. Getting Insights

After uploading one or more datasets, go to the Insights section.

There are three **insight modes** you can choose from:

1. Average Grade
2. Pass/Fail Rate
3. Total Enrolment

Each of these insights will be given to you for each year the data exists.

### Filtering

- You can select which dataset you want to query
- You can choose a department, If no department exists, there will be no data shown
- **If you choose a department**, you can choose a course code, If no course code exists, there will be no data shown
