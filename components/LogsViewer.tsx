"use client";

import { useState } from "react";
import type { LogEntry, LogModule, LogAction } from "@/lib/server/logs";

const TABS = [
  "all",
  "events",
  "members",
  "lore",
  "talks",
  "achievements",
] as const;
type Tab = (typeof TABS)[number];

const MODULE_BADGE: Record<LogModule, string> = {
  events: "bg-pbgreen/10 text-pbgreen border border-pbgreen/20",
  members: "bg-white/10 text-white/80 border border-white/10",
  lore: "bg-white/5 text-white/60 border border-white/10",
  talks: "bg-pbgreen/5 text-pbgreen/70 border border-pbgreen/15",
  achievements: "bg-white/10 text-white/70 border border-white/10",
};

const ACTION_COLOR: Record<LogAction, string> = {
  CREATE: "text-pbgreen",
  UPDATE: "text-yellow-400",
  DELETE: "text-red-400",
};

function formatTs(iso: string) {
  return new Date(iso).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
}

function toCsv(logs: LogEntry[]) {
  return [
    "Timestamp,Module,Email,Action,Title",
    ...logs.map(
      (log) =>
        `"${new Date(log.timestamp).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}","${log.module}","${log.email}","${log.action}","${log.title.replace(/"/g, '""')}"`,
    ),
  ].join("\n");
}

export default function LogsViewer({
  initialLogs,
}: {
  initialLogs: LogEntry[];
}) {
  const [activeTab, setActiveTab] = useState<Tab>("all");

  const filtered =
    activeTab === "all"
      ? initialLogs
      : initialLogs.filter((l) => l.module === activeTab);

  const countFor = (tab: Tab) =>
    tab === "all"
      ? initialLogs.length
      : initialLogs.filter((l) => l.module === tab).length;

  const handleExport = () => {
    const blob = new Blob([toCsv(filtered)], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `logs-${activeTab}-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-pbpages px-5 py-8 text-white md:px-10 md:py-12">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-col justify-between gap-4 rounded-4xl bg-pbgray px-8 py-6 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-white">
              Activity Logs
            </h1>
            <p className="mt-0.5 text-sm text-white/40">
              {`${initialLogs.length} entries \u00B7 retained for 60 days`}
            </p>
          </div>
          <button
            onClick={handleExport}
            disabled={filtered.length === 0}
            className="inline-flex items-center gap-2 rounded-3xl bg-pbgreen px-5 py-2.5 text-sm font-medium text-black transition-colors hover:bg-pbgreen/90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-4 w-4"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
              />
            </svg>
            Export CSV
          </button>
        </div>

        {/* Tab switcher */}
        <div className="flex w-fit flex-wrap gap-1 rounded-4xl bg-pbgray p-1.5">
          {TABS.map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`flex items-center gap-1.5 rounded-3xl px-4 py-2 text-sm font-medium capitalize transition-all ${
                activeTab === tab
                  ? "bg-pbgreen text-black"
                  : "text-white/50 hover:bg-white/5 hover:text-white"
              }`}
            >
              {tab === "all" ? "All Logs" : tab}
              <span
                className={`rounded-full px-1.5 py-0.5 text-xs tabular-nums transition-colors ${
                  activeTab === tab
                    ? "bg-black/20 text-black/70"
                    : "bg-white/5 text-white/40"
                }`}
              >
                {countFor(tab)}
              </span>
            </button>
          ))}
        </div>

        {/* Log table */}
        <div className="overflow-hidden rounded-4xl border border-white/5 bg-pbgray">
          {filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 py-20 text-white/20">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-8 w-8"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                />
              </svg>
              <span className="text-sm">No logs for this module</span>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-white/5 text-left text-[11px] tracking-wider text-white/30 uppercase">
                    <th className="px-6 py-4 font-medium">Timestamp</th>
                    <th className="px-6 py-4 font-medium">Module</th>
                    <th className="px-6 py-4 font-medium">Email</th>
                    <th className="px-6 py-4 font-medium">Action</th>
                    <th className="px-6 py-4 font-medium">Title / ID</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/4 font-mono">
                  {filtered.map((log) => (
                    <tr
                      key={log._id}
                      className="transition-colors hover:bg-white/3"
                    >
                      <td className="px-6 py-3 whitespace-nowrap text-white/30">
                        {formatTs(log.timestamp)}
                      </td>
                      <td className="px-6 py-3">
                        <span
                          className={`rounded px-2 py-0.5 text-[11px] font-semibold uppercase ${MODULE_BADGE[log.module]}`}
                        >
                          {log.module}
                        </span>
                      </td>
                      <td className="px-6 py-3 text-pbgreen/80">{log.email}</td>
                      <td className="px-6 py-3">
                        <span
                          className={`font-bold ${ACTION_COLOR[log.action]}`}
                        >
                          [{log.action}]
                        </span>
                      </td>
                      <td className="px-6 py-3 text-white/70">
                        {log.title || (
                          <span className="text-white/15 italic">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
