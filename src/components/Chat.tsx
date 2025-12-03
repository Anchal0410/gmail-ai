// components/Chat.tsx
"use client";
import React, { useEffect, useState } from "react";
import EmailCategoriesDisplay from "./EmailCategoryDisplay";

type Message = {
  id?: string;
  role: "user" | "assistant" | "system";
  text: string;
  meta?: any;
};

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export default function Chat() {
  const [jwt, setJwt] = useState<string | null>(null);
  const [user, setUser] = useState<{
    id: string;
    email: string;
    fname?: string;
  } | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("jwt");
    if (!token) {
      setMessages([
        {
          role: "system",
          text: "Missing authorization header — please sign in.",
        },
      ]);
      return;
    }
    setJwt(token);
    fetchMe(token);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const authFetch = async (path: string, opts: RequestInit = {}) => {
    if (!jwt) throw new Error("No JWT");
    const headers = new Headers(opts.headers || {});
    headers.set("Authorization", `Bearer ${jwt}`);
    headers.set("Content-Type", "application/json");
    return fetch(`${API}${path}`, { ...opts, headers });
  };

  const fetchMe = async (token: string) => {
    try {
      const r = await fetch(`${API}/me`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!r.ok) {
        setMessages((prev) => [
          {
            role: "system",
            text: "Missing authorization header or invalid token",
          },
          ...prev,
        ]);
        return;
      }
      const data = await r.json();
      setUser(data);
      setMessages([
        {
          role: "system",
          text: `Hello ${
            data.fname || data.email
          }. Try: "categorize my emails" or "give me today's digest"`,
        },
      ]);
    } catch (err) {
      console.error(err);
      setMessages((prev) => [
        { role: "system", text: "Failed to fetch user info." },
        ...prev,
      ]);
    }
  };

  const append = (m: Message) => setMessages((prev) => [m, ...prev]);

  // Quick action: read last N emails
  const handleReadLast = async (n = 5) => {
    append({ role: "user", text: `Show last ${n} emails` });
    setLoading(true);
    try {
      const r = await authFetch(`/emails/last?n=${n}`);
      if (!r.ok) {
        let e;
        try {
          e = await r.json();
        } catch {
          e = null;
        }
        append({
          role: "assistant",
          text: `Failed to read emails: ${e?.detail || r.statusText}`,
        });
      } else {
        const list = await r.json();
        if (!Array.isArray(list) || list.length === 0) {
          append({ role: "assistant", text: "No emails found." });
        } else {
          for (const em of list) {
            append({
              role: "assistant",
              text: `From: ${em.sender_name || em.sender_email}\nSubject: ${
                em.subject
              }\n\nSummary: ${em.ai_summary ?? em.summary ?? ""}`,
              meta: em,
            });
          }
        }
      }
    } catch (err: any) {
      console.error(err);
      append({
        role: "assistant",
        text: `Error reading emails: ${err?.message ?? String(err)}`,
      });
    } finally {
      setLoading(false);
    }
  };

  // Generate reply for an email_id
  const handleGenerateReply = async (messageId?: string) => {
    if (!messageId) {
      append({
        role: "assistant",
        text: "Please specify an email message id.",
      });
      return;
    }
    append({ role: "user", text: `Generate reply for ${messageId}` });
    setLoading(true);
    try {
      const r = await authFetch(`/emails/generate_reply`, {
        method: "POST",
        body: JSON.stringify({ message_id: messageId }),
      });
      const data = await r.json();
      if (!r.ok) {
        append({
          role: "assistant",
          text: `Failed to generate reply: ${data?.detail || r.statusText}`,
        });
      } else {
        append({
          role: "assistant",
          text: data.suggested_reply,
          meta: {
            suggested_reply: data.suggested_reply,
            message_id: messageId,
          },
        });
      }
    } catch (err: any) {
      console.error(err);
      append({
        role: "assistant",
        text: `Error generating reply: ${err?.message ?? String(err)}`,
      });
    } finally {
      setLoading(false);
    }
  };

  // Send message
  const handleSendReply = async (
    messageId: string,
    to: string,
    subject: string,
    bodyText: string
  ) => {
    setLoading(true);
    append({ role: "user", text: `Send reply to ${to}` });
    try {
      const r = await authFetch(`/emails/send`, {
        method: "POST",
        body: JSON.stringify({
          message_id: messageId,
          to,
          subject,
          body_text: bodyText,
        }),
      });
      const data = await r.json();
      if (!r.ok) {
        append({
          role: "assistant",
          text: `Failed to send: ${data?.detail || r.statusText}`,
        });
      } else {
        append({ role: "assistant", text: "Email sent successfully." });
      }
    } catch (err: any) {
      console.error(err);
      append({
        role: "assistant",
        text: `Error sending email: ${err?.message ?? String(err)}`,
      });
    } finally {
      setLoading(false);
    }
  };

  // Delete email
  const handleDelete = async (messageId: string) => {
    const ok = confirm(
      "Are you sure you want to delete this email? This moves it to Trash."
    );
    if (!ok) return;
    setLoading(true);
    try {
      const r = await authFetch(`/emails/delete`, {
        method: "POST",
        body: JSON.stringify({ message_id: messageId }),
      });
      let data;
      try {
        data = await r.json();
      } catch {
        data = null;
      }
      if (!r.ok) {
        append({
          role: "assistant",
          text: `Delete failed: ${data?.detail || r.statusText}`,
        });
      } else {
        append({ role: "assistant", text: `Email deleted (moved to Trash).` });
      }
    } catch (err: any) {
      console.error(err);
      append({
        role: "assistant",
        text: `Error deleting email: ${err?.message ?? String(err)}`,
      });
    } finally {
      setLoading(false);
    }
  };

  // ---------- Natural language handling ----------
  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const text = input.trim();
    if (!text) return;
    append({ role: "user", text });
    setInput("");

    // Local quick shortcuts
    const lower = text.toLowerCase();
    if (lower.includes("last") && lower.includes("email")) {
      const match = lower.match(/last\s+(\d+)/);
      const n = match ? parseInt(match[1], 10) : 5;
      await handleReadLast(n);
      return;
    }

    if (lower.startsWith("reply to") || lower.startsWith("reply")) {
      const idMatch = text.match(/([a-f0-9\-]{36})/i);
      if (idMatch) {
        await handleGenerateReply(idMatch[1]);
        return;
      }
    }

    // Send to server NL endpoint
    setLoading(true);
    try {
      const r = await authFetch("/chatbot/nl", {
        method: "POST",
        body: JSON.stringify({ query: text }),
      });

      let data: any;
      try {
        data = await r.json();
      } catch (err) {
        append({
          role: "assistant",
          text: `Invalid response from server: ${r.status} ${r.statusText}`,
        });
        setLoading(false);
        return;
      }

      if (!r.ok) {
        append({
          role: "assistant",
          text: `Server error: ${data?.detail || r.statusText}`,
        });
        setLoading(false);
        return;
      }

      // Process the response
      if (data?.success && data?.kind) {
        await processNlResult(data.kind, data.payload);
      } else if (data?.kind) {
        await processNlResult(data.kind, data.payload ?? data);
      } else if (typeof data === "string") {
        append({ role: "assistant", text: data });
      } else if (Array.isArray(data)) {
        await processNlResult("read_results", data);
      } else {
        append({ role: "assistant", text: JSON.stringify(data, null, 2) });
      }
    } catch (err: any) {
      console.error(err);
      append({
        role: "assistant",
        text: `Error contacting server: ${err?.message ?? String(err)}`,
      });
    } finally {
      setLoading(false);
    }
  };

  // Process NL result from backend
  const processNlResult = async (kind: string, payload: any) => {
    switch (kind) {
      case "digest":
        append({
          role: "assistant",
          text: String(payload),
          meta: { kind: "digest" },
        });
        break;

      case "read_results":
      case "fallback_read":
        if (!Array.isArray(payload) || payload.length === 0) {
          append({ role: "assistant", text: "No matching emails found." });
          break;
        }
        for (const em of payload) {
          const meta = {
            id: em.id,
            sender_email:
              em.sender_email || em.from?.match(/<(.+)>/)?.[1] || "",
            sender_name: em.sender_name || em.from || "",
            subject: em.subject || "",
            suggested_reply: em.suggested_reply || "",
            raw: em,
          };
          append({
            role: "assistant",
            text: `From: ${em.sender_name || em.from}\nSubject: ${
              em.subject
            }\n\nSummary: ${em.summary || em.snippet || em.ai_summary || ""}`,
            meta,
          });
        }
        break;

      case "reply_suggestion":
        append({
          role: "assistant",
          text: payload.reply ?? payload.suggested_reply ?? "No suggestion",
          meta: {
            suggested_reply: payload.reply ?? payload.suggested_reply,
            id: payload.email_id ?? payload.id,
          },
        });
        break;

      case "grouped_results":
        // Store the grouped data in meta for rendering
        append({
          role: "assistant",
          text: "", // Empty text, we'll render the component
          meta: {
            kind: "grouped_results",
            data: payload,
          },
        });
        break;

      case "deleted":
        append({
          role: "assistant",
          text: `Deleted ${
            Array.isArray(payload) ? payload.length : payload
          } messages.`,
        });
        break;

      default:
        append({
          role: "assistant",
          text: `AI response (${kind}):\n${JSON.stringify(payload, null, 2)}`,
        });
        break;
    }
  };

  // Sign out
  const signOut = () => {
    localStorage.removeItem("jwt");
    setJwt(null);
    setUser(null);
    setMessages([{ role: "system", text: "Signed out." }]);
  };

  // Render individual message
  const renderMessage = (m: Message, i: number) => {
    // Check if this is a grouped results message
    if (m.meta?.kind === "grouped_results") {
      return (
        <div key={i} className="bg-white shadow rounded-lg">
          <EmailCategoriesDisplay data={m.meta.data} />
        </div>
      );
    }

    // Regular message rendering
    return (
      <div
        key={i}
        className={`p-3 rounded ${
          m.role === "user"
            ? "bg-blue-50"
            : m.role === "assistant"
            ? "bg-white shadow"
            : "bg-yellow-50"
        }`}
      >
        <div style={{ whiteSpace: "pre-wrap" }}>{m.text}</div>

        {/* Email action buttons */}
        {m.meta && m.meta.id && (
          <div className="mt-2 flex gap-2 flex-wrap">
            <button
              onClick={() => handleGenerateReply(m.meta.id)}
              className="text-sm px-2 py-1 bg-green-50 hover:bg-green-100 rounded transition-colors"
            >
              Generate Reply
            </button>
            <button
              onClick={() => {
                const suggested = window.prompt(
                  "Edit reply before sending",
                  m.meta.suggested_reply || ""
                );
                if (suggested !== null) {
                  const to = m.meta.sender_email;
                  const subject = `Re: ${m.meta.subject || ""}`;
                  handleSendReply(m.meta.id, to, subject, suggested);
                }
              }}
              className="text-sm px-2 py-1 bg-blue-50 hover:bg-blue-100 rounded transition-colors"
            >
              Send Reply
            </button>
            <button
              onClick={() => handleDelete(m.meta.id)}
              className="text-sm px-2 py-1 bg-red-50 hover:bg-red-100 rounded transition-colors"
            >
              Delete
            </button>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-4 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between bg-white p-4 rounded-lg shadow">
        <div>
          <strong className="text-lg">
            {user ? `Hello, ${user.fname || user.email}` : "Not signed in"}
          </strong>
        </div>
        <div>
          <button
            className="text-sm text-red-600 hover:text-red-800 transition-colors"
            onClick={signOut}
          >
            Sign out
          </button>
        </div>
      </div>

      {/* Quick Action Buttons */}
      <div className="flex gap-2 flex-wrap">
        <button
          className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:opacity-50 transition-colors"
          onClick={() => handleReadLast(5)}
          disabled={loading}
        >
          📧 Last 5 Emails
        </button>
        <button
          className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:opacity-50 transition-colors"
          onClick={() => handleReadLast(20)}
          disabled={loading}
        >
          📧 Last 20 Emails
        </button>
        <button
          className="px-4 py-2 bg-purple-500 text-white rounded hover:bg-purple-600 disabled:opacity-50 transition-colors"
          onClick={() => {
            setInput("categorize last 20 emails");
          }}
          disabled={loading}
        >
          📁 Categorize Emails
        </button>
        <button
          className="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600 disabled:opacity-50 transition-colors"
          onClick={() => {
            setInput("give me today's email digest");
          }}
          disabled={loading}
        >
          📊 Daily Digest
        </button>
      </div>

      {/* Input Form */}
      <form onSubmit={handleSubmit} className="mt-4">
        <div className="flex gap-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Try: 'categorize my emails' or 'show urgent emails' or 'give me today's digest'"
            className="flex-1 p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            disabled={loading}
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium"
          >
            Send
          </button>
        </div>
        <p className="text-xs text-gray-500 mt-2">
          💡 Try commands like: "categorize 20 emails", "show work emails",
          "organize my inbox"
        </p>
      </form>

      {/* Messages */}
      <div className="mt-4 space-y-3">
        {messages.map((m, i) => renderMessage(m, i))}
      </div>

      {/* Loading Indicator */}
      {loading && (
        <div className="flex items-center justify-center p-4">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          <span className="ml-3 text-gray-600">Processing...</span>
        </div>
      )}
    </div>
  );
}
