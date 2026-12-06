import { describe, expect, it } from "vitest";
import {
  cardForPage,
  HOME_CARD,
  ogAlt,
  ogCards,
  ogImageUrl,
  ogSlug,
  SECONDARY_SUBTITLE,
} from "../src/utils/og-card";
import { BRAND, PERSON_NAME, pageTitle, ROLE } from "../src/utils/seo";

describe("cardForPage", () => {
  it("Home is the name and title", () => {
    expect(cardForPage({ title: "x", home: true })).toEqual({
      headline: "João Santos",
      subtitle: "Design Engineer",
    });
  });
  it("a secondary page is its name and the Site line", () => {
    expect(cardForPage({ title: "About" })).toEqual({
      headline: "About",
      subtitle: "JP Santos — Design Engineer",
    });
    expect(SECONDARY_SUBTITLE).toBe("JP Santos — Design Engineer");
  });
  it("a Case study passes its Outcome as the subtitle", () => {
    expect(
      cardForPage({ title: "A study", ogSubtitle: "The outcome." }),
    ).toEqual({ headline: "A study", subtitle: "The outcome." });
  });
  it("ogHeadline wins over a title that carries an error prefix", () => {
    expect(
      cardForPage({ title: "Error: Contact", ogHeadline: "Contact" }).headline,
    ).toBe("Contact");
  });
  it("noindex pages (404, message sent) reuse the Home card", () => {
    expect(cardForPage({ title: "Not found", noindex: true })).toEqual(
      HOME_CARD,
    );
  });
});

describe("ogAlt", () => {
  it("is `<headline>: <subtitle>`", () => {
    expect(ogAlt({ headline: "A", subtitle: "B" })).toBe("A: B");
  });
});

describe("ogSlug and ogImageUrl", () => {
  it("maps a pathname to a card slug; noindex pages share Home's", () => {
    expect(ogSlug("/")).toBe("home");
    expect(ogSlug("/about/")).toBe("about");
    expect(ogSlug("/about.html")).toBe("about");
    expect(ogSlug("/work/some-slug.html")).toBe("work/some-slug");
    expect(ogSlug("/index.html")).toBe("home");
    expect(ogSlug("/work/some-slug")).toBe("work/some-slug");
    expect(ogSlug("/contact/sent/", { noindex: true })).toBe("home");
  });
  it("is an absolute URL on the canonical origin", () => {
    expect(ogImageUrl("work/x")).toBe("https://jpsantos.eu/og/work/x.png");
  });
});

describe("brand strings", () => {
  it("come from one place", () => {
    expect(BRAND).toBe("JP Santos");
    expect(ROLE).toBe("Design Engineer");
    expect(PERSON_NAME).toBe("João Santos");
    expect(SECONDARY_SUBTITLE).toBe(`${BRAND} — ${ROLE}`);
    expect(HOME_CARD).toEqual({ headline: PERSON_NAME, subtitle: ROLE });
    expect(pageTitle("x", { home: true })).toBe(`${BRAND} — ${ROLE}`);
  });
});

describe("ogCards", () => {
  it("takes its page keys from the names it is given", () => {
    const cards = ogCards({ work: "W", imprint: "I" } as never, []);
    expect(cards.map((c) => c.slug)).toEqual(["home", "work", "imprint"]);
  });

  it("lists Home, the named pages and one card per Case study", () => {
    const cards = ogCards(
      { work: "Work", about: "About", contact: "Contact", privacy: "Privacy" },
      [{ id: "s1", data: { title: "T1", outcome: "O1" } }],
    );
    expect(cards.map((c) => c.slug)).toEqual([
      "home",
      "work",
      "about",
      "contact",
      "privacy",
      "work/s1",
    ]);
    expect(cards.at(-1)?.card).toEqual({ headline: "T1", subtitle: "O1" });
    expect(cards[1]?.card.subtitle).toBe(SECONDARY_SUBTITLE);
  });
});
