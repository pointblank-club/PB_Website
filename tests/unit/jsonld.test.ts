import { describe, expect, it } from "vitest";
import { safeJsonLd } from "@/lib/seo/jsonld";

describe("safeJsonLd", () => {
  it("cannot close the surrounding script tag", () => {
    const out = safeJsonLd({ name: "</script><script>alert(1)</script>" });
    expect(out).not.toContain("</script>");
    expect(out).not.toContain("<");
  });

  it("parses back to the original data", () => {
    const data = { name: "a < b && c > d", note: "line\u2028break" };
    expect(JSON.parse(safeJsonLd(data))).toEqual(data);
  });
});
