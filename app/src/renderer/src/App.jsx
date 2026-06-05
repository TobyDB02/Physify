import { useEffect, useState } from "react";
import { HashRouter, Routes, Route } from "react-router-dom";
import AppLayout from "./components/Layout/AppLayout";

import Home from "./pages/Home.jsx";
import Search from "./pages/Search";
import Library from "./pages/Library";
import Following from "./pages/Following";
import Stats from "./pages/Stats";
import Progression from "./pages/Progression";
import SimplifiedView from "./pages/SimplifiedView";
import Album from "./pages/Album";

function App() {
    const [isSpotifyOnboardingComplete, setIsSpotifyOnboardingComplete] = useState(false);

    useEffect(() => {
        function handleSpotifyOnboardingComplete() {
            setIsSpotifyOnboardingComplete(true);
        }

        window.addEventListener("physify:spotify-onboarding-complete", handleSpotifyOnboardingComplete);

        return () => {
            window.removeEventListener("physify:spotify-onboarding-complete", handleSpotifyOnboardingComplete);
        };
    }, []);

    return (
        <HashRouter>
            {isSpotifyOnboardingComplete ? (
                <AppLayout>
                    <Routes>
                        <Route path="/" element={<Home isSpotifyOnboardingComplete={isSpotifyOnboardingComplete} />} />
                        <Route path="/search" element={<Search />} />
                        <Route path="/library" element={<Library />} />
                        <Route path="/following" element={<Following />} />
                        <Route path="/stats" element={<Stats />} />
                        <Route path="/progression" element={<Progression />} />
                        <Route path="/simplified" element={<SimplifiedView />} />
                        <Route path="/albums/:albumId" element={<Album />} />
                    </Routes>
                </AppLayout>
            ) : (
                <Routes>
                    <Route path="*" element={<Home isSpotifyOnboardingComplete={isSpotifyOnboardingComplete} />} />
                </Routes>
            )}
        </HashRouter>
    );
}

export default App;