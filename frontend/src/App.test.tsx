// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Link, MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App";
import { markStarted } from "./startScreen";

// The game page creates a PixelViper. The real one needs a canvas and a game loop, so it is replaced.
vi.mock("./games/pixelViper/pixelViper", () => ({
  PixelViper: class {
    start = vi.fn();
    stop = vi.fn();
  },
}));

beforeEach(() => {
  // Most tests are about the pages, so the tab has already pressed start (the coin screen has its own tests)
  sessionStorage.clear();
  markStarted();
  // AuthBar asks who is logged in (nobody), the lobby asks for today's challenge, the leaderboards are empty
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => {
      if (url.startsWith("/api/challenge/today")) {
        return new Response(JSON.stringify({ date: "2026-12-17", seed: 1, modifiers: [] }));
      }
      if (url.startsWith("/api/leaderboard")) return new Response(JSON.stringify({ entries: [] }));
      return new Response("{}", { status: 401 });
    }),
  );
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function renderAt(address: string) {
  render(
    <MemoryRouter initialEntries={[address]}>
      <App />
    </MemoryRouter>,
  );
}

describe("App routes", () => {
  it("shows the lobby at /", async () => {
    renderAt("/");

    expect(screen.getByRole("heading", { name: "Pixel Viper" })).not.toBeNull();
    await screen.findByText("2026-12-17");
  });

  it("shows the game with its mode label at /play/free", () => {
    renderAt("/play/free");

    expect(screen.getByRole("button", { name: "Start" })).not.toBeNull();
    expect(screen.queryByRole("heading", { name: "Pixel Viper" })).toBeNull();
    expect(screen.getByText("Free play").className).toBe("mode-label");
  });

  it("shows the game with its mode label at /play/daily, after the challenge is loaded", async () => {
    renderAt("/play/daily");

    expect(await screen.findByRole("button", { name: "Start" })).not.toBeNull();
    expect(screen.queryByRole("heading", { name: "Pixel Viper" })).toBeNull();
    expect(screen.getByText("Daily challenge").className).toBe("mode-label");
  });

  it("shows the leaderboards at /leaderboards", async () => {
    renderAt("/leaderboards");

    expect(screen.getByRole("heading", { name: "Leaderboard" })).not.toBeNull();
    await waitFor(() => expect(screen.getAllByText("No scores yet. Be the first!")).toHaveLength(2));
  });

  it("shows a not found page with a way back for an unknown address", async () => {
    renderAt("/does-not-exist");

    expect(screen.getByRole("heading", { name: "Page not found" })).not.toBeNull();
    expect(screen.getByRole("heading", { name: "PixelVault" })).not.toBeNull();

    fireEvent.click(screen.getByRole("link", { name: /Back to lobby/ }));
    expect(screen.getByRole("heading", { name: "Pixel Viper" })).not.toBeNull();
    await screen.findByText("2026-12-17");
  });

  it.each(["/", "/play/free", "/leaderboards"])("keeps the title and the login bar at %s", async (address) => {
    renderAt(address);

    expect(screen.getByRole("heading", { name: "PixelVault" })).not.toBeNull();
    expect(await screen.findByRole("link", { name: /Log in with GitHub/ })).not.toBeNull();
  });
});

describe("App logo size", () => {
  it.each([["/", false], ["/leaderboards", false], ["/play/free", true], ["/play/daily", true]])(
    "at %s the logo is compact: %s",
    (address, compact) => {
      renderAt(address);

      expect(document.querySelector(".logo--compact") !== null).toBe(compact);
    },
  );
});

describe("App top bar", () => {
  it.each(["/", "/play/free", "/leaderboards"])("has the sound and the scanline switch at %s", async (address) => {
    renderAt(address);

    expect(screen.getByRole("button", { name: "Sound" })).not.toBeNull();
    expect(screen.getByRole("button", { name: "Scanlines" })).not.toBeNull();
    await screen.findByRole("link", { name: /Log in with GitHub/ });
  });
});

describe("Insert coin screen", () => {
  it("shows the coin screen first at /, and the lobby after Press start", async () => {
    sessionStorage.clear();
    renderAt("/");

    expect(screen.getByText("Insert coin")).not.toBeNull();
    expect(screen.queryByRole("heading", { name: "Pixel Viper" })).toBeNull();
    expect(screen.getByRole("heading", { name: "PixelVault" })).not.toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Press start" }));

    expect(screen.getByRole("heading", { name: "Pixel Viper" })).not.toBeNull();
    await screen.findByText("2026-12-17");
  });

  it.each(["/play/free", "/leaderboards"])("does not show the coin screen at %s", (address) => {
    sessionStorage.clear();
    renderAt(address);

    expect(screen.queryByText("Insert coin")).toBeNull();
  });

  it("does not show the coin screen again when the player comes back to the lobby", async () => {
    sessionStorage.clear();
    renderAt("/");
    fireEvent.click(screen.getByRole("button", { name: "Press start" }));
    fireEvent.click(await screen.findByRole("link", { name: "Free play" }));

    fireEvent.click(screen.getByRole("link", { name: /Back to lobby/ }));

    expect(screen.queryByText("Insert coin")).toBeNull();
    expect(screen.getByRole("heading", { name: "Pixel Viper" })).not.toBeNull();
    await screen.findByText("2026-12-17");
  });
});

describe("App navigation", () => {
  it("goes from the lobby to free play and back", async () => {
    renderAt("/");

    fireEvent.click(screen.getByRole("link", { name: "Free play" }));
    expect(screen.getByRole("button", { name: "Start" })).not.toBeNull();

    fireEvent.click(screen.getByRole("link", { name: /Back to lobby/ }));
    expect(screen.getByRole("heading", { name: "Pixel Viper" })).not.toBeNull();
    await screen.findByText("2026-12-17");
  });

  it("starts fresh when the player switches from free play to the daily challenge", async () => {
    // A link between the two game pages does not exist yet, so the test brings its own
    render(
      <MemoryRouter initialEntries={["/play/free"]}>
        <Link to="/play/daily">switch</Link>
        <App />
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Start" }));
    expect((screen.getByRole("button", { name: "Start" }) as HTMLButtonElement).disabled).toBe(true);

    fireEvent.click(screen.getByRole("link", { name: "switch" }));

    expect(await screen.findByText("Daily challenge")).not.toBeNull();
    expect((screen.getByRole("button", { name: "Start" }) as HTMLButtonElement).disabled).toBe(false);
  });

  it("goes from the lobby to the daily challenge", async () => {
    renderAt("/");

    fireEvent.click(await screen.findByRole("link", { name: /Daily challenge/ }));

    expect(await screen.findByRole("button", { name: "Start" })).not.toBeNull();
  });

  it("goes from the lobby to the leaderboards and back", async () => {
    renderAt("/");

    fireEvent.click(screen.getByRole("link", { name: /Leaderboards/ }));
    expect(screen.getByRole("heading", { name: "Leaderboard" })).not.toBeNull();
    await waitFor(() => expect(screen.getAllByText("No scores yet. Be the first!")).toHaveLength(2));

    fireEvent.click(screen.getByRole("link", { name: /Back to lobby/ }));
    expect(screen.getByRole("heading", { name: "Pixel Viper" })).not.toBeNull();
    await screen.findByText("2026-12-17");
  });
});
