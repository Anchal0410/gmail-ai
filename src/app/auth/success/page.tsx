// app/dashboard/auth/success/page.tsx
"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function AuthSuccess({
  searchParams,
}: {
  searchParams?: { token?: string };
}) {
  const router = useRouter();

  useEffect(() => {
    // In App Router, search params are available via window.location as well
    const urlParams = new URLSearchParams(window.location.search);
    const token =
      urlParams.get("token") ||
      urlParams.get("access_token") ||
      urlParams.get("jwt");
    if (token) {
      localStorage.setItem("jwt", token);
      // redirect to dashboard root
      setTimeout(() => router.push("/dashboard"), 500);
    } else {
      // token not present — show message
      console.error("Token missing in callback URL");
    }
  }, [router]);

  return (
    <div className="py-12">
      <h2 className="text-xl font-semibold">Signing you in…</h2>
      <p className="mt-4">
        If the page doesn't redirect, copy the token from the URL and save it to
        localStorage key <code>jwt</code>.
      </p>
    </div>
  );
}
