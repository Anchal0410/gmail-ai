// app/page.tsx
"use client";
import React from "react";

const API = process.env.NEXT_PUBLIC_API_URL;

export default function Home() {
  const handleLogin = async () => {
    // ask backend for redirect URL
    const res = await fetch(`${API}/auth/google/login`);
    const data = await res.json();
    if (data.redirect) {
      window.location.href = data.redirect;
    } else {
      alert("Failed to get redirect URL");
    }
  };

  return (
    <div className="py-20">
      <h1 className="text-3xl font-bold mb-4">Gmail AI Chatbot</h1>
      <p className="mb-6">
        Sign in with Google to let the chatbot read, reply and delete emails.
      </p>
      <button
        onClick={handleLogin}
        className="px-4 py-2 bg-blue-600 text-white rounded"
      >
        Sign in with Google
      </button>
      <div className="mt-6">
        <a href="/dashboard" className="text-sm text-blue-500">
          Go to dashboard (requires login)
        </a>
      </div>
    </div>
  );
}
