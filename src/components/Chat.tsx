// components/Chat.tsx
"use client";
import React, { useEffect, useState, useRef } from "react";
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
  const messagesEndRef = useRef<HTMLDivElement>(null);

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

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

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
          role: "assistant",
          text: `Hello ${
            data.fname || data.email
          }! 👋 I'm your AI email assistant. Try asking me to "categorize my emails" or "give me today's digest"`,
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

  const append = (m: Message) => setMessages((prev) => [...prev, m]);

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
        append({ role: "assistant", text: "✅ Email sent successfully!" });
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
        append({
          role: "assistant",
          text: `🗑️ Email deleted (moved to Trash).`,
        });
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
        <div key={i} className="flex justify-start">
          <div className="max-w-4xl w-full">
            <EmailCategoriesDisplay data={m.meta.data} />
          </div>
        </div>
      );
    }

    // Regular message rendering
    const isUser = m.role === "user";
    const isSystem = m.role === "system";

    return (
      <div
        key={i}
        className={`flex ${isUser ? "justify-end" : "justify-start"} mb-4`}
      >
        <div
          className={`max-w-3xl ${
            isUser
              ? "bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-2xl rounded-tr-sm"
              : isSystem
              ? "bg-yellow-50 border border-yellow-200 text-yellow-900 rounded-2xl"
              : "bg-white border border-gray-200 rounded-2xl rounded-tl-sm shadow-sm"
          } p-4 ${m.meta?.id ? "hover:shadow-md transition-shadow" : ""}`}
        >
          {/* Message Icon */}
          {!isUser && (
            <div className="flex items-center mb-2">
              <div className="w-7 h-7 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center mr-2">
                <span className="text-white text-sm">
                  {isSystem ? "ℹ️" : "🤖"}
                </span>
              </div>
              <span className="text-xs font-medium text-gray-500">
                {isSystem ? "System" : "AI Assistant"}
              </span>
            </div>
          )}

          {/* Message Text */}
          <div
            className={`whitespace-pre-wrap ${
              isUser ? "text-white" : "text-gray-800"
            }`}
          >
            {m.text}
          </div>

          {/* Email action buttons */}
          {m.meta && m.meta.id && (
            <div className="mt-4 pt-4 border-t border-gray-100 flex gap-2 flex-wrap">
              <button
                onClick={() => handleGenerateReply(m.meta.id)}
                disabled={loading}
                className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 bg-green-50 hover:bg-green-100 text-green-700 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <svg
                  className="w-3.5 h-3.5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6"
                  />
                </svg>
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
                disabled={loading}
                className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <svg
                  className="w-3.5 h-3.5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"
                  />
                </svg>
                Send Reply
              </button>
              <button
                onClick={() => handleDelete(m.meta.id)}
                disabled={loading}
                className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 bg-red-50 hover:bg-red-100 text-red-700 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <svg
                  className="w-3.5 h-3.5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                  />
                </svg>
                Delete
              </button>
            </div>
          )}
        </div>
      </div>
    );
  };

  // Quick action buttons config
  const quickActions = [
    {
      label: "Last 5 Emails",
      icon: "📧",
      action: () => handleReadLast(5),
      color: "blue",
    },
    {
      label: "Last 20 Emails",
      icon: "📬",
      action: () => handleReadLast(20),
      color: "blue",
    },
    {
      label: "Categorize",
      icon: "📁",
      action: () => setInput("categorize last 20 emails"),
      color: "purple",
    },
    {
      label: "Daily Digest",
      icon: "📊",
      action: () => setInput("give me today's email digest"),
      color: "green",
    },
  ];

  return (
    <div className="flex flex-col h-screen bg-gradient-to-br from-gray-50 to-blue-50/30">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 shadow-sm z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo and User Info */}
            <div className="flex items-center space-x-4">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-purple-600 rounded-xl flex items-center justify-center">
                <span className="text-white text-xl">✉️</span>
              </div>
              <div>
                <h1 className="text-lg font-bold text-gray-900">
                  {user
                    ? `${user.fname || user.email.split("@")[0]}`
                    : "Gmail AI"}
                </h1>
                <p className="text-xs text-gray-500">
                  {user ? user.email : "Not signed in"}
                </p>
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center space-x-3">
              <button
                onClick={signOut}
                className="inline-flex items-center px-4 py-2 text-sm font-medium text-gray-700 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <svg
                  className="w-4 h-4 mr-2"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
                  />
                </svg>
                Sign out
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Quick Actions Bar */}
      <div className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
          <div className="flex items-center space-x-2 overflow-x-auto">
            <span className="text-xs font-medium text-gray-500 mr-2 whitespace-nowrap">
              Quick Actions:
            </span>
            {quickActions.map((action, idx) => (
              <button
                key={idx}
                onClick={action.action}
                disabled={loading}
                className={`inline-flex items-center px-3 py-1.5 text-xs font-medium rounded-lg transition-all whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed ${
                  action.color === "blue"
                    ? "bg-blue-50 text-blue-700 hover:bg-blue-100"
                    : action.color === "purple"
                    ? "bg-purple-50 text-purple-700 hover:bg-purple-100"
                    : "bg-green-50 text-green-700 hover:bg-green-100"
                }`}
              >
                <span className="mr-1.5">{action.icon}</span>
                {action.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Messages Container */}
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {/* Welcome Message */}
          {messages.length === 0 && !loading && (
            <div className="text-center py-16">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gradient-to-br from-blue-100 to-purple-100 mb-4">
                <span className="text-3xl">💬</span>
              </div>
              <h2 className="text-2xl font-bold text-gray-900 mb-2">
                Start a conversation
              </h2>
              <p className="text-gray-600 mb-6">
                Ask me anything about your emails!
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                <span className="px-3 py-1 bg-gray-100 text-gray-700 rounded-full text-sm">
                  "Show my urgent emails"
                </span>
                <span className="px-3 py-1 bg-gray-100 text-gray-700 rounded-full text-sm">
                  "Categorize my inbox"
                </span>
                <span className="px-3 py-1 bg-gray-100 text-gray-700 rounded-full text-sm">
                  "Give me today's digest"
                </span>
              </div>
            </div>
          )}

          {/* Messages */}
          <div className="space-y-2">
            {messages.map((m, i) => renderMessage(m, i))}
          </div>

          {/* Loading Indicator */}
          {loading && (
            <div className="flex justify-start mb-4">
              <div className="bg-white border border-gray-200 rounded-2xl rounded-tl-sm shadow-sm p-4 max-w-xs">
                <div className="flex items-center space-x-2">
                  <div className="flex space-x-1">
                    <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce"></div>
                    <div
                      className="w-2 h-2 bg-blue-500 rounded-full animate-bounce"
                      style={{ animationDelay: "0.1s" }}
                    ></div>
                    <div
                      className="w-2 h-2 bg-blue-500 rounded-full animate-bounce"
                      style={{ animationDelay: "0.2s" }}
                    ></div>
                  </div>
                  <span className="text-sm text-gray-600">
                    AI is thinking...
                  </span>
                </div>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Input Area */}
      <div className="bg-white border-t border-gray-200 shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <form onSubmit={handleSubmit} className="space-y-3">
            {/* Suggestions */}
            <div className="flex items-center space-x-2 text-xs text-gray-500 overflow-x-auto pb-1">
              <span className="whitespace-nowrap">💡 Try:</span>
              <button
                type="button"
                onClick={() => setInput("show urgent emails")}
                className="px-2 py-1 bg-gray-100 hover:bg-gray-200 rounded transition-colors whitespace-nowrap"
              >
                show urgent emails
              </button>
              <button
                type="button"
                onClick={() => setInput("categorize 20 emails")}
                className="px-2 py-1 bg-gray-100 hover:bg-gray-200 rounded transition-colors whitespace-nowrap"
              >
                categorize 20 emails
              </button>
              <button
                type="button"
                onClick={() => setInput("organize my inbox")}
                className="px-2 py-1 bg-gray-100 hover:bg-gray-200 rounded transition-colors whitespace-nowrap"
              >
                organize my inbox
              </button>
            </div>

            {/* Input Field */}
            <div className="flex gap-2">
              <div className="flex-1 relative">
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Type your message here... (e.g., 'show me urgent emails')"
                  className="w-full px-4 py-3 pr-12 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                  disabled={loading}
                />
                <div className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"
                    />
                  </svg>
                </div>
              </div>
              <button
                type="submit"
                disabled={loading || !input.trim()}
                className="px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white font-medium rounded-xl hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed transition-all transform hover:scale-105 disabled:hover:scale-100 flex items-center space-x-2"
              >
                <span>Send</span>
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"
                  />
                </svg>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
