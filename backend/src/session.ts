import session from "express-session";
import MongoStore from "connect-mongo";

// Tell TypeScript what we keep in a session: the id of the logged-in user.
declare module "express-session" {
  interface SessionData {
    userId: string;
    // Random value for the GitHub login, checked when GitHub sends the player back
    oauthState?: string;
  }
}

const isProduction = process.env.NODE_ENV === "production";
const isTest = process.env.NODE_ENV === "test";

// The secret signs the session cookie. Without it anybody could forge a cookie,
// so the server must not start without it. Tests get a fixed fake secret.
const secret = process.env.SESSION_SECRET ?? (isTest ? "test-secret" : undefined);
if (!secret) {
  throw new Error("SESSION_SECRET is missing. Add it to backend/.env");
}

export const sessionMiddleware = session({
  secret,
  // Do not save the session again when nothing changed
  resave: false,
  // No session (and no cookie) for visitors who have not logged in
  saveUninitialized: false,
  // Sessions live in MongoDB, so players stay logged in after a server restart.
  // Without MONGODB_URI (tests) the default in-memory store is used.
  store: process.env.MONGODB_URI ? MongoStore.create({ mongoUrl: process.env.MONGODB_URI }) : undefined,
  cookie: {
    httpOnly: true, // JavaScript on the page cannot read the cookie
    sameSite: "lax", // not sent on requests started by other websites
    secure: isProduction, // HTTPS only in production, locally we use http
    maxAge: 7 * 24 * 60 * 60 * 1000, // stay logged in for 7 days
  },
});
