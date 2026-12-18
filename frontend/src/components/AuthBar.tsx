import { useEffect, useState } from "react";
import { useAuth } from "../hooks/useAuth";
import { PendingScoreNotice } from "./PendingScoreNotice";
import "./AuthBar.css";

export function AuthBar() {
  const { user, loading, logout } = useAuth();

  // After a failed login the server sends the player to /?login=failed.
  const [loginFailed] = useState(
    () => new URLSearchParams(window.location.search).get("login") === "failed",
  );

  // Clean the address (no reload), so refreshing the page does not show the message again
  useEffect(() => {
    if (loginFailed) {
      window.history.replaceState(null, "", "/");
    }
  }, [loginFailed]);

  // While we do not know yet whether someone is logged in, show nothing.
  if (loading) {
    return null;
  }

  // Nobody logged in: a normal link, because the browser has to leave our page and go to GitHub
  if (!user) {
    return (
      <div className="auth-bar">
        {loginFailed && <p role="alert" className="auth-bar-error">Login failed. Please try again.</p>}
        <a href="/api/auth/github">Log in with GitHub</a>
      </div>
    );
  }

  // Logged in: avatar (if there is one), name and a logout button
  return (
    <>
      <div className="auth-bar">
        {user.avatarUrl && <img src={user.avatarUrl} alt="" width={32} height={32} />}
        <span>{user.displayName}</span>
        <button onClick={logout}>Log out</button>
      </div>
      {/* Only exists while somebody is logged in: right after the login it sends the score that waited */}
      <PendingScoreNotice />
    </>
  );
}
