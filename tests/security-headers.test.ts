import { describe, expect, it } from "vitest";
import { securityHeaders } from "../src/utils/security-headers";

describe("securityHeaders", () => {
  const headers = securityHeaders({ scriptHashes: ["sha256-abc="] });
  const csp = headers["Content-Security-Policy"] ?? "";

  it("restricts form targets to this origin", () => {
    expect(csp).toContain("form-action 'self'");
  });
  it("allows only this origin and the given inline script hashes to run scripts", () => {
    expect(csp).toContain("script-src 'self' 'sha256-abc='");
    expect(csp).not.toMatch(/script-src[^;]*unsafe-inline/);
  });
  it("blocks framing, plugins and a rewritten base", () => {
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("base-uri 'self'");
  });
  it("sets the other headers and keeps form responses out of caches", () => {
    expect(headers["X-Content-Type-Options"]).toBe("nosniff");
    expect(headers["Referrer-Policy"]).toBe("strict-origin-when-cross-origin");
    expect(headers["Cache-Control"]).toBe("no-store");
  });

  it("sends X-Robots-Tag: noindex only when asked (non-production deploys)", () => {
    expect(headers["X-Robots-Tag"]).toBeUndefined();
    expect(
      securityHeaders({ scriptHashes: [], noindex: true })["X-Robots-Tag"],
    ).toBe("noindex");
  });
});
