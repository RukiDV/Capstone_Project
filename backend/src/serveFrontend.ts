import express, { type Express } from "express";
import path from "node:path";

// Makes the Express server also deliver the built React app, so the website
// and the API live under one address (needed for the session cookie and the
// GitHub login). `folder` is the build output of the frontend (frontend/dist).
export function serveFrontend(app: Express, folder: string): void {
  // Files that exist: index.html, the JavaScript and CSS bundles, icons, sounds
  app.use(express.static(folder));

  // Every other GET address (like /leaderboard after a reload) gets index.html,
  // and React decides what to show. "/{*splat}" is the Express 5 way to write
  // "everything".
  app.get("/{*splat}", (_req, res) => {
    res.sendFile(path.join(folder, "index.html"));
  });
}
