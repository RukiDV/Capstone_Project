import { useEffect, useState } from "react";

export interface AuthUser {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
}

export function useAuth() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadUser() {
      try {
        const response = await fetch("/api/auth/me");
        if (response.ok) {
          setUser(await response.json());
        }
        // Status 401 means "not logged in": user simply stays null
      } catch {
        // The server cannot be reached: treat it as logged out
      } finally {
        setLoading(false);
      }
    }
    void loadUser();
  }, []);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
  }

  return { user, loading, logout };
}
