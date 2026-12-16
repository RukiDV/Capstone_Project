// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { GameOptions } from "./engine/game";
import App from "./App";

// The real game needs a canvas and a game loop. Here it is replaced by a fake
// that only remembers how it was started, so the test can play the part of the game.
const { startMock, stopMock } = vi.hoisted(() => ({ startMock: vi.fn(), stopMock: vi.fn() }));
vi.mock("./games/pixelViper/pixelViper", () => ({
  PixelViper: class {
    start = startMock;
    stop = stopMock;
  },
}));

beforeEach(() => {
  // AuthBar asks the server who is logged in: nobody
  vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 401 })));
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  startMock.mockClear();
  stopMock.mockClear();
});

// The options that App gave to the game at the last start
function lastOptions(): GameOptions {
  return startMock.mock.calls.at(-1)?.[0] as GameOptions;
}

describe("App", () => {
  it("shows the title, a score of 0 and the start prompt", () => {
    render(<App />);

    expect(screen.getByRole("heading", { name: "PixelVault" })).not.toBeNull();
    expect(screen.getByText("Score: 0")).not.toBeNull();
    expect(screen.getByText("Press start")).not.toBeNull();
    expect((screen.getByRole("button", { name: "Start" }) as HTMLButtonElement).disabled).toBe(false);
    expect((screen.getByRole("button", { name: "Stop" }) as HTMLButtonElement).disabled).toBe(true);
  });

  it("starts the game with the canvas, a seed and no modifiers", () => {
    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: "Start" }));

    const options = lastOptions();
    expect(options.canvas).toBeInstanceOf(HTMLCanvasElement);
    expect(options.seed).toBe(42);
    expect(options.modifiers).toEqual([]);
    expect(screen.getByText("Running...")).not.toBeNull();
    expect((screen.getByRole("button", { name: "Start" }) as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole("button", { name: "Stop" }) as HTMLButtonElement).disabled).toBe(false);
  });

  it("shows the score the game reports", () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Start" }));

    act(() => lastOptions().onScore(30));

    expect(screen.getByText("Score: 30")).not.toBeNull();
  });

  it("shows the game over screen with the final score", () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Start" }));

    act(() => lastOptions().onGameOver(50));

    expect(screen.getByRole("dialog", { name: "Game over" })).not.toBeNull();
    expect(screen.getByText("Score: 50")).not.toBeNull();
  });

  it("starts a new run from 0 when the player plays again", () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Start" }));
    act(() => lastOptions().onGameOver(50));

    fireEvent.click(screen.getByRole("button", { name: "Play again" }));

    expect(startMock).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByText("Score: 0")).not.toBeNull();
  });

  it("stops the game with the stop button", () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Start" }));

    fireEvent.click(screen.getByRole("button", { name: "Stop" }));

    expect(stopMock).toHaveBeenCalled();
    expect(screen.getByText("Press start")).not.toBeNull();
  });

  it("stops the game when the page is left", () => {
    const { unmount } = render(<App />);
    stopMock.mockClear();

    unmount();

    expect(stopMock).toHaveBeenCalledTimes(1);
  });
});
