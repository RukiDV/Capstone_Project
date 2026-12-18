import { useEffect, useState } from "react";
import { submitScore } from "../api/scores";
import type { ScoreRequest, SubmitResult } from "../api/scores";
import { takePendingScore } from "../pendingScore";
import { getResultMessages, RANK_SCOPE } from "../resultMessages";
import "./PendingScoreNotice.css";

type Notice =
  | { status: "sending" }
  | { status: "saved"; request: ScoreRequest; result: Extract<SubmitResult, { status: "saved" }> }
  | { status: "failed"; request: ScoreRequest; reason: "error" | "login" | "old-day" };

const FAILED_TEXT = {
  error: "We could not save your score from before the login.",
  login: "Your login expired. Please log in again.",
  "old-day": "Your daily score is from a day that is over and can't be counted.",
} as const;

// The server accepts a daily score only for today (UTC), so an older one needs no request
function isFromPastDay(request: ScoreRequest): boolean {
  return request.mode === "daily" && request.date !== new Date().toISOString().slice(0, 10);
}

async function sendScore(request: ScoreRequest): Promise<Notice> {
  if (isFromPastDay(request)) return { status: "failed", request, reason: "old-day" };
  const result = await submitScore(request);
  if (result.status === "saved") return { status: "saved", request, result };
  return { status: "failed", request, reason: result.status === "not-logged-in" ? "login" : "error" };
}

// Sends the score that waited for the login and tells the player what happened.
// It is shown only for a logged-in player (see AuthBar), so it runs right after the login.
export function PendingScoreNotice() {
  const [notice, setNotice] = useState<Notice | null>(null);

  useEffect(() => {
    // takePendingScore also removes the score, so a second run of this effect finds nothing
    const request = takePendingScore();
    if (!request) return;

    void sendScore(request).then(setNotice);
  }, []);

  if (!notice) return null;

  if (notice.status === "sending") return <output className="pending-notice">Saving your score...</output>;

  if (notice.status === "failed") {
    const { request, reason } = notice;
    const retry = () => {
      setNotice({ status: "sending" });
      void sendScore(request).then(setNotice);
    };
    return (
      <div className="pending-notice pending-notice--error" role="alert">
        <span>{FAILED_TEXT[reason]}</span>
        {reason === "error" && <button onClick={retry}>Retry saving</button>}
        <button onClick={() => setNotice(null)}>Close</button>
      </div>
    );
  }

  const { request, result } = notice;
  const messages = getResultMessages({
    score: request.score,
    previousBest: result.previousBest,
    pointsToNextRank: result.pointsToNextRank,
  });
  return (
    <output className="pending-notice">
      <span>
        <span className="pending-notice-line">{`Your score ${request.score} was saved.`}</span>
        <span className="pending-notice-line">{`Personal best: ${result.personalBest} - ${messages.best}`}</span>
        <span className="pending-notice-line">
          {`Rank #${result.rank} ${RANK_SCOPE[request.mode]} - ${messages.nextRank}`}
        </span>
      </span>
      <button onClick={() => setNotice(null)}>Close</button>
    </output>
  );
}
