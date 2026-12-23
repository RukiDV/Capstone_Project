// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DPad } from "./DPad";

afterEach(cleanup);

describe("DPad", () => {
  it("has a button for each of the four directions", () => {
    render(<DPad onSteer={vi.fn()} />);

    expect(screen.getByRole("group", { name: "Steering" })).not.toBeNull();
    for (const name of ["Up", "Left", "Right", "Down"]) {
      expect(screen.getByRole("button", { name })).not.toBeNull();
    }
  });

  it.each([
    { name: "Up", direction: "up" },
    { name: "Left", direction: "left" },
    { name: "Right", direction: "right" },
    { name: "Down", direction: "down" },
  ])("steers $direction the moment the $name button is touched", ({ name, direction }) => {
    const onSteer = vi.fn();
    render(<DPad onSteer={onSteer} />);

    fireEvent.pointerDown(screen.getByRole("button", { name }));

    expect(onSteer).toHaveBeenCalledTimes(1);
    expect(onSteer).toHaveBeenCalledWith(direction);
  });

  it("steers once for a real press, which sends pointerdown and then a click", () => {
    const onSteer = vi.fn();
    render(<DPad onSteer={onSteer} />);
    const button = screen.getByRole("button", { name: "Up" });

    fireEvent.pointerDown(button);
    fireEvent.click(button, { detail: 1 });

    expect(onSteer).toHaveBeenCalledTimes(1);
  });

  it("steers with the keyboard, which sends only a click without a position", () => {
    const onSteer = vi.fn();
    render(<DPad onSteer={onSteer} />);

    fireEvent.click(screen.getByRole("button", { name: "Left" }), { detail: 0 });

    expect(onSteer).toHaveBeenCalledTimes(1);
    expect(onSteer).toHaveBeenCalledWith("left");
  });
});
