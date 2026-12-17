// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DailyPage } from "./DailyPage";

// The game page inside needs a canvas and a game loop, so the game is replaced here
const { startMock } = vi.hoisted(() => ({ startMock: vi.fn() }));
vi.mock("../games/pixelViper/pixelViper", () => ({
  PixelViper: class {
    start = startMock;
    stop = vi.fn();
  },
}));

afterEach(() => {
  cleanup();
  startMock.mockClear();
  vi.unstubAllGlobals();
});

function renderDaily() {
  render(
    <MemoryRouter>
      <DailyPage />
    </MemoryRouter>,
  );
}

describe("DailyPage", () => {
  it("asks the server for today's challenge when the page opens", () => {
    const fetchMock = vi.fn(() => new Promise(() => {}));
    vi.stubGlobal("fetch", fetchMock);

    renderDaily();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith("/api/challenge/today", { signal: expect.any(AbortSignal) });
  });

  it("shows a loading text and no game while the challenge loads", () => {
    vi.stubGlobal("fetch", vi.fn(() => new Promise(() => {}))); // never answers
    renderDaily();

    expect(screen.getByText("Loading today's challenge...")).not.toBeNull();
    expect(screen.getByText("Daily challenge")).not.toBeNull();
    expect(screen.queryByRole("button", { name: "Start" })).toBeNull();
    expect(startMock).not.toHaveBeenCalled(); // no run can begin without the seed
  });

  it("shows the game when the challenge is loaded", async () => {
    const body = { date: "2026-12-17", seed: 123, modifiers: [] };
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(body))));
    renderDaily();

    expect(await screen.findByRole("button", { name: "Start" })).not.toBeNull();
    expect(screen.getByText("Daily challenge")).not.toBeNull();
    expect(screen.queryByText("Loading today's challenge...")).toBeNull();
  });

  it("starts the game with the seed and the modifiers from the server and shows the date", async () => {
    const body = { date: "2026-12-17", seed: 123, modifiers: ["mirror"] };
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(body))));
    renderDaily();

    fireEvent.click(await screen.findByRole("button", { name: "Start" }));

    expect(startMock.mock.calls[0][0]).toMatchObject({ seed: 123, modifiers: ["mirror"] });
    expect(screen.getByText("2026-12-17")).not.toBeNull();
  });

  it("shows the error message with a link to free play when the challenge cannot be loaded", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 500 })));
    renderDaily();

    const alert = await screen.findByRole("alert");

    expect(alert.textContent).toBe("Today's challenge is not available right now. Try free play instead.");
    expect(screen.getByRole("link", { name: "Go to free play" }).getAttribute("href")).toBe("/play/free");
    expect(screen.getByRole("link", { name: /Back to lobby/ }).getAttribute("href")).toBe("/");
    expect(screen.queryByRole("button", { name: "Start" })).toBeNull();
  });
});
