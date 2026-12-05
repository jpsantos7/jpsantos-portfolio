import { describe, expect, it } from "vitest";
import { capabilityStudy } from "../src/utils/capability-study";

const published = [{ id: "a" }, { id: "b" }];

describe("capabilityStudy", () => {
  it("returns the mapped published study", () => {
    expect(capabilityStudy({ id: "x", study: "b" }, published)).toBe(
      published[1],
    );
  });

  it("returns null for a capability with no study", () => {
    expect(capabilityStudy({ id: "ai" }, published)).toBeNull();
  });

  it("throws, naming the capability and the slug, when the study is not published", () => {
    expect(() =>
      capabilityStudy({ id: "accessibility", study: "draft-one" }, published),
    ).toThrow(/"accessibility".*"draft-one"/);
  });
});
