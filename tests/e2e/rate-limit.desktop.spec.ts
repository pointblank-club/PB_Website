import { expect, test } from "./support";

// Sends an empty body, which is rejected before any email or Linear lookup happens.
test("login requests are rate limited", async ({ request }) => {
  let last = 0;
  for (let i = 0; i < 6; i++) {
    last = (await request.post("/api/auth/login", { data: {} })).status();
  }
  expect(last).toBe(429);
});
