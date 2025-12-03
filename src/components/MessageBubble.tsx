// components/MessageBubble.tsx
"use client";
import React from "react";
import clsx from "clsx";

export default function MessageBubble({
  role,
  text,
}: {
  role: string;
  text: string;
}) {
  const isUser = role === "user";
  const classes = clsx(
    "inline-block px-4 py-2 rounded-lg max-w-[80%] break-words",
    isUser ? "bg-blue-600 text-white ml-auto" : "bg-gray-100 text-gray-800"
  );
  return (
    <div className="flex">
      <div className={classes}>
        <div style={{ whiteSpace: "pre-wrap" }}>{text}</div>
      </div>
    </div>
  );
}
