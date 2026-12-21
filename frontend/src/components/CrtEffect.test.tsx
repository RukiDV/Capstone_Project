// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { CrtEffect } from "./CrtEffect";

beforeEach(() => localStorage.clear());
afterEach(cleanup);

const overlay = () => document.querySelector(".crt-overlay");

const button = () => screen.getByRole("button", { name: "Scanlines" }); // the name is constant, the state is in aria-pressed

describe("CrtEffect", () => {
  it("has the scanlines off by default", () => {
    render(<CrtEffect />);

    expect(overlay()).toBeNull();
    expect(button().getAttribute("aria-pressed")).toBe("false");
    expect(button().textContent).toBe("Scanlines: off");
  });

  it("shows the scanlines with the button and remembers it", () => {
    render(<CrtEffect />);

    fireEvent.click(button());

    expect(overlay()).not.toBeNull();
    expect(button().getAttribute("aria-pressed")).toBe("true");
    expect(button().textContent).toBe("Scanlines: on");
    expect(localStorage.getItem("pixelvault.scanlines")).toBe("on");
  });

  it("starts with scanlines when the player switched them on before", () => {
    localStorage.setItem("pixelvault.scanlines", "on");

    render(<CrtEffect />);

    expect(overlay()).not.toBeNull();
  });

  it("switches the scanlines off again", () => {
    localStorage.setItem("pixelvault.scanlines", "on");
    render(<CrtEffect />);

    fireEvent.click(button());

    expect(overlay()).toBeNull();
    expect(localStorage.getItem("pixelvault.scanlines")).toBe("off");
  });

  it("hides the overlay from screen readers", () => {
    localStorage.setItem("pixelvault.scanlines", "on");
    render(<CrtEffect />);

    expect(overlay()?.getAttribute("aria-hidden")).toBe("true");
  });
});
