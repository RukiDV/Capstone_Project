import type { RequestHandler } from "express";

// Makes a middleware that lets a request through only if a player is logged in.
// Use it before a route that needs a login:  router.post("/", requireAuth(), handler)
// The message is what the player gets with the 401, so a route can have its own text.
// The route can then trust req.session.userId. The player identity always
// comes from the session, never from the request body.
export function requireAuth(message = "Login required"): RequestHandler {
  return (req, res, next) => {
    if (!req.session.userId) {
      res.status(401).json({ error: message });
      return;
    }
    next();
  };
}
