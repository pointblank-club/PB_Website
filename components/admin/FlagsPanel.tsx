"use client";

import { useState } from "react";
import { FLAG_INFO } from "@/lib/flags/definitions";
import type { FlagState } from "@/lib/server/flags";

function toInputValue(iso: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function effectiveState(flag: FlagState): "on" | "off" | "expired" {
  if (!flag.enabled) return "off";
  if (flag.endsAt && new Date(flag.endsAt).getTime() <= Date.now()) return "expired";
  return "on";
}

export default function FlagsPanel({ initialFlags }: { initialFlags: FlagState[] }) {
  const [flags, setFlags] = useState<FlagState[]>(initialFlags);
  const [draftEndsAt, setDraftEndsAt] = useState<Record<string, string>>(() =>
    Object.fromEntries(initialFlags.map((f) => [f.key, toInputValue(f.endsAt)])),
  );
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function save(flag: FlagState, enabled: boolean) {
    setBusyKey(flag.key);
    setError(null);
    try {
      const raw = draftEndsAt[flag.key] ?? "";
      const endsAt = raw ? new Date(raw).toISOString() : null;
      const response = await fetch("/api/flags", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key: flag.key, enabled, endsAt }),
      });
      const data = (await response.json()) as {
        success?: boolean;
        error?: string;
        flag?: FlagState;
      };
      if (!response.ok || !data.success || !data.flag) {
        throw new Error(data.error ?? "Could not save this flag");
      }
      setFlags((prev) => prev.map((f) => (f.key === flag.key ? data.flag! : f)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save this flag");
    } finally {
      setBusyKey(null);
    }
  }

  return (
    <div className="min-h-screen bg-pbpages text-white px-5 py-8 md:px-10 md:py-12">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="bg-pbgray rounded-4xl px-8 py-6">
          <h1 className="text-2xl font-semibold tracking-tight">Feature Flags</h1>
          <p className="text-sm text-white/40 mt-1">
            Turn cyclical banners on and off without a deploy. Changes can take up to a minute
            to show on every server.
          </p>
        </div>

        {error && (
          <p role="alert" className="rounded-2xl border border-red-400/30 bg-red-400/10 px-5 py-3 text-sm text-red-300">
            {error}
          </p>
        )}

        <div className="space-y-4">
          {flags.map((flag) => {
            const info = FLAG_INFO[flag.key];
            const state = effectiveState(flag);
            const busy = busyKey === flag.key;
            return (
              <section key={flag.key} className="bg-pbgray rounded-4xl px-8 py-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0">
                    <h2 className="text-lg font-semibold">{info.label}</h2>
                    <p className="font-mono text-xs text-white/35 mt-0.5">{flag.key}</p>
                    <p className="text-sm text-white/50 mt-2 max-w-prose">{info.description}</p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-wider ${
                      state === "on"
                        ? "border-pbgreen/30 bg-pbgreen/10 text-pbgreen"
                        : "border-white/15 bg-white/5 text-white/50"
                    }`}
                  >
                    {state === "expired" ? "Expired" : state}
                  </span>
                </div>

                <div className="mt-5 flex flex-wrap items-end gap-3">
                  <label className="text-sm text-white/60">
                    <span className="block text-xs uppercase tracking-wider text-white/35 mb-1.5">
                      Auto-off after (optional)
                    </span>
                    <input
                      type="datetime-local"
                      value={draftEndsAt[flag.key] ?? ""}
                      disabled={busy}
                      onChange={(e) =>
                        setDraftEndsAt((prev) => ({ ...prev, [flag.key]: e.target.value }))
                      }
                      className="rounded-xl border border-white/15 bg-black/30 px-3 py-2 text-sm text-white [color-scheme:dark] disabled:opacity-50"
                    />
                  </label>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => save(flag, true)}
                    className="rounded-2xl bg-pbgreen px-5 py-2.5 text-sm font-medium text-black transition-colors hover:bg-pbgreen/90 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {busy ? "Saving…" : "Turn on"}
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => save(flag, false)}
                    className="rounded-2xl border border-white/15 px-5 py-2.5 text-sm text-white/70 transition-colors hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {busy ? "Saving…" : "Turn off"}
                  </button>
                </div>

                {(flag.updatedBy || flag.updatedAt) && (
                  <p className="mt-4 text-xs text-white/35">
                    Last changed by {flag.updatedBy || "unknown"}
                    {flag.updatedAt
                      ? ` · ${new Date(flag.updatedAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}`
                      : ""}
                  </p>
                )}
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}
