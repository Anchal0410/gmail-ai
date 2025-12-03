// components/ChatWindow.tsx
"use client";
import React from "react";
import MessageBubble from "./MessageBubble";

export default function ChatWindow({ messages }: { messages: any[] }) {
  return (
    <div className="h-[60vh] overflow-auto p-3 border rounded">
      <div className="space-y-3">
        {messages.map((m) => (
          <MessageBubble key={m.id} role={m.role} text={m.text} />
        ))}
      </div>
    </div>
  );
}
