// components/ChatMessage.tsx
import React from "react";
import clsx from "clsx";

type Props = {
  id?: string;
  role: "user" | "system" | "ai" | "status";
  text: string;
};

export default function ChatMessage({ role, text }: Props) {
  const isUser = role === "user";
  const isAI = role === "ai";
  const isStatus = role === "status";

  return (
    <div className={clsx("flex my-2", { "justify-end": isUser })}>
      <div
        className={clsx(
          "max-w-[80%] px-4 py-2 rounded-md",
          isUser
            ? "bg-blue-600 text-white"
            : isAI
            ? "bg-gray-100 text-gray-900"
            : "bg-yellow-100 text-gray-800"
        )}
      >
        <div className="whitespace-pre-wrap">{text}</div>
      </div>
    </div>
  );
}
