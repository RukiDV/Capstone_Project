import express, { type ErrorRequestHandler } from "express";
import path from "node:path";
import { authRouter } from "./routes/auth.js";
import { challengeRouter } from "./routes/challenges.js";
import { leaderboardRouter } from "./routes/leaderboard.js";
import { scoresRouter } from "./routes/scores.js";
import { serveFrontend } from "./serveFrontend.js";
import { sessionMiddleware } from "./session.js";

export const app = express();

// Don't tell clients which framework we use (X-Powered-By header)
app.disable("x-powered-by");

const isProduction = process.env.NODE_ENV === "production";

// On the host a proxy sits in front of our server and handles the HTTPS.
// Without this, Express thinks the request is plain http and does not send
// the secure session cookie, so nobody could log in. "1" = trust one proxy.
// Only in production: locally there is no proxy, and a client could fake the header.
if (isProduction) {
  app.set("trust proxy", 1);
}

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

app.use("/api", (_req, res) => {
  res.status(404).json({ error: "Not found" });
});

// In production this server also delivers the built frontend. The folder is the
// same from backend/src and from backend/dist, because both are one level deep.
if (isProduction) {
  serveFrontend(app, path.resolve(import.meta.dirname, "../../frontend/dist"));
}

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
