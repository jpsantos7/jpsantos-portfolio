import { describe, expect, it } from "vitest";
import { config } from "../netlify/edge-functions/contact-rate-limit";

describe("Contact rate limit", () => {
  it("limits every POST on the Site, whatever path form it arrives in", () => {
    expect(config.path).toBe("/*");
    expect(config.method).toEqual(["POST"]);
  });
  it("limits requests per visitor within a window Netlify allows (at most 180 s)", () => {
    expect(config.rateLimit.windowLimit).toBeGreaterThan(0);
    expect(config.rateLimit.windowSize).toBeLessThanOrEqual(180);
    expect(config.rateLimit.aggregateBy).toContain("ip");
  });
});
