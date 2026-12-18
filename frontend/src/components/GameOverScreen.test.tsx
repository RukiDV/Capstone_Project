// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { GameOverScreen } from "./GameOverScreen";
import type { SaveState } from "./GameOverScreen";

afterEach(cleanup);

function renderScreen(saveState: SaveState, onRetry = () => {}, mode: "free" | "daily" = "free", onRetrySave = () => {}) {
  render(
    <MemoryRouter>
      <GameOverScreen score={120} mode={mode} saveState={saveState} onRetry={onRetry} onRetrySave={onRetrySave} />
    </MemoryRouter>,
  );
}

const saved = (fields: { rank?: number; personalBest?: number; previousBest?: number | null; pointsToNextRank?: number | null }) =>
  ({ status: "saved", rank: 7, personalBest: 180, previousBest: 180, pointsToNextRank: 40, ...fields }) as const;

describe("GameOverScreen", () => {
  it("shows the final score", () => {
    renderScreen({ status: "idle" });

    expect(screen.getByRole("dialog", { name: "Game over" })).not.toBeNull();
    expect(screen.getByText("000120")).not.toBeNull();
  });

  it("calls onRetry when the player wants to play again", () => {
    const onRetry = vi.fn();
    renderScreen({ status: "idle" }, onRetry);

    fireEvent.click(screen.getByRole("button", { name: "Play again" }));

    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("shows nothing about saving when nothing was sent", () => {
    renderScreen({ status: "idle" });

    expect(screen.queryByRole("status")).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("says that the score is being saved", () => {
    renderScreen({ status: "saving" });

    expect(screen.getByRole("status").textContent).toBe("Saving your score...");
  });

  it("shows the personal best, the distance to it, the rank and the distance to the next rank", () => {
    renderScreen(saved({}), undefined, "daily");

    expect(screen.getByText("Personal best: 180 - 60 points from your best")).not.toBeNull();
    expect(screen.getByText("Rank #7 today - 40 to next rank")).not.toBeNull();
  });

  it("calls the free play board all-time and the daily board today", () => {
    renderScreen(saved({ rank: 3 }), undefined, "free");

    expect(screen.getByText(/^Rank #3 all-time/)).not.toBeNull();
  });

  it("celebrates a new personal best and the first rank", () => {
    renderScreen(saved({ rank: 1, personalBest: 120, previousBest: 100, pointsToNextRank: null }));

    expect(screen.getByText("Personal best: 120 - New personal best! +20")).not.toBeNull();
    expect(screen.getByText("Rank #1 all-time - You are first!")).not.toBeNull();
  });

  it("shows the lines of a saved score in one status", () => {
    renderScreen(saved({}));

    expect(screen.getAllByRole("status")).toHaveLength(1);
  });

  it("does not show the result lines while saving, when not logged in or when saving failed", () => {
    for (const state of [{ status: "saving" }, { status: "not-logged-in" }, { status: "failed" }] as const) {
      renderScreen(state);
      expect(screen.queryByText(/Personal best/)).toBeNull();
      expect(screen.queryByText(/^Rank #/)).toBeNull();
      cleanup();
    }
  });

  it("has links to the menu and to the leaderboard next to Play again", () => {
    renderScreen({ status: "idle" });

    expect(screen.getByRole("link", { name: "Menu" }).getAttribute("href")).toBe("/");
    expect(screen.getByRole("link", { name: "Leaderboard" }).getAttribute("href")).toBe("/leaderboards");
    expect(screen.getByRole("button", { name: "Play again" })).not.toBeNull();
  });

  it("asks anonymous players to log in", () => {
    renderScreen({ status: "not-logged-in" });

    expect(screen.getByRole("status").textContent).toBe("Log in to save your score.");
  });

  it("shows the error message when saving failed and still offers Play again", () => {
    const onRetry = vi.fn();
    renderScreen({ status: "failed" }, onRetry);

    expect(screen.getByRole("alert").textContent).toBe("Your score could not be saved. Please try again.");
    fireEvent.click(screen.getByRole("button", { name: "Play again" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("offers Retry saving when saving failed and calls onRetrySave, not onRetry", () => {
    const onRetry = vi.fn();
    const onRetrySave = vi.fn();
    renderScreen({ status: "failed" }, onRetry, "free", onRetrySave);

    fireEvent.click(screen.getByRole("button", { name: "Retry saving" }));

    expect(onRetrySave).toHaveBeenCalledTimes(1);
    expect(onRetry).not.toHaveBeenCalled();
  });

  it.each([
    { status: "idle" },
    { status: "saving" },
    { status: "not-logged-in" },
    { status: "saved", rank: 7, personalBest: 180, previousBest: 180, pointsToNextRank: 40 },
  ] as const)("does not offer Retry saving when the state is $status", (state) => {
    renderScreen(state);

    expect(screen.queryByRole("button", { name: "Retry saving" })).toBeNull();
  });

  it("offers the GitHub login next to the message when nobody is logged in", () => {
    renderScreen({ status: "not-logged-in" });

    expect(screen.getByRole("link", { name: "Log in with GitHub" }).getAttribute("href")).toBe("/api/auth/github");
  });

  it.each([
    { status: "idle" },
    { status: "saving" },
    { status: "failed" },
    { status: "saved", rank: 7, personalBest: 180, previousBest: 180, pointsToNextRank: 40 },
  ] as const)("does not offer the login when the state is $status", (state) => {
    renderScreen(state);

    expect(screen.queryByRole("link", { name: "Log in with GitHub" })).toBeNull();
  });
});
