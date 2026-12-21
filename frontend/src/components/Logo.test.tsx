// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Logo } from "./Logo";

afterEach(cleanup);

describe("Logo", () => {
  it("is the main heading with the plain name for screen readers", () => {
    render(<Logo />);

    expect(screen.getByRole("heading", { level: 1, name: "PixelVault" })).not.toBeNull();
  });

  it("writes Pixel with one element per letter and Vault as one word", () => {
    const { container } = render(<Logo />);

    const letters = [...container.querySelectorAll(".logo-pixel > span")].map((letter) => letter.textContent);
    expect(letters).toEqual(["P", "i", "x", "e", "l"]);
    expect(container.querySelector(".logo-vault")?.textContent).toBe("Vault");
  });

  it("hides the decorative letters from screen readers", () => {
    const { container } = render(<Logo />);

    expect(container.querySelector(".logo-pixel")?.getAttribute("aria-hidden")).toBe("true");
    expect(container.querySelector(".logo-vault")?.getAttribute("aria-hidden")).toBe("true");
  });
});
