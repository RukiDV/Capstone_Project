import type { RequestHandler } from "express";

// Middleware: lets a request through only if a player is logged in.
// Use it before a route that needs a login:  router.post("/", requireAuth, handler)
// The route can then trust req.session.userId. The player identity always
// comes from the session, never from the request body.
export const requireAuth: RequestHandler = (req, res, next) => {
  if (!req.session.userId) {
    res.status(401).json({ error: "Login required" });
    return;
  }
  next();
};