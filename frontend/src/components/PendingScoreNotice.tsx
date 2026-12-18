import { useEffect, useState } from "react";
import { submitScore } from "../api/scores";
import type { ScoreRequest, SubmitResult } from "../api/scores";
import { takePendingScore } from "../pendingScore";
import { getResultMessages, RANK_SCOPE } from "../resultMessages";
import "./PendingScoreNotice.css";

type Notice =
  | { status: "saved"; request: ScoreRequest; result: Extract<SubmitResult, { status: "saved" }> }
  | { status: "failed" };

// Sends the score that waited for the login and tells the player what happened.
// It is shown only for a logged-in player (see AuthBar), so it runs right after the login.
export function PendingScoreNotice() {
  const [notice, setNotice] = useState<Notice | null>(null);

  useEffect(() => {
    // takePendingScore also removes the score, so a second run of this effect finds nothing
    const request = takePendingScore();
    if (!request) return;

    void submitScore(request).then((result) => {
      setNotice(result.status === "saved" ? { status: "saved", request, result } : { status: "failed" });
    });
  }, []);

  if (!notice) return null;

  if (notice.status === "failed") {
    return (
      <div className="pending-notice pending-notice--error" role="alert">
        <span>We could not save your score from before the login.</span>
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
