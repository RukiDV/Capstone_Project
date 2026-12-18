// Scores look like on an arcade machine: 540 becomes 000540 (bigger scores are not cut)
export function formatScore(score: number): string {
  return String(score).padStart(6, "0");
}
