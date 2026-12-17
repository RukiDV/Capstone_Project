// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { LeaderboardEntry } from "../hooks/useLeaderboard";
import { LeaderboardTable } from "./LeaderboardTable";

afterEach(cleanup);

function entry(rank: number, displayName: string, score: number, isMe = false): LeaderboardEntry {
  return { rank, displayName, score, avatarUrl: null, isMe };
}

function renderTable(entries: LeaderboardEntry[]) {
  render(<LeaderboardTable label="Daily challenge board" entries={entries} />);
}

// The rows of the body (without the hidden header row)
function bodyRows() {
  return screen.getAllByRole("row").slice(1);
}

describe("LeaderboardTable", () => {
  it("is a table with a name for screen readers and column names", () => {
    renderTable([entry(1, "Ann", 300)]);

    expect(screen.getByRole("table", { name: "Daily challenge board" })).not.toBeNull();
    expect(screen.getAllByRole("columnheader").map((cell) => cell.textContent)).toEqual(["Rank", "Player", "Score"]);
  });

  it("shows rank, name and score of every entry, in the given order", () => {
    renderTable([entry(1, "octocat", 540), entry(2, "ada-l", 410), entry(3, "grace", 120)]);

    const rows = bodyRows().map((row) => within(row).getAllByRole("cell").map((cell) => cell.textContent));

    expect(rows).toEqual([
      ["#1", "octocat", "000540"],
      ["#2", "ada-l", "000410"],
      ["#3", "grace", "000120"],
    ]);
  });

  it("writes scores with six digits and does not cut bigger scores", () => {
    renderTable([entry(1, "Ann", 1230), entry(2, "Bob", 7), entry(3, "Cy", 1234567)]);

    expect(screen.getByText("001230")).not.toBeNull();
    expect(screen.getByText("000007")).not.toBeNull();
    expect(screen.getByText("1234567")).not.toBeNull();
  });

  it("marks my own row with 'you' and as the current row", () => {
    renderTable([entry(1, "Ann", 300), entry(2, "RukiDV", 180, true), entry(3, "Bob", 100)]);

    const [first, mine, last] = bodyRows();

    expect(mine.getAttribute("aria-current")).toBe("true");
    expect(mine.className).toContain("leaderboard-row--me");
    expect(within(mine).getByText("you")).not.toBeNull();
    expect(first.getAttribute("aria-current")).toBeNull();
    expect(last.getAttribute("aria-current")).toBeNull();
    expect(screen.getAllByText("you")).toHaveLength(1);
  });

  it("marks nobody when none of the entries is mine", () => {
    renderTable([entry(1, "Ann", 300), entry(2, "Bob", 200)]);

    expect(screen.queryByText("you")).toBeNull();
    expect(bodyRows().every((row) => !row.className.includes("--me"))).toBe(true);
  });

  it("makes rank 1 gold, also for players who share the first place", () => {
    renderTable([entry(1, "Ann", 300), entry(1, "Bob", 300), entry(3, "Cy", 100)]);

    const ranks = screen.getAllByText(/^#\d$/);

    expect(ranks.map((cell) => cell.className.includes("--first"))).toEqual([true, true, false]);
  });

  it("shows no rows for an empty list", () => {
    renderTable([]);

    expect(bodyRows()).toEqual([]);
  });
});

describe("LeaderboardTable: same names", () => {
  it("shows two players with the same name and the same score without a React key warning", () => {
    const warn = vi.spyOn(console, "error").mockImplementation(() => {});
    const twin = (avatarUrl: string): LeaderboardEntry => ({ ...entry(1, "octocat", 300), avatarUrl });

    renderTable([twin("https://a/1.png"), twin("https://a/2.png")]);

    expect(screen.getAllByText("octocat")).toHaveLength(2);
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });
});
