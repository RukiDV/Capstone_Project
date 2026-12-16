// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { GameOverScreen } from "./GameOverScreen";

afterEach(cleanup);

describe("GameOverScreen", () => {
  it("shows the final score", () => {
    render(<GameOverScreen score={120} onRetry={() => {}} />);

    expect(screen.getByRole("dialog", { name: "Game over" })).not.toBeNull();
    expect(screen.getByText("120")).not.toBeNull();
  });

  it("calls onRetry when the player wants to play again", () => {
    const onRetry = vi.fn();
    render(<GameOverScreen score={10} onRetry={onRetry} />);

    fireEvent.click(screen.getByRole("button", { name: "Play again" }));

    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
