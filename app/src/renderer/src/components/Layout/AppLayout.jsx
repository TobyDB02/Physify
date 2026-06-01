import Sidebar from "./Sidebar";
import PlayerBar from "../Player/PlayerBar";
import TopBar from "./TopBar";
import "../../styles/layout.css";

function AppLayout({ children }) {
  return (
    <div className="app-layout">
      <Sidebar />

      <div className="app-main-area">
        <TopBar />
        <section className="app-content">{children}</section>
        <PlayerBar />
      </div>
    </div>
  );
}

export default AppLayout;