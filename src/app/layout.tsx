// app/layout.tsx
import "./globals.css";
import React from "react";

export const metadata = {
  title: "Gmail AI Chatbot",
  description: "Chatbot UI for Gmail automation",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <main className="min-h-screen bg-gray-50 text-gray-900">
          <div className="max-w-4xl mx-auto p-4">{children}</div>
        </main>
      </body>
    </html>
  );
}
