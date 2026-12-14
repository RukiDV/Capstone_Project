import express from "express";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { requireAuth } from "./requireAuth.js";
import { sessionMiddleware } from "./session.js";

// A tiny app with one open route to "log in" and one protected route
const testApp = express();
testApp.use(sessionMiddleware);
testApp.get("/fake-login", (req, res) => {
  req.session.userId = "some-user-id";
  res.status(204).end();
});
testApp.get("/protected", requireAuth(), (_req, res) => {
  res.json({ secret: "visible" });
});

testApp.get("/custom", requireAuth("Please log in first"), (_req, res) => {
  res.json({ secret: "visible" });
});

describe("requireAuth", () => {
  it("answers 401 when nobody is logged in", async () => {
    const response = await request(testApp).get("/protected");

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ error: "Login required" });
  });

  it("lets a logged-in player through", async () => {
    const agent = request.agent(testApp);
    await agent.get("/fake-login");

    const response = await agent.get("/protected");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ secret: "visible" });
  });

  it("uses the message that was given", async () => {
    const response = await request(testApp).get("/custom");

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ error: "Please log in first" });
  });
});
