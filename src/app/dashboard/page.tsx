// app/dashboard/page.tsx
"use client";
import dynamic from "next/dynamic";

const ConversationThread = dynamic(
  () => import("../../components/ConversationThread"),
  { ssr: false }
);
const Chat = dynamic(() => import("../../components/Chat"), { ssr: false });

export default function Dashboard() {
  // nothing server-side here, Chat handles auth check
  return (
    <div className="py-6">
      <h1 className="text-2xl font-bold mb-4">Dashboard</h1>
      {/* <ConversationThread /> */}
      <Chat />
    </div>
  );
}
