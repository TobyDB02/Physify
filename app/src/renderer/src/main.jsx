import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.jsx";
import "./styles/layout.css";
import "./styles/home.css";
import "./styles/elements.css";
import { PlayerProvider } from "./context/PlayerContext.jsx";
import { StatsProvider } from "./context/StatsContext.jsx";
import { ProgressionProvider } from "./context/ProgressionContext.jsx";
import { LibraryProvider } from "./context/LibraryContext.jsx";
import { SearchProvider } from "./context/SearchContext.jsx";
import { QueueProvider } from "./context/QueueContext.jsx";

ReactDOM.createRoot(document.getElementById("root")).render(
    <React.StrictMode>
        <PlayerProvider>
            <StatsProvider>
                <ProgressionProvider>
                    <LibraryProvider>
                        <SearchProvider>
                            <QueueProvider>
                                <App />
                            </QueueProvider>
                        </SearchProvider>
                    </LibraryProvider>
                </ProgressionProvider>
            </StatsProvider>
        </PlayerProvider>

    </React.StrictMode>
);