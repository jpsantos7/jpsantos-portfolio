import { describe, expect, it } from "vitest";
import { config } from "../netlify/edge-functions/contact-rate-limit";

describe("Contact rate limit", () => {
  it("covers every URL that runs the Action: the page, its trailing-slash form and /_actions/*", () => {
    expect(config.path).toEqual(
      expect.arrayContaining(["/contact", "/contact/", "/_actions/*"]),
    );
  });
  it("limits requests per visitor within a window Netlify allows (at most 180 s)", () => {
    expect(config.rateLimit.windowLimit).toBeGreaterThan(0);
    expect(config.rateLimit.windowSize).toBeLessThanOrEqual(180);
    expect(config.rateLimit.aggregateBy).toContain("ip");
  });
});
