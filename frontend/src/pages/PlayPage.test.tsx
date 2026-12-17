// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { GameOptions } from "../engine/game";
import { PlayPage } from "./PlayPage";

// The real game needs a canvas and a game loop. Here it is replaced by a fake
// that only remembers how it was started, so the test can play the part of the game.
const { startMock, stopMock } = vi.hoisted(() => ({ startMock: vi.fn(), stopMock: vi.fn() }));
vi.mock("../games/pixelViper/pixelViper", () => ({
  PixelViper: class {
    start = startMock;
    stop = stopMock;
  },
}));

// The real seed is random. The fake counts up, so the test knows which seed each run gets.
const { seedMock } = vi.hoisted(() => ({ seedMock: vi.fn() }));
vi.mock("../engine/runSeed", () => ({ createRunSeed: seedMock }));

beforeEach(() => {
  let next = 1000;
  seedMock.mockImplementation(() => next++);
});
afterEach(() => {
  cleanup();
  startMock.mockClear();
  stopMock.mockClear();
  seedMock.mockReset();
});

// The options that PlayPage gave to the game at the last start
function lastOptions(): GameOptions {
  return startMock.mock.calls.at(-1)?.[0] as GameOptions;
}

describe("PlayPage", () => {
  it("shows a score of 0 and the start prompt", () => {
    render(<MemoryRouter><PlayPage mode="free" /></MemoryRouter>);

    expect(screen.getByText("Score: 0")).not.toBeNull();
    expect(screen.getByText("Press start")).not.toBeNull();
    expect((screen.getByRole("button", { name: "Start" }) as HTMLButtonElement).disabled).toBe(false);
    expect((screen.getByRole("button", { name: "Stop" }) as HTMLButtonElement).disabled).toBe(true);
  });

  it.each([
    ["free", "Free play"],
    ["daily", "Daily challenge"],
  ] as const)("shows which mode is active: %s", (mode, label) => {
    render(
      <MemoryRouter>
        <PlayPage mode={mode} />
      </MemoryRouter>,
    );

    expect(screen.getByText(label)).not.toBeNull();
  });

  it("starts the game with the canvas, a seed and no modifiers", () => {
    render(<MemoryRouter><PlayPage mode="free" /></MemoryRouter>);

    fireEvent.click(screen.getByRole("button", { name: "Start" }));

    const options = lastOptions();
    expect(options.canvas).toBeInstanceOf(HTMLCanvasElement);
    expect(options.seed).toBe(1000);
    expect(options.modifiers).toEqual([]);
    expect(screen.getByText("Running...")).not.toBeNull();
    expect((screen.getByRole("button", { name: "Start" }) as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole("button", { name: "Stop" }) as HTMLButtonElement).disabled).toBe(false);
  });

  it("gives every free play run a new seed, also for Play again", () => {
    render(<MemoryRouter><PlayPage mode="free" /></MemoryRouter>);

    fireEvent.click(screen.getByRole("button", { name: "Start" }));
    const firstSeed = lastOptions().seed;
    act(() => lastOptions().onGameOver(50));
    fireEvent.click(screen.getByRole("button", { name: "Play again" }));

    expect(firstSeed).toBe(1000);
    expect(lastOptions().seed).toBe(1001);
  });

  it("keeps the fixed seed 42 in daily mode until the daily flow exists (#66)", () => {
    render(<MemoryRouter><PlayPage mode="daily" /></MemoryRouter>);

    fireEvent.click(screen.getByRole("button", { name: "Start" }));

    expect(lastOptions().seed).toBe(42);
    expect(seedMock).not.toHaveBeenCalled();
  });

  it("shows the score the game reports", () => {
    render(<MemoryRouter><PlayPage mode="free" /></MemoryRouter>);
    fireEvent.click(screen.getByRole("button", { name: "Start" }));

    act(() => lastOptions().onScore(30));

    expect(screen.getByText("Score: 30")).not.toBeNull();
  });

  it("shows the game over screen with the final score", () => {
    render(<MemoryRouter><PlayPage mode="free" /></MemoryRouter>);
    fireEvent.click(screen.getByRole("button", { name: "Start" }));

    act(() => lastOptions().onGameOver(50));

    expect(screen.getByRole("dialog", { name: "Game over" })).not.toBeNull();
    expect(screen.getByText("Score: 50")).not.toBeNull();
  });

  it("starts a new run from 0 when the player plays again", () => {
    render(<MemoryRouter><PlayPage mode="free" /></MemoryRouter>);
    fireEvent.click(screen.getByRole("button", { name: "Start" }));
    act(() => lastOptions().onGameOver(50));

    fireEvent.click(screen.getByRole("button", { name: "Play again" }));

    expect(startMock).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByText("Score: 0")).not.toBeNull();
  });

  it("stops the game with the stop button", () => {
    render(<MemoryRouter><PlayPage mode="free" /></MemoryRouter>);
    fireEvent.click(screen.getByRole("button", { name: "Start" }));

    fireEvent.click(screen.getByRole("button", { name: "Stop" }));

    expect(stopMock).toHaveBeenCalled();
    expect(screen.getByText("Press start")).not.toBeNull();
  });

  it("stops the game when the page is left", () => {
    const { unmount } = render(<MemoryRouter><PlayPage mode="free" /></MemoryRouter>);
    stopMock.mockClear();

    unmount();

    expect(stopMock).toHaveBeenCalledTimes(1);
  });
});
