import ReactDOM from "react-dom/client";
import App from "./App";
import "./styles/app.css";

import { Chart as ChartJS, BarElement, CategoryScale, LinearScale, Tooltip, Legend } from "chart.js";

ChartJS.register(BarElement, CategoryScale, LinearScale, Tooltip, Legend);

ReactDOM.createRoot(document.getElementById("root")!).render(<App />);
