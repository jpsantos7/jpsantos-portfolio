import { describe, expect, it } from "vitest";
import { speculationRules } from "../src/utils/speculation-rules";

type Condition =
  | { href_matches: string }
  | { selector_matches: string }
  | { not: Condition }
  | { and: Condition[] };

const ORIGIN = "https://jpsantos.eu";

// Mirrors how a browser reads the rule for a plain link (no rel): href_matches is a
// URLPattern against the link's URL, relative to the page; selector_matches is false.
const evaluate = (c: Condition, path: string): boolean => {
  if ("and" in c) return c.and.every((x) => evaluate(x, path));
  if ("not" in c) return !evaluate(c.not, path);
  if ("selector_matches" in c) return false;
  return new URLPattern(c.href_matches, ORIGIN).test(ORIGIN + path);
};

const prerenders = (path: string) =>
  evaluate(speculationRules.prerender[0]!.where as Condition, path);

describe("speculation rules", () => {
  it("prerender on moderate eagerness only", () => {
    expect(speculationRules.prerender).toHaveLength(1);
    expect(speculationRules.prerender[0]?.eagerness).toBe("moderate");
  });

  it.each(["/", "/work", "/work/account-opening", "/about", "/privacy"])(
    "prerenders %s",
    (path) => {
      expect(prerenders(path)).toBe(true);
    },
  );

  it.each(["/contact", "/contact/sent", "/joao-santos-cv.pdf", "/og/x.png"])(
    "never prerenders %s",
    (path) => {
      expect(prerenders(path)).toBe(false);
    },
  );
});
