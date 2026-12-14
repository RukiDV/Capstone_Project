import express from "express";
import { authRouter } from "./routes/auth.js";
import { challengeRouter } from "./routes/challenges.js";
import { sessionMiddleware } from "./session.js";

export const app = express();

// Don't tell clients which framework we use (X-Powered-By header)
app.disable("x-powered-by");

// Sessions have to be set up before the routes that need them
app.use(sessionMiddleware);

app.get("/api/health", (_req, res) => {
  res.status(200).json({status: "ok"});
});

app.use("/api/auth", authRouter);
app.use("/api/challenge", challengeRouter);
