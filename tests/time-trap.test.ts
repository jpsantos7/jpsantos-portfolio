import { describe, expect, it } from "vitest";
import {
  MAX_AGE_MS,
  MIN_FILL_MS,
  signTimeTrap,
  verifyTimeTrap,
} from "../src/utils/time-trap";

const secret = "test-secret-not-real";

describe("time trap", () => {
  it("is fast when the token is younger than the minimum", async () => {
    const token = await signTimeTrap(secret, 1_000_000);
    expect(
      await verifyTimeTrap(token, secret, 1_000_000 + MIN_FILL_MS - 1),
    ).toBe("too-fast");
  });
  it("is ok once the minimum has passed", async () => {
    const token = await signTimeTrap(secret, 1_000_000);
    expect(await verifyTimeTrap(token, secret, 1_000_000 + MIN_FILL_MS)).toBe(
      "ok",
    );
  });
  it("is invalid for missing, malformed, tampered or wrongly signed tokens", async () => {
    const token = await signTimeTrap(secret, 1_000_000);
    const [, sig] = token.split(".");
    for (const bad of [
      null,
      "",
      "abc",
      "1.2.3",
      `1000.${sig}`,
      await signTimeTrap("other-secret", 1_000_000),
    ]) {
      expect(await verifyTimeTrap(bad, secret, 2_000_000)).toBe("invalid");
    }
  });
  it("is invalid for a timestamp in the future", async () => {
    const token = await signTimeTrap(secret, 5_000_000);
    expect(await verifyTimeTrap(token, secret, 1_000_000)).toBe("invalid");
  });
  it("is expired once the token is older than the maximum age (still delivered, flagged)", async () => {
    const token = await signTimeTrap(secret, 1_000_000);
    expect(await verifyTimeTrap(token, secret, 1_000_000 + MAX_AGE_MS)).toBe(
      "ok",
    );
    expect(
      await verifyTimeTrap(token, secret, 1_000_000 + MAX_AGE_MS + 1),
    ).toBe("expired");
  });
});
