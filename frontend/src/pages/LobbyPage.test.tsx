// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LobbyPage } from "./LobbyPage";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function renderLobby() {
  render(
    <MemoryRouter>
      <LobbyPage />
    </MemoryRouter>,
  );
}

function href(name: string | RegExp) {
  return screen.getByRole("link", { name }).getAttribute("href");
}

describe("LobbyPage", () => {
  describe("when today's challenge loads", () => {
    function stubChallenge() {
      vi.stubGlobal(
        "fetch",
        vi.fn(async () => new Response(JSON.stringify({ date: "2026-12-17", seed: 1, modifiers: [] }))),
      );
    }

    it("shows the Pixel Viper cabinet with its two buttons", async () => {
      stubChallenge();
      renderLobby();

      expect(screen.getByRole("heading", { name: "Pixel Viper" })).not.toBeNull();
      expect(href("Free play")).toBe("/play/free");
      expect(href(/Daily challenge/)).toBe("/play/daily");
      await screen.findByText("2026-12-17"); // lets the answer arrive before the test ends
    });

    it("shows today's date on the Daily button", async () => {
      stubChallenge();
      renderLobby();

      const date = await screen.findByText("2026-12-17");

      expect(date.closest("a")?.getAttribute("href")).toBe("/play/daily");
      expect(screen.queryByRole("alert")).toBeNull();
    });
  });

  it("shows a loading text on the Daily button until the answer arrives", () => {
    vi.stubGlobal("fetch", vi.fn(() => new Promise(() => {}))); // never answers
    renderLobby();

    expect(screen.getByText("Loading...").closest("a")?.getAttribute("href")).toBe("/play/daily");
  });

  it("replaces the Daily button with a message when the challenge cannot be loaded", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 500 })));
    renderLobby();

    const alert = await screen.findByRole("alert");

    expect(alert.textContent).toBe("Today's challenge is not available right now. Try free play instead.");
    expect(screen.queryByRole("link", { name: /Daily challenge/ })).toBeNull();
    expect(href("Free play")).toBe("/play/free");
  });

  it("shows two greyed-out cabinets that say coming soon and are no links", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 500 })));
    renderLobby();
    await screen.findByRole("alert");

    const soon = screen.getAllByText("Coming soon");

    expect(soon).toHaveLength(2);
    for (const text of soon) {
      const cabinet = text.closest("article");
      expect(cabinet?.getAttribute("aria-disabled")).toBe("true");
      expect(cabinet?.querySelector("a")).toBeNull();
    }
  });

  it("links to the leaderboards", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 500 })));
    renderLobby();
    await screen.findByRole("alert");

    expect(href(/Leaderboards/)).toBe("/leaderboards");
  });
});
