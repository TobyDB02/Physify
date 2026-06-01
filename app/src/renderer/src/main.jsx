import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.jsx";
import "./styles/layout.css";
import "./styles/home.css";
import "./styles/elements.css";
import { PlayerProvider } from "./context/PlayerContext.jsx";
import { StatsProvider } from "./context/StatsContext.jsx";

ReactDOM.createRoot(document.getElementById("root")).render(
    <React.StrictMode>
        <PlayerProvider>
            <StatsProvider>
                <App />
            </StatsProvider>
        </PlayerProvider>

    </React.StrictMode>
);