// hooks/useAuth.ts
import { useEffect, useState } from "react";

export function useAuth() {
  const [jwt, setJwt] = useState<string | null>(null);

  useEffect(() => {
    // read JWT on mount (set by backend callback page)
    const t =
      typeof window !== "undefined" ? localStorage.getItem("jwt") : null;
    if (t) setJwt(t);
  }, []);

  function saveToken(token: string) {
    if (typeof window !== "undefined") {
      localStorage.setItem("jwt", token);
      setJwt(token);
    }
  }

  function logout() {
    if (typeof window !== "undefined") {
      localStorage.removeItem("jwt");
      setJwt(null);
    }
  }

  return { jwt, saveToken, logout };
}
