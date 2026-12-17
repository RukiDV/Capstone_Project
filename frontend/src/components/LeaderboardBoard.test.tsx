// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { LeaderboardEntry, LeaderboardState } from "../hooks/useLeaderboard";
import { LeaderboardBoard } from "./LeaderboardBoard";

afterEach(cleanup);

const ann: LeaderboardEntry = { rank: 1, score: 300, displayName: "Ann", avatarUrl: null, isMe: false };

function renderBoard(state: LeaderboardState) {
  render(<LeaderboardBoard title="All-time (free play)" state={state} />);
}

describe("LeaderboardBoard", () => {
  it("is a section named after its heading", () => {
    renderBoard({ status: "loading" });

    expect(screen.getByRole("region", { name: "All-time (free play)" })).not.toBeNull();
    expect(screen.getByRole("heading", { name: "All-time (free play)" })).not.toBeNull();
  });

  it("shows a loading indicator and no table while loading", () => {
    renderBoard({ status: "loading" });

    expect(screen.getByRole("status").textContent).toBe("Loading...");
    expect(screen.queryByRole("table")).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("shows the error message and no table when the data cannot be loaded", () => {
    renderBoard({ status: "error" });

    expect(screen.getByRole("alert").textContent).toBe(
      "!Sorry, we couldn't load the leaderboard. Please try again later.",
    );
    expect(screen.queryByRole("table")).toBeNull();
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("shows the empty message and no table when there are no scores yet", () => {
    renderBoard({ status: "ready", entries: [] });

    expect(screen.getByText("No scores yet. Be the first!")).not.toBeNull();
    expect(screen.queryByRole("table")).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("shows the table with the entries and no message when there are scores", () => {
    renderBoard({ status: "ready", entries: [ann] });

    const table = screen.getByRole("table", { name: "All-time (free play)" });

    expect(table.textContent).toContain("Ann");
    expect(screen.queryByText("No scores yet. Be the first!")).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.queryByRole("status")).toBeNull();
  });
});
