import { Route, Routes } from "react-router";
import { AuthBar } from "./components/AuthBar";
import { CrtEffect } from "./components/CrtEffect";
import { InsertCoinGate } from "./components/InsertCoinGate";
import { Logo } from "./components/Logo";
import { SoundToggle } from "./components/SoundToggle";
import { DailyPage } from "./pages/DailyPage";
import { LobbyPage } from "./pages/LobbyPage";
import { PlayPage } from "./pages/PlayPage";
import { LeaderboardsPage } from "./pages/LeaderboardsPage";
import { NotFoundPage } from "./pages/NotFoundPage";

// The frame that stays on every page (title, login). Below it, the address decides the page.
function App() {
  return (
    <main>
      {/* The small bar on top: login on the left, the scanline switch on the right. The title below stays the main thing. */}
      <header className="app-bar">
        <AuthBar />
        <div className="app-bar-switches">
          <SoundToggle />
          <CrtEffect />
        </div>
      </header>
      <Logo />
      <Routes>
        {/* The coin screen shows only here: a direct link to a game or a board works at once */}
        <Route
          path="/"
          element={
            <InsertCoinGate>
              <LobbyPage />
            </InsertCoinGate>
          }
        />
        <Route path="/play/free" element={<PlayPage mode="free" />} />
        <Route path="/play/daily" element={<DailyPage />} />
        <Route path="/leaderboards" element={<LeaderboardsPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </main>
  );
}

export default App;
