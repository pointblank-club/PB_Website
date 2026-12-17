import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { clientIp, rateLimit } from "@/lib/server/rateLimit";

const from = (ip: string) =>
  new Request("https://example.test/api", {
    headers: { "cf-connecting-ip": ip },
  });

describe("clientIp", () => {
  it("prefers the Cloudflare header over x-forwarded-for", () => {
    const request = new Request("https://example.test", {
      headers: {
        "cf-connecting-ip": "203.0.113.1",
        "x-forwarded-for": "203.0.113.2, 203.0.113.3",
      },
    });
    expect(clientIp(request)).toBe("203.0.113.1");
  });

  it("takes the first x-forwarded-for address", () => {
    const request = new Request("https://example.test", {
      headers: { "x-forwarded-for": "203.0.113.2, 203.0.113.3" },
    });
    expect(clientIp(request)).toBe("203.0.113.2");
  });
});

describe("rateLimit", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("allows up to the limit, then answers 429 with Retry-After", () => {
    for (let i = 0; i < 3; i++) {
      expect(rateLimit(from("198.51.100.1"), "a", 3, 60_000)).toBeNull();
    }
    const blocked = rateLimit(from("198.51.100.1"), "a", 3, 60_000);
    expect(blocked?.status).toBe(429);
    expect(blocked?.headers.get("Retry-After")).toBe("60");
  });

  it("counts each caller and bucket separately", () => {
    expect(rateLimit(from("198.51.100.2"), "b", 1, 60_000)).toBeNull();
    expect(rateLimit(from("198.51.100.3"), "b", 1, 60_000)).toBeNull();
    expect(rateLimit(from("198.51.100.2"), "c", 1, 60_000)).toBeNull();
  });

  it("starts a fresh window once the old one ends", () => {
    expect(rateLimit(from("198.51.100.4"), "d", 1, 1_000)).toBeNull();
    expect(rateLimit(from("198.51.100.4"), "d", 1, 1_000)).not.toBeNull();
    vi.advanceTimersByTime(1_000);
    expect(rateLimit(from("198.51.100.4"), "d", 1, 1_000)).toBeNull();
  });
});
