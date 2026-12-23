// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { GameOptions } from "../engine/game";
import type { ReadyChallenge } from "../hooks/useTodayChallenge";
import { takePendingScore } from "../pendingScore";
import { PlayPage } from "./PlayPage";

// The real game needs a canvas and a game loop. Here it is replaced by a fake
// that only remembers how it was started, so the test can play the part of the game.
const { startMock, stopMock, steerMock } = vi.hoisted(() => ({ startMock: vi.fn(), stopMock: vi.fn(), steerMock: vi.fn() }));
vi.mock("../games/pixelViper/pixelViper", () => ({
  PixelViper: class {
    start = startMock;
    stop = stopMock;
    steer = steerMock;
  },
}));

// Sound needs audio hardware. The test only checks which sounds are asked for.
const { newBestMock } = vi.hoisted(() => ({ newBestMock: vi.fn() }));
vi.mock("../audio/sounds", () => ({ playNewBestSound: newBestMock, playClickSound: vi.fn() }));

// The real seed is random. The fake counts up, so the test knows which seed each run gets.
const { seedMock } = vi.hoisted(() => ({ seedMock: vi.fn() }));
vi.mock("../engine/runSeed", () => ({ createRunSeed: seedMock }));

// Sending the score is replaced too: each test decides what the server answers
const { submitMock } = vi.hoisted(() => ({ submitMock: vi.fn() }));
vi.mock("../api/scores", () => ({ submitScore: submitMock }));

beforeEach(() => {
  sessionStorage.clear();
  let next = 1000;
  seedMock.mockImplementation(() => next++);
  submitMock.mockResolvedValue({ status: "saved", rank: 1, personalBest: 50, previousBest: null, pointsToNextRank: null });
});
afterEach(() => {
  cleanup();
  startMock.mockClear();
  stopMock.mockClear();
  steerMock.mockClear();
  seedMock.mockReset();
  submitMock.mockReset();
  newBestMock.mockReset();
});

// What the server handed out for today (DailyPage passes it to the game page)
const dailyChallenge: ReadyChallenge = { status: "ready", date: "2026-12-17", seed: 777, modifiers: ["turbo"] };

// The options that PlayPage gave to the game at the last start
function lastOptions(): GameOptions {
  return startMock.mock.calls.at(-1)?.[0] as GameOptions;
}

