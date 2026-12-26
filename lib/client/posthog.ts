import type { PostHog } from "posthog-js";

let posthogPromise: Promise<PostHog | null> | null = null;
let posthogInstance: PostHog | null = null;

export function loadPostHog(): Promise<PostHog | null> {
  const token = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN;
  if (!token || typeof window === "undefined") {
    return Promise.resolve(null);
  }

  if (!posthogPromise) {
    posthogPromise = import("posthog-js")
      .then(({ default: posthog }) => {
        posthog.init(token, {
          api_host: "/ingest",
          ui_host: "https://us.posthog.com",
          defaults: "2026-01-30",
          capture_exceptions: true,
          capture_performance: { web_vitals: true },
          debug: process.env.NODE_ENV === "development",
        });
        posthogInstance = posthog;
        return posthog;
      })
      .catch(() => {
        posthogPromise = null;
        return null;
      });
  }

  return posthogPromise;
}

export function resetPostHog(): void {
  posthogInstance?.reset();
}
