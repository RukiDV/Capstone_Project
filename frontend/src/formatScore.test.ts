import { describe, expect, it } from "vitest";
import { formatScore } from "./formatScore";

describe("formatScore", () => {
  it("fills the score with zeros up to six digits", () => {
    expect(formatScore(540)).toBe("000540");
    expect(formatScore(7)).toBe("000007");
    expect(formatScore(123456)).toBe("123456");
  });

  it("does not cut a score with more than six digits", () => {
    expect(formatScore(1234567)).toBe("1234567");
  });
});
