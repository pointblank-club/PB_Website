import jwt from "jsonwebtoken";
import { NextResponse } from "next/server";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { requireAdmin } from "@/lib/server/session";

const SECRET = "test-secret";

beforeAll(() => {
  vi.stubEnv("SESSION_SECRET", SECRET);
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});

function request(init: { method?: string; origin?: string; token?: string }) {
  const headers = new Headers({ host: "www.pointblank.club" });
  if (init.origin) headers.set("origin", init.origin);
  if (init.token) headers.set("cookie", `session=${init.token}`);
  return new Request("https://www.pointblank.club/api/members", {
    method: init.method ?? "POST",
    headers,
  });
}

const signed = (secret = SECRET) =>
  jwt.sign({ email: "admin@example.com" }, secret);

describe("requireAdmin", () => {
  it("accepts a signed session from this site", async () => {
    const user = await requireAdmin(
      request({ origin: "https://www.pointblank.club", token: signed() }),
    );
    expect(user).not.toBeInstanceOf(NextResponse);
    expect(user).toMatchObject({ email: "admin@example.com" });
  });

  it("refuses a request from another site, even with a valid session", async () => {
    const res = await requireAdmin(
      request({ origin: "https://evil.example", token: signed() }),
    );
    expect(res).toBeInstanceOf(NextResponse);
    expect((res as NextResponse).status).toBe(403);
  });

  it("refuses a missing session", async () => {
    const res = await requireAdmin(request({}));
    expect((res as NextResponse).status).toBe(401);
  });

  it("refuses a session signed with another secret", async () => {
    const res = await requireAdmin(request({ token: signed("other") }));
    expect((res as NextResponse).status).toBe(401);
  });
});
