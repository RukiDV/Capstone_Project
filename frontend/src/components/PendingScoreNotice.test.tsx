// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { savePendingScore, takePendingScore } from "../pendingScore";
import { PendingScoreNotice } from "./PendingScoreNotice";

const { submitMock } = vi.hoisted(() => ({ submitMock: vi.fn() }));
vi.mock("../api/scores", () => ({ submitScore: submitMock }));

beforeEach(() => {
  sessionStorage.clear();
});
afterEach(() => {
  cleanup();
  submitMock.mockReset();
});

const saved = { status: "saved", rank: 3, personalBest: 120, previousBest: null, pointsToNextRank: 40 } as const;

describe("PendingScoreNotice", () => {
  it("shows nothing and sends nothing when no score waits", () => {
    const { container } = render(<PendingScoreNotice />);

    expect(container.textContent).toBe("");
    expect(submitMock).not.toHaveBeenCalled();
  });

  it("sends the waiting score once and tells the player the rank", async () => {
    submitMock.mockResolvedValue(saved);
    savePendingScore({ score: 120, mode: "free" });

    render(<PendingScoreNotice />);

    await waitFor(() => expect(screen.getByRole("status").textContent).toContain("Your score 120 was saved."));
    expect(screen.getByText("Personal best: 120 - New personal best!")).toBeTruthy();
    expect(screen.getByText("Rank #3 all-time - 40 to next rank")).toBeTruthy();
    expect(submitMock).toHaveBeenCalledTimes(1);
    expect(submitMock).toHaveBeenCalledWith({ score: 120, mode: "free" });
    expect(takePendingScore()).toBeNull();
  });

  it("says that a lower score did not beat the personal best", async () => {
    submitMock.mockResolvedValue({ status: "saved", rank: 1, personalBest: 220, previousBest: 220, pointsToNextRank: null });
    savePendingScore({ score: 40, mode: "free" });

    render(<PendingScoreNotice />);

    expect(await screen.findByText("Personal best: 220 - 180 points from your best")).toBeTruthy();
    expect(screen.getByText("Rank #1 all-time - You are first!")).toBeTruthy();
  });

  it("sends a daily score with its date and says today", async () => {
    submitMock.mockResolvedValue(saved);
    savePendingScore({ score: 90, mode: "daily", date: "2026-12-18" });

    render(<PendingScoreNotice />);

    await waitFor(() => expect(screen.getByRole("status").textContent).toContain("Rank #3 today"));
    expect(submitMock).toHaveBeenCalledWith({ score: 90, mode: "daily", date: "2026-12-18" });
  });

  it("sends the score only once in StrictMode, which runs effects twice, and still shows the message", async () => {
    submitMock.mockResolvedValue(saved);
    savePendingScore({ score: 120, mode: "free" });

    render(
      <StrictMode>
        <PendingScoreNotice />
      </StrictMode>,
    );

    await waitFor(() => expect(screen.getByRole("status")).not.toBeNull());
    expect(submitMock).toHaveBeenCalledTimes(1);
  });

  it.each([{ status: "failed" }, { status: "not-logged-in" }] as const)(
    "tells the player when the score could not be saved (%j) and does not keep it",
    async (answer) => {
      submitMock.mockResolvedValue(answer);
      savePendingScore({ score: 120, mode: "free" });

      render(<PendingScoreNotice />);

      expect((await screen.findByRole("alert")).textContent).toContain("We could not save your score from before the login.");
      expect(takePendingScore()).toBeNull();
    },
  );

  it("ignores a broken value in the storage", () => {
    sessionStorage.setItem("pixelvault.pendingScore", "{broken");

    const { container } = render(<PendingScoreNotice />);

    expect(container.textContent).toBe("");
    expect(submitMock).not.toHaveBeenCalled();
  });

  it("can be closed", async () => {
    submitMock.mockResolvedValue(saved);
    savePendingScore({ score: 120, mode: "free" });
    render(<PendingScoreNotice />);
    await screen.findByRole("status");

    fireEvent.click(screen.getByRole("button", { name: "Close" }));

    expect(screen.queryByRole("status")).toBeNull();
  });
});
