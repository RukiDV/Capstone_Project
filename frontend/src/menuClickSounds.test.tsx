// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BackToLobbyLink } from "./components/BackToLobbyLink";
import { GameOverScreen } from "./components/GameOverScreen";
import { LobbyPage } from "./pages/LobbyPage";

// Sound needs audio hardware, so the test only checks that the click sound is asked for
const { clickMock } = vi.hoisted(() => ({ clickMock: vi.fn() }));
vi.mock("./audio/sounds", () => ({ playClickSound: clickMock }));

beforeEach(() => {
  vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ date: "2026-12-17", seed: 1, modifiers: [] }))));
});
afterEach(() => {
  cleanup();
  clickMock.mockClear();
  vi.unstubAllGlobals();
});

describe("click sound on the menu links", () => {
  it.each(["Free play", "Leaderboards"])("plays on the lobby link %s", (name) => {
    render(<MemoryRouter><LobbyPage /></MemoryRouter>);

    fireEvent.click(screen.getByRole("link", { name: new RegExp(name) }));

    expect(clickMock).toHaveBeenCalledTimes(1);
  });

  it("plays on the daily challenge link", async () => {
    render(<MemoryRouter><LobbyPage /></MemoryRouter>);

    fireEvent.click(await screen.findByRole("link", { name: /Daily challenge/ }));

    expect(clickMock).toHaveBeenCalledTimes(1);
  });

  it("plays on Back to lobby", () => {
    render(<MemoryRouter><BackToLobbyLink /></MemoryRouter>);

    fireEvent.click(screen.getByRole("link", { name: /Back to lobby/ }));

    expect(clickMock).toHaveBeenCalledTimes(1);
  });

  it.each(["Menu", "Leaderboard"])("plays on %s of the result screen", (name) => {
    render(
      <MemoryRouter>
        <GameOverScreen score={10} mode="free" saveState={{ status: "idle" }} onRetry={() => {}} onRetrySave={() => {}} />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole("link", { name }));

    expect(clickMock).toHaveBeenCalledTimes(1);
  });
});
