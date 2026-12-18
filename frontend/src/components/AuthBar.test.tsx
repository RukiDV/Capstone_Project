// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { savePendingScore } from "../pendingScore";
import { AuthBar } from "./AuthBar";

const ann = { id: "1", username: "ann", displayName: "Ann", avatarUrl: "https://a/ann.png" };

// Replaces the server: /api/auth/me answers with the player (or 401), logout answers 204
function fakeServer(player: typeof ann | null) {
  const fetchMock = vi.fn(async (url: string) => {
    if (url === "/api/auth/me") {
      return player ? new Response(JSON.stringify(player)) : new Response("{}", { status: 401 });
    }
    return new Response(null, { status: 204 });
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

afterEach(() => {
  cleanup();
  sessionStorage.clear();
  vi.unstubAllGlobals();
  window.history.replaceState(null, "", "/"); // every test starts at the start page
});

describe("AuthBar", () => {
  it("shows nothing while it is not known whether someone is logged in", () => {
    vi.stubGlobal("fetch", vi.fn(() => new Promise(() => {})));
    const { container } = render(<AuthBar />);

    expect(container.innerHTML).toBe("");
  });

  it("offers the GitHub login to a visitor", async () => {
    fakeServer(null);
    render(<AuthBar />);

    const link = await screen.findByRole("link", { name: "Log in with GitHub" });

    expect(link.getAttribute("href")).toBe("/api/auth/github");
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("shows the name, the avatar and a logout button to a logged-in player", async () => {
    fakeServer(ann);
    const { container } = render(<AuthBar />);

    await screen.findByText("Ann");

    expect(screen.getByRole("button", { name: "Log out" })).not.toBeNull();
    expect(container.querySelector("img")?.getAttribute("src")).toBe("https://a/ann.png");
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("shows no avatar when the player has none", async () => {
    fakeServer({ ...ann, avatarUrl: "" });
    const { container } = render(<AuthBar />);

    await screen.findByText("Ann");

    expect(container.querySelector("img")).toBeNull();
  });

  it("goes back to the login link after logging out", async () => {
    const fetchMock = fakeServer(ann);
    render(<AuthBar />);

    fireEvent.click(await screen.findByRole("button", { name: "Log out" }));

    await screen.findByRole("link", { name: "Log in with GitHub" });
    expect(fetchMock).toHaveBeenCalledWith("/api/auth/logout", { method: "POST" });
  });

  it("shows the login error once and cleans the address", async () => {
    window.history.replaceState(null, "", "/?login=failed");
    fakeServer(null);
    render(<AuthBar />);

    const alert = await screen.findByRole("alert");

    expect(alert.textContent).toBe("Login failed. Please try again.");
    expect(window.location.search).toBe(""); // a reload will not show the message again
  });

  it("sends the score that waited for the login once the player is logged in and shows the result", async () => {
    const fetchMock = fakeServer(ann);
    fetchMock.mockImplementation(async (url: string) => {
      if (url === "/api/auth/me") return new Response(JSON.stringify(ann));
      if (url === "/api/scores") {
        return new Response(JSON.stringify({ rank: 2, personalBest: 120, previousBest: null, pointsToNextRank: 15 }), { status: 201 });
      }
      return new Response(null, { status: 204 });
    });
    savePendingScore({ score: 120, mode: "free" });
    render(<AuthBar />);

    const notice = await screen.findByRole("status");

    expect(notice.textContent).toContain("Your score 120 was saved.");
    expect(notice.textContent).toContain("Rank #2 all-time - 15 to next rank");
    expect(fetchMock.mock.calls.filter(([url]) => url === "/api/scores")).toHaveLength(1);
    expect(sessionStorage.getItem("pixelvault.pendingScore")).toBeNull();
  });

  it("sends no score to a visitor who is not logged in and keeps the waiting score", async () => {
    const fetchMock = fakeServer(null);
    savePendingScore({ score: 120, mode: "free" });
    render(<AuthBar />);

    await screen.findByRole("link", { name: "Log in with GitHub" });

    expect(fetchMock.mock.calls.filter(([url]) => url === "/api/scores")).toHaveLength(0);
    expect(sessionStorage.getItem("pixelvault.pendingScore")).not.toBeNull();
  });
});
