// components/Header.tsx
"use client";
import React from "react";

export default function Header({ user }: { user?: any | null }) {
  return (
    <header className="bg-white shadow py-3">
      <div className="max-w-5xl mx-auto px-4 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-blue-600 rounded flex items-center justify-center text-white font-bold">
            G
          </div>
          <div>
            <div className="font-semibold">Gmail AI</div>
            <div className="text-xs text-gray-500">Chatbot dashboard</div>
          </div>
        </div>
        <div className="flex items-center space-x-3">
          {user ? (
            <>
              <div className="text-sm">{user.name ?? user.email}</div>
              {user.picture ? (
                <img
                  src={user.picture}
                  alt="avatar"
                  className="w-8 h-8 rounded-full"
                />
              ) : null}
            </>
          ) : null}
        </div>
      </div>
    </header>
  );
}
