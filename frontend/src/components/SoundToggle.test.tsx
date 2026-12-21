// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SoundToggle } from "./SoundToggle";

const { setMutedMock } = vi.hoisted(() => ({ setMutedMock: vi.fn() }));
vi.mock("../audio/sounds", () => ({ setMuted: setMutedMock }));

beforeEach(() => localStorage.clear());
afterEach(() => {
  cleanup();
  setMutedMock.mockClear();
});

describe("SoundToggle", () => {
  it("has the sound on by default", () => {
    render(<SoundToggle />);

    expect(screen.getByRole("button", { name: "Sound: on" }).getAttribute("aria-pressed")).toBe("true");
    expect(setMutedMock).toHaveBeenLastCalledWith(false);
  });

  it("mutes with the button and remembers it", () => {
    render(<SoundToggle />);

    fireEvent.click(screen.getByRole("button", { name: "Sound: on" }));

    expect(screen.getByRole("button", { name: "Sound: off" }).getAttribute("aria-pressed")).toBe("false");
    expect(setMutedMock).toHaveBeenLastCalledWith(true);
    expect(localStorage.getItem("pixelvault.sound")).toBe("off");
  });

  it("is muted from the start when the player muted before", () => {
    localStorage.setItem("pixelvault.sound", "off");

    render(<SoundToggle />);

    expect(screen.getByRole("button", { name: "Sound: off" })).not.toBeNull();
    expect(setMutedMock).toHaveBeenLastCalledWith(true);
  });

  it("brings the sound back", () => {
    localStorage.setItem("pixelvault.sound", "off");
    render(<SoundToggle />);

    fireEvent.click(screen.getByRole("button", { name: "Sound: off" }));

    expect(setMutedMock).toHaveBeenLastCalledWith(false);
    expect(localStorage.getItem("pixelvault.sound")).toBe("on");
  });
});
