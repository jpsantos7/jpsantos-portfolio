import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { describe, expect, it } from "vitest";
import Header from "../src/components/Header.astro";
import { ariaCurrent } from "../src/utils/nav";

describe("ariaCurrent", () => {
  it("returns page for the exact page, ignoring trailing slashes, .html and index.html", () => {
    expect(ariaCurrent("/about/", "/about")).toBe("page");
    expect(ariaCurrent("/about", "/about")).toBe("page");
    expect(ariaCurrent("/about/index.html", "/about")).toBe("page");
    expect(ariaCurrent("/about.html", "/about")).toBe("page");
  });

  it("returns true for a page inside the link's section", () => {
    expect(ariaCurrent("/work/some-slug", "/work")).toBe("true");
    expect(ariaCurrent("/work/some-slug.html", "/work")).toBe("true");
    expect(ariaCurrent("/work/some-slug/", "/work")).toBe("true");
    expect(ariaCurrent("/contact/sent", "/contact")).toBe("true");
  });

  it("returns undefined when the link is not the page or its section", () => {
    expect(ariaCurrent("/workshop", "/work")).toBeUndefined();
    expect(ariaCurrent("/about-us", "/about")).toBeUndefined();
    expect(ariaCurrent("/about", "/work")).toBeUndefined();
    expect(ariaCurrent("/", "/work")).toBeUndefined();
    expect(ariaCurrent("/work", "/")).toBeUndefined();
    expect(ariaCurrent("/work/some-slug", "/")).toBeUndefined();
  });
});

describe("Header nav", () => {
  const render = async (path: string) =>
    (await AstroContainer.create()).renderToString(Header, {
      request: new Request(`https://jpsantos.eu${path}`),
    });

  it("marks only the current page's link with aria-current", async () => {
    const html = await render("/about.html");
    expect(html.match(/aria-current="page"/g)).toHaveLength(1);
    expect(html).toMatch(/<a href="\/about"[^>]*aria-current="page"/);
  });

  it("marks Work as the current section on a Case study and Contact on its sent page", async () => {
    const work = await render("/work/some-slug.html");
    expect(work).toMatch(/<a href="\/work"[^>]*aria-current="true"/);
    expect(work.match(/aria-current/g)).toHaveLength(1);
    expect(await render("/contact/sent.html")).toMatch(
      /<a href="\/contact"[^>]*aria-current="true"/,
    );
  });

  it("marks nothing on Home or an unknown page", async () => {
    expect(await render("/")).not.toContain("aria-current");
    expect(await render("/404.html")).not.toContain("aria-current");
  });
});
