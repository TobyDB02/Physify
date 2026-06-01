import Sidebar from "./Sidebar";
import PlayerBar from "../Player/PlayerBar";
import TopBar from "./TopBar";
import "../../styles/layout.css";

function AppLayout({ children }) {
  return (
    <div className="app-layout">
      <Sidebar className={"sidebar"}/>

      <div className="app-main-area">
        <TopBar className="top-bar"/>
        <section className="app-content">{children}</section>
        <PlayerBar className="player-bar"/>
      </div>
    </div>
  );
}

export default AppLayout;