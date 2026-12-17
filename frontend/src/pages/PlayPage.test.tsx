// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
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

// Sending the score is replaced too: each test decides what the server answers
const { submitMock } = vi.hoisted(() => ({ submitMock: vi.fn() }));
vi.mock("../api/scores", () => ({ submitScore: submitMock }));

beforeEach(() => {
  let next = 1000;
  seedMock.mockImplementation(() => next++);
  submitMock.mockResolvedValue({ status: "saved", rank: 1, personalBest: 50 });
});
afterEach(() => {
  cleanup();
  startMock.mockClear();
  stopMock.mockClear();
  seedMock.mockReset();
  submitMock.mockReset();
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

// An answer that the test delivers by hand, at the moment it wants
function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

function renderMode(mode: "free" | "daily") {
  render(
    <MemoryRouter>
      <PlayPage mode={mode} />
    </MemoryRouter>,
  );
}

describe("PlayPage saving the score", () => {
  it("sends the score of a free play run and shows the personal best", async () => {
    submitMock.mockResolvedValue({ status: "saved", rank: 2, personalBest: 80 });
    renderMode("free");
    fireEvent.click(screen.getByRole("button", { name: "Start" }));

    act(() => lastOptions().onGameOver(50));

    expect(submitMock).toHaveBeenCalledTimes(1);
    expect(submitMock).toHaveBeenCalledWith({ score: 50, mode: "free" });
    await waitFor(() => expect(screen.getByRole("status").textContent).toBe("Personal best: 80"));
  });

  it("shows that the score is being saved until the server answers", async () => {
    const answer = deferred<{ status: "saved"; rank: number; personalBest: number }>();
    submitMock.mockReturnValue(answer.promise);
    renderMode("free");
    fireEvent.click(screen.getByRole("button", { name: "Start" }));

    act(() => lastOptions().onGameOver(50));
    expect(screen.getByRole("status").textContent).toBe("Saving your score...");

    await act(async () => answer.resolve({ status: "saved", rank: 1, personalBest: 50 }));
    expect(screen.getByRole("status").textContent).toBe("Personal best: 50");
  });

  it("asks anonymous players to log in", async () => {
    submitMock.mockResolvedValue({ status: "not-logged-in" });
    renderMode("free");
    fireEvent.click(screen.getByRole("button", { name: "Start" }));

    act(() => lastOptions().onGameOver(50));

    await waitFor(() => expect(screen.getByRole("status").textContent).toBe("Log in to save your score."));
  });

  it("shows the error message when saving fails and the player can still play again", async () => {
    submitMock.mockResolvedValue({ status: "failed" });
    renderMode("free");
    fireEvent.click(screen.getByRole("button", { name: "Start" }));
    act(() => lastOptions().onGameOver(50));

    expect((await screen.findByRole("alert")).textContent).toBe(
      "Your score could not be saved. Please try again.",
    );
    fireEvent.click(screen.getByRole("button", { name: "Play again" }));

    expect(startMock).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("does not send a run without points", () => {
    renderMode("free");
    fireEvent.click(screen.getByRole("button", { name: "Start" }));

    act(() => lastOptions().onGameOver(0));

    expect(submitMock).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog", { name: "Game over" })).not.toBeNull();
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("does not send daily runs yet (#66)", () => {
    renderMode("daily");
    fireEvent.click(screen.getByRole("button", { name: "Start" }));

    act(() => lastOptions().onGameOver(50));

    expect(submitMock).not.toHaveBeenCalled();
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("forgets the message of the last run when a new run starts", async () => {
    submitMock.mockResolvedValue({ status: "failed" });
    renderMode("free");
    fireEvent.click(screen.getByRole("button", { name: "Start" }));
    act(() => lastOptions().onGameOver(50));
    await screen.findByRole("alert");
    fireEvent.click(screen.getByRole("button", { name: "Play again" }));

    act(() => lastOptions().onGameOver(0)); // the new run has no points: nothing is sent

    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("ignores a late answer of an old run", async () => {
    const oldAnswer = deferred<{ status: "saved"; rank: number; personalBest: number }>();
    submitMock.mockReturnValue(oldAnswer.promise);
    renderMode("free");
    fireEvent.click(screen.getByRole("button", { name: "Start" }));
    act(() => lastOptions().onGameOver(50));
    fireEvent.click(screen.getByRole("button", { name: "Play again" })); // new run, old answer still open

    await act(async () => oldAnswer.resolve({ status: "saved", rank: 1, personalBest: 999 }));
    act(() => lastOptions().onGameOver(0));

    await waitFor(() => expect(screen.getByRole("dialog", { name: "Game over" })).not.toBeNull());
    expect(screen.queryByText("999")).toBeNull();
    expect(screen.queryByRole("status")).toBeNull();
  });
});
