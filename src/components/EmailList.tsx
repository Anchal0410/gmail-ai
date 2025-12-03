// app/components/EmailList.tsx
"use client";
import React, { useEffect, useState } from "react";
import { EmailItem } from "@/types";
import { apiFetch } from "@/lib/api";

export default function EmailList() {
  const [emails, setEmails] = useState<EmailItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedDrafts, setSelectedDrafts] = useState<Record<string, string>>(
    {}
  );
  const [error, setError] = useState<string | null>(null);

  async function loadEmails() {
    setError(null);
    setLoading(true);
    try {
      const data = await apiFetch("/emails/last?n=5");
      setEmails(data || []);
    } catch (e: any) {
      setError(e?.message || "Failed to load emails");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadEmails();
  }, []);

  async function generateReply(messageId: string) {
    setError(null);
    try {
      const res: any = await apiFetch("/emails/generate_reply", {
        method: "POST",
        body: JSON.stringify({ message_id: messageId }),
      });
      setSelectedDrafts((s) => ({ ...s, [messageId]: res.suggested_reply }));
    } catch (e: any) {
      setError(e?.message || "Failed to generate reply");
    }
  }

  async function sendReply(messageId: string) {
    const draft = selectedDrafts[messageId];
    if (!draft) {
      alert("Generate a reply first.");
      return;
    }
    // simple UI: use original sender as recipient
    const email = emails.find((e) => e.id === messageId);
    const to = email?.sender_email ?? prompt("Recipient email:");
    if (!to) return;
    try {
      await apiFetch("/emails/send", {
        method: "POST",
        body: JSON.stringify({
          message_id: messageId,
          to,
          subject: `Re: ${email?.subject ?? ""}`,
          body_text: draft,
        }),
      });
      alert("Sent successfully");
    } catch (e: any) {
      alert("Send failed: " + (e?.message || e));
    }
  }

  async function deleteEmail(messageId: string) {
    if (!confirm("Delete this email? (this moves it to Trash)")) return;
    try {
      await apiFetch("/emails/delete", {
        method: "POST",
        body: JSON.stringify({ message_id: messageId }),
      });
      alert("Deleted (moved to Trash)");
      setEmails((es) => es.filter((e) => e.id !== messageId));
    } catch (e: any) {
      alert("Delete failed: " + (e?.message || e));
    }
  }

  return (
    <div>
      <div className="flex items-center gap-2 mb-3">
        <button
          className="px-3 py-1 bg-gray-200 rounded"
          onClick={loadEmails}
          disabled={loading}
        >
          {loading ? "Loading..." : "Refresh emails"}
        </button>
        <button
          className="px-3 py-1 bg-blue-600 text-white rounded"
          onClick={() =>
            window.alert("Type commands not implemented in UI yet")
          }
        >
          Natural language (beta)
        </button>
      </div>

      {error && <p className="text-red-600 mb-2">{error}</p>}

      <div className="space-y-3">
        {emails.length === 0 && (
          <p className="text-sm text-gray-500">No emails found.</p>
        )}
        {emails.map((e) => (
          <div key={e.id} className="p-3 border rounded bg-white">
            <div className="flex justify-between">
              <div>
                <div className="text-sm font-medium">
                  {e.sender_name}{" "}
                  <span className="text-xs text-gray-400">
                    ({e.sender_email})
                  </span>
                </div>
                <div className="text-base font-semibold">{e.subject}</div>
                <div className="text-sm text-gray-600">{e.snippet}</div>
              </div>
              <div className="flex flex-col items-end gap-2">
                <button
                  className="px-2 py-1 text-sm border rounded"
                  onClick={() => generateReply(e.id)}
                >
                  Generate Reply
                </button>
                <button
                  className="px-2 py-1 text-sm bg-green-600 text-white rounded"
                  onClick={() => sendReply(e.id)}
                >
                  Send
                </button>
                <button
                  className="px-2 py-1 text-sm border rounded text-red-600"
                  onClick={() => deleteEmail(e.id)}
                >
                  Delete
                </button>
              </div>
            </div>

            <div className="mt-3">
              <div className="text-xs text-gray-500">AI Summary:</div>
              <div className="text-sm text-gray-700 whitespace-pre-wrap">
                {e.ai_summary ?? "—"}
              </div>
            </div>

            {selectedDrafts[e.id] && (
              <div className="mt-3">
                <div className="text-xs text-gray-500">Suggested Reply:</div>
                <textarea
                  rows={4}
                  className="mt-1 w-full border rounded p-2"
                  value={selectedDrafts[e.id]}
                  onChange={(ev) =>
                    setSelectedDrafts((s) => ({
                      ...s,
                      [e.id]: ev.target.value,
                    }))
                  }
                />
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
