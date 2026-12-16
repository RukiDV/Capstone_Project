import express from "express";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { serveFrontend } from "./serveFrontend.js";

// A tiny fake build output: the real frontend/dist does not exist in tests
let folder: string;
let app: express.Express;

beforeAll(() => {
  folder = fs.mkdtempSync(path.join(os.tmpdir(), "pixelvault-dist-"));
  fs.writeFileSync(path.join(folder, "index.html"), "<html><body>PixelVault</body></html>");
  fs.mkdirSync(path.join(folder, "assets"));
  fs.writeFileSync(path.join(folder, "assets", "app.js"), "console.log('app');");

  app = express();
  // Like in app.ts: the API comes first and an unknown API address is JSON
  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok" });
  });
  app.use("/api", (_req, res) => {
    res.status(404).json({ error: "Not found" });
  });
  serveFrontend(app, folder);
});
afterAll(() => {
  fs.rmSync(folder, { recursive: true, force: true });
});

describe("serveFrontend", () => {
  it("delivers index.html at the start address", async () => {
    const response = await request(app).get("/");

    expect(response.status).toBe(200);
    expect(response.text).toContain("PixelVault");
  });

  it("delivers files of the build", async () => {
    const response = await request(app).get("/assets/app.js");

    expect(response.status).toBe(200);
    expect(response.text).toContain("console.log");
  });

  it("delivers index.html for other addresses, so a reload in the app works", async () => {
    const response = await request(app).get("/leaderboard/daily");

    expect(response.status).toBe(200);
    expect(response.text).toContain("PixelVault");
  });

  it("keeps the API working", async () => {
    const response = await request(app).get("/api/health");

    expect(response.body).toEqual({ status: "ok" });
  });

  it("does not answer an unknown API address with the website", async () => {
    const response = await request(app).get("/api/does-not-exist");

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: "Not found" });
  });
});
