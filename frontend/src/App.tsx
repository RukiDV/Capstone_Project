import { Route, Routes } from "react-router";
import { AuthBar } from "./components/AuthBar";
import { LobbyPage } from "./pages/LobbyPage";
import { PlayPage } from "./pages/PlayPage";
import { LeaderboardsPage } from "./pages/LeaderboardsPage";
import { NotFoundPage } from "./pages/NotFoundPage";

// The frame that stays on every page (title, login). Below it, the address decides the page.
function App() {
  return (
    <main>
      <h1>PixelVault</h1>
      <AuthBar />
      <Routes>
        <Route path="/" element={<LobbyPage />} />
        {/* The keys make React build a new page when the mode changes, instead of reusing the running one */}
        <Route path="/play/free" element={<PlayPage key="free" mode="free" />} />
        <Route path="/play/daily" element={<PlayPage key="daily" mode="daily" />} />
        <Route path="/leaderboards" element={<LeaderboardsPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </main>
  );
}

export default App;
