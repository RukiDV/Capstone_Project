// @vitest-environment jsdom
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LeaderboardsPage } from "./LeaderboardsPage";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const challenge = { date: "2026-12-18", seed: 5, modifiers: [] };
const row = (rank: number, displayName: string, score: number, isMe = false) => ({
  rank,
  displayName,
  score,
  avatarUrl: null,
  isMe,
});

// What the fake server answers. Each answer can be a body, or "fail" for a 500 error.
interface Answers {
  challenge?: unknown;
  daily?: unknown;
  free?: unknown;
}

function stubServer(answers: Answers) {
  const answer = (value: unknown) =>
    value === "fail" ? new Response("{}", { status: 500 }) : new Response(JSON.stringify(value));
  const fetchMock = vi.fn(async (url: string) => {
    if (url.startsWith("/api/challenge/today")) return answer(answers.challenge ?? challenge);
    if (url.includes("mode=daily")) return answer(answers.daily ?? { entries: [] });
    return answer(answers.free ?? { entries: [] });
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

function renderPage() {
  render(
    <MemoryRouter>
      <LeaderboardsPage />
    </MemoryRouter>,
  );
}

// The boards are looked up again every time: the daily board is replaced by a new element
// as soon as today's challenge is loaded, so an element found earlier would be an old one.
const dailyBoard = () => screen.getByRole("region", { name: "Daily challenge - today" });
const freeBoard = () => screen.getByRole("region", { name: "All-time (free play)" });

const tableIn = (board: () => HTMLElement) => waitFor(() => within(board()).getByRole("table"));
const alertIn = (board: () => HTMLElement) => waitFor(() => within(board()).getByRole("alert"));
const rowTexts = (table: HTMLElement) =>
  within(table).getAllByRole("row").slice(1).map((r) => r.textContent);

describe("LeaderboardsPage", () => {
  it("has a heading, a way back and the two boards", () => {
    stubServer({});
    renderPage();

    expect(screen.getByRole("heading", { name: "Leaderboard" })).not.toBeNull();
    expect(screen.getByRole("link", { name: /Back to lobby/ }).getAttribute("href")).toBe("/");
    expect(dailyBoard()).not.toBeNull();
    expect(freeBoard()).not.toBeNull();
  });

  it("leaves room for the friends filter: Everyone is active, Friends only is disabled", () => {
    stubServer({});
    renderPage();

    expect(screen.getByRole("button", { name: "Everyone" }).getAttribute("aria-pressed")).toBe("true");
    expect((screen.getByRole("button", { name: "Friends only" }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText("friends filter comes later")).not.toBeNull();
  });

  it("shows a loading indicator in both boards until the answers arrive", () => {
    vi.stubGlobal("fetch", vi.fn(() => new Promise(() => {}))); // never answers
    renderPage();

    expect(within(dailyBoard()).getByRole("status").textContent).toBe("Loading...");
    expect(within(freeBoard()).getByRole("status").textContent).toBe("Loading...");
  });

  it("shows rank, name and score on both boards", async () => {
    stubServer({
      daily: { entries: [row(1, "octocat", 540), row(2, "ada-l", 410)] },
      free: { entries: [row(1, "ada-l", 1230), row(2, "octocat", 980)] },
    });
    renderPage();

    const daily = await tableIn(dailyBoard);
    const free = await tableIn(freeBoard);

    expect(rowTexts(daily)).toEqual(["#1octocat000540", "#2ada-l000410"]);
    expect(rowTexts(free)).toEqual(["#1ada-l001230", "#2octocat000980"]);
  });

  it("asks for the daily board of the day of today's challenge and for the free board", async () => {
    const fetchMock = stubServer({});
    renderPage();

    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith("/api/leaderboard?mode=daily&date=2026-12-18", expect.anything()));
    expect(fetchMock).toHaveBeenCalledWith("/api/leaderboard?mode=free", expect.anything());
  });

  it("highlights my own entry on each board", async () => {
    stubServer({
      daily: { entries: [row(1, "Ann", 300), row(2, "RukiDV", 180, true)] },
      free: { entries: [row(1, "Ann", 900), row(2, "Bob", 800), row(3, "RukiDV", 760, true)] },
    });
    renderPage();

    const daily = await tableIn(dailyBoard);
    const free = await tableIn(freeBoard);

    const mine = (table: HTMLElement) =>
      within(table).getAllByRole("row").filter((r) => r.getAttribute("aria-current") === "true");
    expect(mine(daily).map((r) => r.textContent)).toEqual(["#2RukiDV← you000180"]);
    expect(mine(free).map((r) => r.textContent)).toEqual(["#3RukiDV← you000760"]);
  });

  it("shows the empty message in a board without scores", async () => {
    stubServer({ daily: { entries: [] }, free: { entries: [row(1, "Ann", 900)] } });
    renderPage();

    await waitFor(() => expect(within(dailyBoard()).getByText("No scores yet. Be the first!")).not.toBeNull());
    expect(within(dailyBoard()).queryByRole("table")).toBeNull();
    expect(await tableIn(freeBoard)).not.toBeNull();
    expect(within(freeBoard()).queryByText("No scores yet. Be the first!")).toBeNull();
  });

  it("shows the error message and no table when a board cannot be loaded, the other board still works", async () => {
    stubServer({ daily: "fail", free: { entries: [row(1, "Ann", 900)] } });
    renderPage();

    const alert = await alertIn(dailyBoard);

    expect(alert.textContent).toContain("Sorry, we couldn't load the leaderboard. Please try again later.");
    expect(within(dailyBoard()).queryByRole("table")).toBeNull();
    expect(await tableIn(freeBoard)).not.toBeNull();
  });

  it("shows the error in the daily board when today's challenge cannot be loaded, the free board still works", async () => {
    const fetchMock = stubServer({ challenge: "fail", free: { entries: [row(1, "Ann", 900)] } });
    renderPage();

    expect(await alertIn(dailyBoard)).not.toBeNull();
    expect(await tableIn(freeBoard)).not.toBeNull();
    // Without a date no daily board is asked for
    expect(fetchMock).not.toHaveBeenCalledWith(expect.stringContaining("mode=daily"), expect.anything());
  });
});
