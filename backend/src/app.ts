import express, { type ErrorRequestHandler } from "express";
import { authRouter } from "./routes/auth.js";
import { challengeRouter } from "./routes/challenges.js";
import { leaderboardRouter } from "./routes/leaderboard.js";
import { scoresRouter } from "./routes/scores.js";
import { sessionMiddleware } from "./session.js";

export const app = express();

// Don't tell clients which framework we use (X-Powered-By header)
app.disable("x-powered-by");

// Sessions have to be set up before the routes that need them
app.use(sessionMiddleware);

// Reads JSON request bodies into req.body. The limit stops huge bodies.
app.use(express.json({ limit: "10kb" }));

app.get("/api/health", (_req, res) => {
  res.status(200).json({status: "ok"});
});

app.use("/api/auth", authRouter);
app.use("/api/challenge", challengeRouter);
app.use("/api/scores", scoresRouter);
app.use("/api/leaderboard", leaderboardRouter);

const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  // express.json() marks broken JSON with this type
  if (err?.type === "entity.parse.failed") {
    res.status(400).json({ error: "Invalid JSON" });
    return;
  }
  if (err?.type === "entity.too.large") {
    res.status(413).json({ error: "Request body too large" });
    return;
  }
  console.error("Unhandled error:", err);
  res.status(500).json({ error: "Something went wrong" });
};
app.use(errorHandler);
