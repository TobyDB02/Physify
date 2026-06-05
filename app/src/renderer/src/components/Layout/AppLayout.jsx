import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import Sidebar from "./Sidebar";
import PlayerBar from "../Player/PlayerBar";
import TopBar from "./TopBar";
import "../../styles/layout.css";

const SIDEBAR_PAGE_PATHS = [
  "/",
  "/search",
  "/library",
  "/following",
  "/stats",
  "/progression"
];

function isEditableShortcutTarget(target) {
  if (!target) {
    return false;
  }

  const tagName = target.tagName?.toLowerCase();

  return tagName === "input" ||
    tagName === "textarea" ||
    tagName === "select" ||
    target.isContentEditable;
}

function AppLayout({ children }) {
  const location = useLocation();
  const navigate = useNavigate();
  const shouldShowPlayerBar = location.pathname !== "/simplified";

  useEffect(() => {
    function handleKeyDown(event) {
      if (isEditableShortcutTarget(event.target) || event.metaKey || event.ctrlKey || event.altKey) {
        return;
      }

      if (event.key === "Tab") {
        if (location.pathname === "/simplified") {
          return;
        }

        event.preventDefault();

        const currentIndex = SIDEBAR_PAGE_PATHS.indexOf(location.pathname);
        const safeCurrentIndex = currentIndex >= 0 ? currentIndex : 0;
        const direction = event.shiftKey ? -1 : 1;
        const nextIndex = (safeCurrentIndex + direction + SIDEBAR_PAGE_PATHS.length) % SIDEBAR_PAGE_PATHS.length;

        navigate(SIDEBAR_PAGE_PATHS[nextIndex]);
        return;
      }

      if (event.key === "Enter" && event.shiftKey) {
        event.preventDefault();

        const simplifiedLink = document.querySelector(".sidebar-simplified-link");

        if (simplifiedLink) {
          simplifiedLink.click();
          return;
        }

        navigate("/simplified");
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [location.pathname, navigate]);

  return (
    <div className="app-layout">
      <Sidebar className={"sidebar"}/>

      <div className="app-main-area">
        <TopBar className="top-bar"/>
        <section className="app-content">{children}</section>
        {shouldShowPlayerBar && <PlayerBar className="player-bar" />}
      </div>
    </div>
  );
}

export default AppLayout;