describe("PlayPage", () => {
  it("shows a score of 0 and only the start button enabled", () => {
    render(<MemoryRouter><PlayPage mode="free" /></MemoryRouter>);

    expect(screen.getByText("Score 000000")).not.toBeNull();
    expect((screen.getByRole("button", { name: "Start" }) as HTMLButtonElement).disabled).toBe(false);
    expect((screen.getByRole("button", { name: "Stop" }) as HTMLButtonElement).disabled).toBe(true);
  });

  it("shows the mode, the date and the score together in the scoreboard strip above the board", () => {
    render(<MemoryRouter><PlayPage mode="daily" challenge={dailyChallenge} /></MemoryRouter>);

    const strip = document.querySelector(".scoreboard");
    expect(strip?.querySelector(".mode-label")?.textContent).toBe("Daily challenge");
    expect(strip?.querySelector(".mode-date")?.textContent).toBe("2026-12-17");
    expect(strip?.querySelector(".scoreboard-score")?.textContent).toBe("Score 000000");
    // the strip comes before the board, and both are in the same box
    expect(strip?.nextElementSibling?.className).toBe("game-area");
  });

  it("has a Start and a Stop button with their own look", () => {
    render(<MemoryRouter><PlayPage mode="free" /></MemoryRouter>);

    expect(screen.getByRole("button", { name: "Start" }).className).toContain("play-button--start");
    expect(screen.getByRole("button", { name: "Stop" }).className).toContain("play-button--stop");
  });

  it("shows the free play label and no date", () => {
    render(<MemoryRouter><PlayPage mode="free" /></MemoryRouter>);

    expect(screen.getByText("Free play")).not.toBeNull();
    expect(document.querySelector(".mode-date")).toBeNull();
  });

  it("shows the daily challenge label with the date of the challenge", () => {
    render(<MemoryRouter><PlayPage mode="daily" challenge={dailyChallenge} /></MemoryRouter>);

    expect(screen.getByText("Daily challenge")).not.toBeNull();
    expect(screen.getByText("2026-12-17").className).toBe("mode-date");
  });

  it("starts the game with the canvas, a seed and no modifiers", () => {
    render(<MemoryRouter><PlayPage mode="free" /></MemoryRouter>);

    fireEvent.click(screen.getByRole("button", { name: "Start" }));

    const options = lastOptions();
    expect(options.canvas).toBeInstanceOf(HTMLCanvasElement);
    expect(options.seed).toBe(1000);
    expect(options.modifiers).toEqual([]);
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

  it("starts a free play run without modifiers", () => {
    render(<MemoryRouter><PlayPage mode="free" /></MemoryRouter>);

    fireEvent.click(screen.getByRole("button", { name: "Start" }));

    expect(lastOptions().modifiers).toEqual([]);
  });

  it("starts a daily run with the seed and the modifiers of the challenge, not with a random seed", () => {
    render(<MemoryRouter><PlayPage mode="daily" challenge={dailyChallenge} /></MemoryRouter>);

    fireEvent.click(screen.getByRole("button", { name: "Start" }));

    expect(lastOptions().seed).toBe(777);
    expect(lastOptions().modifiers).toEqual(["turbo"]);
    expect(seedMock).not.toHaveBeenCalled();
  });

  it("plays the same board again in daily mode", () => {
    render(<MemoryRouter><PlayPage mode="daily" challenge={dailyChallenge} /></MemoryRouter>);
    fireEvent.click(screen.getByRole("button", { name: "Start" }));
    act(() => lastOptions().onGameOver(50));

    fireEvent.click(screen.getByRole("button", { name: "Play again" }));

    expect(startMock).toHaveBeenCalledTimes(2);
    expect(lastOptions().seed).toBe(777);
    expect(lastOptions().modifiers).toEqual(["turbo"]);
  });

  it("shows the score the game reports", () => {
    render(<MemoryRouter><PlayPage mode="free" /></MemoryRouter>);
    fireEvent.click(screen.getByRole("button", { name: "Start" }));

    act(() => lastOptions().onScore(30));

    expect(screen.getByText("Score 000030")).not.toBeNull();
  });

  it("shows the game over screen with the final score", () => {
    render(<MemoryRouter><PlayPage mode="free" /></MemoryRouter>);
    fireEvent.click(screen.getByRole("button", { name: "Start" }));

    act(() => lastOptions().onGameOver(50));

    expect(screen.getByRole("dialog", { name: "Game over" })).not.toBeNull();
    expect(screen.getByText("Score 000050")).not.toBeNull();
  });

  it("starts a new run from 0 when the player plays again", () => {
    render(<MemoryRouter><PlayPage mode="free" /></MemoryRouter>);
    fireEvent.click(screen.getByRole("button", { name: "Start" }));
    act(() => lastOptions().onGameOver(50));

    fireEvent.click(screen.getByRole("button", { name: "Play again" }));

    expect(startMock).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByText("Score 000000")).not.toBeNull();
  });

  it("stops the game with the stop button", () => {
    render(<MemoryRouter><PlayPage mode="free" /></MemoryRouter>);
    fireEvent.click(screen.getByRole("button", { name: "Start" }));

    fireEvent.click(screen.getByRole("button", { name: "Stop" }));

    expect(stopMock).toHaveBeenCalled();
    expect((screen.getByRole("button", { name: "Start" }) as HTMLButtonElement).disabled).toBe(false);
    expect((screen.getByRole("button", { name: "Stop" }) as HTMLButtonElement).disabled).toBe(true);
  });

  it("passes the on-screen steering buttons on to the game", () => {
    render(<MemoryRouter><PlayPage mode="free" /></MemoryRouter>);
    fireEvent.click(screen.getByRole("button", { name: "Start" }));

    fireEvent.pointerDown(screen.getByRole("button", { name: "Down" }));
    fireEvent.pointerDown(screen.getByRole("button", { name: "Left" }));

    expect(steerMock.mock.calls).toEqual([["down"], ["left"]]);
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
      {mode === "free" ? <PlayPage mode="free" /> : <PlayPage mode="daily" challenge={dailyChallenge} />}
    </MemoryRouter>,
  );
}

describe("PlayPage saving the score", () => {
  it.each([
    ["on the first run", null, 50, true],
    ["when the run beats the best before", 40, 50, true],
    ["not when the run ties the best before", 50, 50, false],
    ["not when the run is below the best before", 80, 50, false],
  ])("plays the new personal best sound: %s", async (_name, previousBest, score, plays) => {
    submitMock.mockResolvedValue({ status: "saved", rank: 1, personalBest: 80, previousBest, pointsToNextRank: null });
    renderMode("free");
    fireEvent.click(screen.getByRole("button", { name: "Start" }));

    act(() => lastOptions().onGameOver(score));

    await waitFor(() => expect(screen.getByRole("status").textContent).toContain("Rank #1"));
    expect(newBestMock).toHaveBeenCalledTimes(plays ? 1 : 0);
  });

  it.each([{ status: "failed" }, { status: "not-logged-in" }] as const)("plays no new best sound when the score is not saved (%j)", async (answer) => {
    submitMock.mockResolvedValue(answer);
    renderMode("free");
    fireEvent.click(screen.getByRole("button", { name: "Start" }));

    act(() => lastOptions().onGameOver(50));

    await waitFor(() => expect(screen.getByRole("dialog")).not.toBeNull());
    await act(async () => undefined);
    expect(newBestMock).not.toHaveBeenCalled();
  });

  it("sends the score of a free play run and shows the personal best", async () => {
    submitMock.mockResolvedValue({ status: "saved", rank: 2, personalBest: 80, previousBest: null, pointsToNextRank: null });
    renderMode("free");
    fireEvent.click(screen.getByRole("button", { name: "Start" }));

    act(() => lastOptions().onGameOver(50));

    expect(submitMock).toHaveBeenCalledTimes(1);
    expect(submitMock).toHaveBeenCalledWith({ score: 50, mode: "free" });
    await waitFor(() => expect(screen.getByRole("status").textContent).toContain("Rank #2 all-time"));
  });

  it("shows that the score is being saved until the server answers", async () => {
    const answer = deferred<{ status: "saved"; rank: number; personalBest: number; previousBest: null; pointsToNextRank: null }>();
    submitMock.mockReturnValue(answer.promise);
    renderMode("free");
    fireEvent.click(screen.getByRole("button", { name: "Start" }));

    act(() => lastOptions().onGameOver(50));
    expect(screen.getByRole("status").textContent).toBe("Saving your score...");

    await act(async () => answer.resolve({ status: "saved", rank: 1, personalBest: 50, previousBest: null, pointsToNextRank: null }));
    expect(screen.getByRole("status").textContent).toContain("Rank #1 all-time");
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

  it("sends the score of a daily run with the date of the challenge and shows the rank", async () => {
    submitMock.mockResolvedValue({ status: "saved", rank: 4, personalBest: 90, previousBest: null, pointsToNextRank: null });
    renderMode("daily");
    fireEvent.click(screen.getByRole("button", { name: "Start" }));

    act(() => lastOptions().onGameOver(90));

    expect(submitMock).toHaveBeenCalledTimes(1);
    expect(submitMock).toHaveBeenCalledWith({ score: 90, mode: "daily", date: "2026-12-17" });
    await waitFor(() => expect(screen.getByRole("status").textContent).toContain("Rank #4 today"));
  });

  it("does not send a daily run without points", () => {
    renderMode("daily");
    fireEvent.click(screen.getByRole("button", { name: "Start" }));

    act(() => lastOptions().onGameOver(0));

    expect(submitMock).not.toHaveBeenCalled();
  });

  it("asks anonymous players to log in after a daily run and sends nothing more", async () => {
    submitMock.mockResolvedValue({ status: "not-logged-in" });
    renderMode("daily");
    fireEvent.click(screen.getByRole("button", { name: "Start" }));

    act(() => lastOptions().onGameOver(90));

    await waitFor(() => expect(screen.getByRole("status").textContent).toBe("Log in to save your score."));
    expect(submitMock).toHaveBeenCalledTimes(1);
  });

  it("shows the error message after a failed daily save and the player can play the same board again", async () => {
    submitMock.mockResolvedValue({ status: "failed" });
    renderMode("daily");
    fireEvent.click(screen.getByRole("button", { name: "Start" }));
    act(() => lastOptions().onGameOver(90));

    expect((await screen.findByRole("alert")).textContent).toBe(
      "Your score could not be saved. Please try again.",
    );
    fireEvent.click(screen.getByRole("button", { name: "Play again" }));

    expect(startMock).toHaveBeenCalledTimes(2);
    expect(lastOptions().seed).toBe(777);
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
    const oldAnswer = deferred<{ status: "saved"; rank: number; personalBest: number; previousBest: null; pointsToNextRank: null }>();
    submitMock.mockReturnValue(oldAnswer.promise);
    renderMode("free");
    fireEvent.click(screen.getByRole("button", { name: "Start" }));
    act(() => lastOptions().onGameOver(50));
    fireEvent.click(screen.getByRole("button", { name: "Play again" })); // new run, old answer still open

    await act(async () => oldAnswer.resolve({ status: "saved", rank: 1, personalBest: 999, previousBest: null, pointsToNextRank: null }));
    act(() => lastOptions().onGameOver(0));

    await waitFor(() => expect(screen.getByRole("dialog", { name: "Game over" })).not.toBeNull());
    expect(screen.queryByText("999")).toBeNull();
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("sends the same score of a free run again with Retry saving and then shows the result", async () => {
    submitMock.mockResolvedValueOnce({ status: "failed" });
    renderMode("free");
    fireEvent.click(screen.getByRole("button", { name: "Start" }));
    act(() => lastOptions().onGameOver(50));
    await screen.findByRole("alert");
    submitMock.mockResolvedValueOnce({ status: "saved", rank: 2, personalBest: 50, previousBest: null, pointsToNextRank: 10 });

    fireEvent.click(screen.getByRole("button", { name: "Retry saving" }));

    expect(screen.getByRole("status").textContent).toBe("Saving your score...");
    expect(screen.queryByRole("alert")).toBeNull();
    await waitFor(() => expect(screen.getByRole("status").textContent).toContain("Rank #2 all-time"));
    expect(submitMock).toHaveBeenCalledTimes(2);
    expect(submitMock).toHaveBeenNthCalledWith(1, { score: 50, mode: "free" });
    expect(submitMock).toHaveBeenNthCalledWith(2, { score: 50, mode: "free" });
    expect(screen.queryByRole("button", { name: "Retry saving" })).toBeNull();
    expect(startMock).toHaveBeenCalledTimes(1); // no new run was started
  });

  it("sends the same daily score with the same date again with Retry saving", async () => {
    submitMock.mockResolvedValueOnce({ status: "failed" });
    renderMode("daily");
    fireEvent.click(screen.getByRole("button", { name: "Start" }));
    act(() => lastOptions().onGameOver(90));
    await screen.findByRole("alert");
    submitMock.mockResolvedValueOnce({ status: "saved", rank: 4, personalBest: 90, previousBest: null, pointsToNextRank: 5 });

    fireEvent.click(screen.getByRole("button", { name: "Retry saving" }));

    await waitFor(() => expect(screen.getByRole("status").textContent).toContain("Rank #4 today"));
    expect(submitMock).toHaveBeenNthCalledWith(2, { score: 90, mode: "daily", date: "2026-12-17" });
  });

  it("shows the error and the button again when the retry fails too", async () => {
    submitMock.mockResolvedValue({ status: "failed" });
    renderMode("free");
    fireEvent.click(screen.getByRole("button", { name: "Start" }));
    act(() => lastOptions().onGameOver(50));
    await screen.findByRole("alert");

    fireEvent.click(screen.getByRole("button", { name: "Retry saving" }));

    expect(await screen.findByRole("alert")).not.toBeNull();
    expect(screen.getByRole("button", { name: "Retry saving" })).not.toBeNull();
    expect(submitMock).toHaveBeenCalledTimes(2);
  });

  it("ignores the answer of a retry when a new run was started meanwhile", async () => {
    submitMock.mockResolvedValueOnce({ status: "failed" });
    renderMode("free");
    fireEvent.click(screen.getByRole("button", { name: "Start" }));
    act(() => lastOptions().onGameOver(50));
    await screen.findByRole("alert");
    const retryAnswer = deferred<{ status: "saved"; rank: number; personalBest: number; previousBest: null; pointsToNextRank: null }>();
    submitMock.mockReturnValueOnce(retryAnswer.promise);
    fireEvent.click(screen.getByRole("button", { name: "Retry saving" }));
    fireEvent.click(screen.getByRole("button", { name: "Play again" }));

    await act(async () => retryAnswer.resolve({ status: "saved", rank: 1, personalBest: 999, previousBest: null, pointsToNextRank: null }));
    act(() => lastOptions().onGameOver(0));

    await waitFor(() => expect(screen.getByRole("dialog", { name: "Game over" })).not.toBeNull());
    expect(screen.queryByText(/999/)).toBeNull();
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("keeps the score of an anonymous free run for the login", async () => {
    submitMock.mockResolvedValue({ status: "not-logged-in" });
    renderMode("free");
    fireEvent.click(screen.getByRole("button", { name: "Start" }));

    act(() => lastOptions().onGameOver(50));

    await waitFor(() => expect(screen.getByRole("status").textContent).toBe("Log in to save your score."));
    expect(takePendingScore()).toEqual({ score: 50, mode: "free" });
  });

  it("keeps the score and the date of an anonymous daily run for the login", async () => {
    submitMock.mockResolvedValue({ status: "not-logged-in" });
    renderMode("daily");
    fireEvent.click(screen.getByRole("button", { name: "Start" }));

    act(() => lastOptions().onGameOver(90));

    await waitFor(() => expect(screen.getByRole("status")).not.toBeNull());
    expect(takePendingScore()).toEqual({ score: 90, mode: "daily", date: "2026-12-17" });
  });

  it("keeps only the latest anonymous score", async () => {
    submitMock.mockResolvedValue({ status: "not-logged-in" });
    renderMode("free");
    fireEvent.click(screen.getByRole("button", { name: "Start" }));
    act(() => lastOptions().onGameOver(50));
    await screen.findByRole("status");
    fireEvent.click(screen.getByRole("button", { name: "Play again" }));

    act(() => lastOptions().onGameOver(20));

    await waitFor(() => expect(screen.getByRole("status")).not.toBeNull());
    expect(takePendingScore()).toEqual({ score: 20, mode: "free" });
  });

  it.each([
    { status: "saved", rank: 1, personalBest: 50, previousBest: null, pointsToNextRank: null },
    { status: "failed" },
  ])("keeps nothing for the login when the answer is %j", async (answer) => {
    submitMock.mockResolvedValue(answer);
    renderMode("free");
    fireEvent.click(screen.getByRole("button", { name: "Start" }));

    act(() => lastOptions().onGameOver(50));

    await waitFor(() => expect(submitMock).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(screen.getByRole("dialog")).not.toBeNull());
    expect(takePendingScore()).toBeNull();
  });

  it("still keeps the score when the late 401 of an old run arrives after Play again", async () => {
    const oldAnswer = deferred<{ status: "not-logged-in" }>();
    submitMock.mockReturnValue(oldAnswer.promise);
    renderMode("free");
    fireEvent.click(screen.getByRole("button", { name: "Start" }));
    act(() => lastOptions().onGameOver(50));
    fireEvent.click(screen.getByRole("button", { name: "Play again" })); // new run, old answer still open

    await act(async () => oldAnswer.resolve({ status: "not-logged-in" }));

    expect(takePendingScore()).toEqual({ score: 50, mode: "free" });
  });
});
