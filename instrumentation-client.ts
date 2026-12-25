const token = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN;

if (!token && process.env.NODE_ENV !== "production") {
  console.error(
    "NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN variable required by PostHog is missing or un-configured, " +
      "this causes events to be silently missed. " +
      "This error stops appearing once NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN is configured"
  );
}

if (token && typeof window !== "undefined") {
  const initPostHog = () => {
    import("posthog-js")
      .then(({ default: posthog }) => {
        posthog.init(token, {
          api_host: "/ingest",
          ui_host: "https://us.posthog.com",
          defaults: "2026-01-30",
          capture_exceptions: true,
          capture_performance: { web_vitals: true },
          debug: process.env.NODE_ENV === "development",
        });
      })
      .catch(() => {});
  };

  if ("requestIdleCallback" in window) {
    window.requestIdleCallback(initPostHog, { timeout: 3000 });
  } else {
    window.setTimeout(initPostHog, 1500);
  }
}
