// app/lib/api.ts
export const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE || "http://localhost:8000";

export async function fetchWithAuth(path: string, opts: RequestInit = {}) {
  const token =
    typeof window !== "undefined" ? localStorage.getItem("jwt") : null;
  if (!token) throw new Error("Missing authorization token");

  const url = `${API_BASE}${path}`;
  const res = await fetch(url, {
    ...opts,
    headers: {
      ...(opts.headers || {}),
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    credentials: "include",
  });

  if (res.status === 401 || res.status === 403) {
    // token invalid/expired — remove from storage and redirect to login
    localStorage.removeItem("jwt");
    window.location.href = "/";
    throw new Error("Unauthorized");
  }

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`API Error ${res.status}: ${text}`);
  }

  // try parse JSON
  try {
    return await res.json();
  } catch {
    return null;
  }
}

export async function apiFetch(path: string, options: RequestInit = {}) {
  const base = process.env.NEXT_PUBLIC_API_BASE || "http://localhost:8000";
  const token =
    typeof window !== "undefined" ? localStorage.getItem("jwt") : null;
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const res = await fetch(`${base}${path}`, {
    ...options,
    headers,
    credentials: "include",
  });

  if (!res.ok) {
    // optionally throw useful info
    const text = await res.text();
    let err;
    try {
      err = JSON.parse(text);
    } catch {
      err = { detail: text || res.statusText, status: res.status };
    }
    throw err;
  }
  return res.json();
}
