"use client";

import { useState } from "react";
import {
  Loader2,
  Mail,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

type State = "idle" | "loading" | "success" | "error";

export default function LoginForm({ error }: { error?: string }) {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<State>(error ? "error" : "idle");
  const [errorMsg, setErrorMsg] = useState(error ?? "");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setState("loading");
    setErrorMsg("");

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (res.ok && data.success && data.valid) setState("success");
      else {
        setState("error");
        setErrorMsg(
          data.error ??
            "Failed to send sign-in link. Please check the email address and try again.",
        );
      }
    } catch {
      setState("error");
      setErrorMsg("Something went wrong. Please try again.");
    }
  }

  return (
    <div className="flex items-center justify-center bg-pbdark px-4 py-12">
      <div className="w-full max-w-md">
        <div>
          <h1 className="mb-2 text-3xl font-bold text-white">Sign In</h1>
          <p className="mb-6 text-white/50">
            Enter your email to receive a sign-in link.
          </p>
        </div>
        {/* Card */}
        <div className="rounded-3xl border border-white/10 bg-pbcard p-8">
          {state === "success" ? (
            <div className="py-4 text-center">
              <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full border border-pbgreen/20 bg-pbgreen/10">
                <CheckCircle2
                  className="h-8 w-8 text-pbgreen"
                  strokeWidth={1.5}
                />
              </div>
              <h2 className="mb-2 text-lg font-semibold text-white">
                Check your inbox
              </h2>
              <p className="mb-6 text-sm leading-relaxed text-white/50">
                We sent a sign-in link to{" "}
                <span className="text-white">{email}</span>. The link expires in
                15 minutes.
              </p>
              <button
                onClick={() => {
                  setState("idle");
                  setEmail("");
                }}
                className="text-sm text-pbgreen transition-opacity hover:underline"
              >
                Use a different email
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="flex flex-col gap-5">
              {errorMsg && (
                <div className="flex items-start gap-3 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3">
                  <AlertCircle
                    className="mt-0.5 h-4 w-4 shrink-0 text-red-400"
                    strokeWidth={1.5}
                  />
                  <p className="text-sm leading-relaxed text-red-400">
                    {errorMsg}
                  </p>
                </div>
              )}

              <div className="flex flex-col gap-2">
                <label
                  className="text-sm font-medium text-white/60"
                  htmlFor="email"
                >
                  Email address
                </label>
                <div className="relative">
                  <Mail className="absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-white/30" />
                  <input
                    id="email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@pointblank.club"
                    className="w-full rounded-xl border border-white/10 bg-pbsurface py-3 pr-4 pl-10 text-sm text-white transition-colors placeholder:text-white/25 placeholder:select-none focus:border-pbgreen/50 focus:ring-1 focus:ring-pbgreen/20 focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={state === "loading" || !email}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-pbgreen py-3 text-sm font-semibold text-black transition-all select-none hover:bg-pbgreen/90 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {state === "loading" ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Sending link...
                  </>
                ) : (
                  <>
                    Send sign-in link
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>
          )}

          <p className="mt-4 text-center text-xs text-white/50">
            Access is limited to active Point Blank team members.
          </p>
        </div>
      </div>
    </div>
  );
}
