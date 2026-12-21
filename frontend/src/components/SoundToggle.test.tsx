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

const button = () => screen.getByRole("button", { name: "Sound" }); // the name is constant, the state is in aria-pressed

describe("SoundToggle", () => {
  it("has the sound on by default", () => {
    render(<SoundToggle />);

    expect(button().getAttribute("aria-pressed")).toBe("true");
    expect(button().textContent).toBe("Sound: on");
    expect(setMutedMock).toHaveBeenLastCalledWith(false);
  });

  it("mutes with the button and remembers it", () => {
    render(<SoundToggle />);

    fireEvent.click(button());

    expect(button().getAttribute("aria-pressed")).toBe("false");
    expect(button().textContent).toBe("Sound: off");
    expect(setMutedMock).toHaveBeenLastCalledWith(true);
    expect(localStorage.getItem("pixelvault.sound")).toBe("off");
  });

  it("is muted from the start when the player muted before", () => {
    localStorage.setItem("pixelvault.sound", "off");

    render(<SoundToggle />);

    expect(button().textContent).toBe("Sound: off");
    expect(button().getAttribute("aria-pressed")).toBe("false");
    expect(setMutedMock).toHaveBeenLastCalledWith(true);
  });

  it("brings the sound back", () => {
    localStorage.setItem("pixelvault.sound", "off");
    render(<SoundToggle />);

    fireEvent.click(button());

    expect(setMutedMock).toHaveBeenLastCalledWith(false);
    expect(localStorage.getItem("pixelvault.sound")).toBe("on");
  });
});
