import express from "express";
import { challengeRouter } from "./routes/challenges.js";

export const app = express();

// Don't tell clients which framework we use (X-Powered-By header)
app.disable("x-powered-by");

app.get("/api/health", (_req, res) => {
  res.status(200).json({status: "ok"});
});

app.use("/api/challenge", challengeRouter);
