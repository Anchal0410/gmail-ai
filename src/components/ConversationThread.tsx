// frontend/components/ConversationThread.tsx
"use client";

import React, { useEffect, useRef, useState } from "react";
import { useAuth } from "../hooks/useAuth"; // adjust path if needed

type Message = {
  id: string;
  thread_id: string;
  role: string;
  content: string;
  meta?: any;
  status?: string;
  created_at: string;
};

export default function ConversationThread({
  threadId, // string | undefined — if undefined the component will request/create one on mount
  apiBase = "http://localhost:8000",
}: {
  threadId?: string;
  apiBase?: string;
}) {
  const { jwt } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(true);
  const wsRef = useRef<WebSocket | null>(null);
  const [activeThread, setActiveThread] = useState<string | null>(
    threadId || null
  );

  // ensure we have a thread id (call backend to create or fetch default)
  useEffect(() => {
    if (activeThread) return;
    if (!jwt) return;
    (async () => {
      // call backend to "get or create" a thread for the current user
      const res = await fetch(`${apiBase}/api/threads`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${jwt}`,
        },
        body: JSON.stringify({ title: "User conversation" }),
      });
      const data = await res.json();
      setActiveThread(data.id);
    })();
  }, [activeThread, jwt]);

  // load messages when thread ready
  useEffect(() => {
    if (!activeThread || !jwt) return;
    let cancelled = false;
    (async () => {
      setLoading(true);
      const res = await fetch(
        `${apiBase}/threads/${activeThread}/messages?limit=50`,
        {
          headers: { Authorization: `Bearer ${jwt}` },
        }
      );
      const data = await res.json();
      if (cancelled) return;
      // ensure oldest->newest order
      const ordered = Array.isArray(data) ? data.slice().reverse() : data;
      setMessages(ordered);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [activeThread, jwt]);

  // connect websocket for realtime events
  useEffect(() => {
    if (!activeThread || !jwt) return;
    const wsProto = apiBase.startsWith("https") ? "wss" : "ws";
    const wsUrl = `${wsProto}://${
      new URL(apiBase).host
    }/ws/threads/${activeThread}?token=${encodeURIComponent(jwt)}`;
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;
    ws.onopen = () => console.log("WS connected", wsUrl);
    ws.onmessage = (ev) => {
      try {
        const event = JSON.parse(ev.data);
        if (event.type === "message.created") {
          setMessages((prev) => [...prev, event.message]);
        } else if (event.type === "message.status") {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === event.message_id ? { ...m, status: event.status } : m
            )
          );
        }
      } catch (err) {
        console.error("WS parse error", err);
      }
    };
    ws.onclose = () => console.log("WS closed");
    return () => {
      ws.close();
    };
  }, [activeThread, jwt, apiBase]);

  async function sendMessage() {
    if (!input.trim() || !activeThread || !jwt) return;
    const payload = { role: "user", content: input, meta: {} };

    // optimistic update
    const tempId = `temp-${Date.now()}`;
    const tempMsg: Message = {
      id: tempId,
      thread_id: activeThread,
      role: "user",
      content: input,
      status: "created",
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, tempMsg]);
    setInput("");

    try {
      const res = await fetch(`${apiBase}/threads/${activeThread}/messages`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${jwt}`,
        },
        body: JSON.stringify(payload),
      });
      const saved = await res.json();
      // replace temp with saved
      setMessages((prev) => prev.map((m) => (m.id === tempId ? saved : m)));
    } catch (err) {
      console.error(err);
      setMessages((prev) =>
        prev.map((m) => (m.id === tempId ? { ...m, status: "failed" } : m))
      );
    }
  }

  return (
    <div className="max-w-2xl mx-auto p-4">
      <div className="bg-white shadow rounded p-4 h-[60vh] flex flex-col">
        <div className="flex-1 overflow-auto space-y-4">
          {loading ? (
            <div>Loading...</div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`p-3 rounded ${
                  msg.role === "user"
                    ? "bg-blue-50 self-end"
                    : "bg-gray-100 self-start"
                }`}
              >
                <div className="text-sm text-gray-700 whitespace-pre-wrap">
                  {msg.content}
                </div>
                <div className="text-xs text-gray-500 mt-1 flex items-center justify-between">
                  <span>{new Date(msg.created_at).toLocaleString()}</span>
                  <span className="ml-2 px-2 py-0.5 text-xs rounded bg-gray-200">
                    {msg.role} • {msg.status}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="mt-3 flex gap-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            className="flex-1 border rounded px-3 py-2"
            placeholder="Write a reply..."
          />
          <button
            onClick={sendMessage}
            className="bg-blue-600 text-white px-3 py-2 rounded"
          >
            Send
          </button>
        </div>
      </div>
    </div>
  );
}
