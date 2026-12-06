import { describe, expect, it } from "vitest";
import { isStrayActionRequest } from "../src/utils/action-path";

const stray = (method: string, url: string) =>
  isStrayActionRequest(method, url);

describe("isStrayActionRequest", () => {
  it("lets the three exact Contact paths through", () => {
    for (const path of ["/contact", "/contact/", "/_actions/contact"]) {
      expect(stray("POST", `http://x${path}`)).toBe(false);
      expect(stray("POST", `http://x${path}?_action=contact`)).toBe(false);
    }
  });
  it("rejects other spellings of the path, which the edge rate limit does not see", () => {
    for (const path of [
      "/c%6Fntact",
      "/contact/index.html",
      "/Contact",
      "/contact//",
      "/_actions/contact/",
      "/_actions/%63ontact",
      "/contact%2F",
    ]) {
      expect(stray("POST", `http://x${path}?_action=contact`), path).toBe(true);
      expect(stray("POST", `http://x${path}`), path).toBe(true);
    }
  });
  it("rejects a GET that carries an action", () => {
    expect(stray("GET", "http://x/c%6Fntact?_action=contact")).toBe(true);
  });
  it("leaves ordinary GETs of any page alone", () => {
    for (const path of ["/", "/about/", "/contact", "/contact/index.html"])
      expect(stray("GET", `http://x${path}`), path).toBe(false);
  });
});
