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
    return (
        <HashRouter>
            <AppLayout>
                <Routes>
                    <Route path="/" element={<Home />} />
                    <Route path="/search" element={<Search />} />
                    <Route path="/library" element={<Library />} />
                    <Route path="/following" element={<Following />} />
                    <Route path="/stats" element={<Stats />} />
                    <Route path="/progression" element={<Progression />} />
                    <Route path="/simplified" element={<SimplifiedView />} />
                    <Route path="/albums/:albumId" element={<Album />} />
                </Routes>
            </AppLayout>
        </HashRouter>
    );
}

export default App;