// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { hasStarted, markStarted } from "../startScreen";
import { InsertCoinGate } from "./InsertCoinGate";

// Sound needs audio hardware, so the test only checks that the sounds are asked for
const { initAudioMock, coinMock } = vi.hoisted(() => ({ initAudioMock: vi.fn(), coinMock: vi.fn() }));
vi.mock("../audio/sounds", () => ({ initAudio: initAudioMock, playCoinSound: coinMock }));

beforeEach(() => sessionStorage.clear());
afterEach(() => {
  cleanup();
  initAudioMock.mockClear();
  coinMock.mockClear();
});

describe("InsertCoinGate", () => {
  it("shows the coin screen and hides the page in a fresh tab", () => {
    render(<InsertCoinGate>the lobby</InsertCoinGate>);

    expect(screen.getByText("Insert coin")).not.toBeNull();
    expect(screen.getByRole("button", { name: "Press start" })).not.toBeNull();
    expect(screen.queryByText("the lobby")).toBeNull();
  });

  it("shows the page after Press start and remembers it", () => {
    render(<InsertCoinGate>the lobby</InsertCoinGate>);

    fireEvent.click(screen.getByRole("button", { name: "Press start" }));

    expect(screen.getByText("the lobby")).not.toBeNull();
    expect(screen.queryByText("Insert coin")).toBeNull();
    expect(hasStarted()).toBe(true);
  });

  it("wakes up the sound and plays the coin sound on Press start, not before", () => {
    render(<InsertCoinGate>the lobby</InsertCoinGate>);
    expect(coinMock).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Press start" }));

    expect(initAudioMock).toHaveBeenCalledTimes(1);
    expect(coinMock).toHaveBeenCalledTimes(1);
  });

  it("goes straight to the page when the tab already started", () => {
    markStarted();

    render(<InsertCoinGate>the lobby</InsertCoinGate>);

    expect(screen.getByText("the lobby")).not.toBeNull();
    expect(screen.queryByText("Insert coin")).toBeNull();
  });
});
