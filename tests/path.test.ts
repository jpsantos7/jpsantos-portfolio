import { describe, expect, it } from "vitest";
import { normalPath } from "../src/utils/path";

describe("normalPath", () => {
  it("is slashless and without .html or index.html, Home is /", () => {
    expect(normalPath("/")).toBe("/");
    expect(normalPath("/index.html")).toBe("/");
    expect(normalPath("/about")).toBe("/about");
    expect(normalPath("/about/")).toBe("/about");
    expect(normalPath("/about.html")).toBe("/about");
    expect(normalPath("/about/index.html")).toBe("/about");
    expect(normalPath("/work/some-slug.html")).toBe("/work/some-slug");
    expect(normalPath("/contact/sent.html")).toBe("/contact/sent");
  });
  it("only drops a whole .html extension at the end", () => {
    expect(normalPath("/html")).toBe("/html");
    expect(normalPath("/a.html/b")).toBe("/a.html/b");
  });
});
