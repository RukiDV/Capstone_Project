// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { GameOverScreen } from "./GameOverScreen";
import type { SaveState } from "./GameOverScreen";

afterEach(cleanup);

function renderScreen(saveState: SaveState, onRetry = () => {}) {
  render(<GameOverScreen score={120} saveState={saveState} onRetry={onRetry} />);
}

describe("GameOverScreen", () => {
  it("shows the final score", () => {
    renderScreen({ status: "idle" });

    expect(screen.getByRole("dialog", { name: "Game over" })).not.toBeNull();
    expect(screen.getByText("120")).not.toBeNull();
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

  it("shows the rank and the personal best when the score is saved", () => {
    renderScreen({ status: "saved", rank: 3, personalBest: 180, previousBest: null, pointsToNextRank: null });

    expect(screen.getByRole("status").textContent).toBe("Rank: #3 · Personal best: 180");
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
});
