import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { publishedCaseStudies } from "../src/utils/case-studies";

const dir = join(import.meta.dirname, "../src/content/case-studies");

const entries = readdirSync(dir)
  .filter((f) => f.endsWith(".md"))
  .map((f) => {
    const front = readFileSync(join(dir, f), "utf8").split("---")[1] ?? "";
    const line = (key: string) =>
      new RegExp(`^${key}: (.+)$`, "m").exec(front)?.[1];
    return {
      id: f.replace(/\.md$/, ""),
      data: {
        order: Number(line("order")),
        draft: line("draft") === "true",
        disclosure: line("disclosure"),
        hasClient: /^client:/m.test(front),
      },
    };
  });

describe("launch Case study order (decision 056)", () => {
  it("orders BION, Santander engagement, Portal, Email builder", () => {
    const ids = publishedCaseStudies(entries, { production: false }).map(
      (e) => e.id,
    );
    expect(ids).toEqual([
      "bion-access",
      "account-opening",
      "portal-design-system",
      "email-builder",
    ]);
  });

  it("keeps the parked Email builder out of production (ticket 065)", () => {
    const ids = publishedCaseStudies(entries, { production: true }).map(
      (e) => e.id,
    );
    expect(ids).toEqual([
      "bion-access",
      "account-opening",
      "portal-design-system",
    ]);
  });

  it("gives every entry its own order", () => {
    const orders = entries.map((e) => e.data.order);
    expect(new Set(orders).size).toBe(orders.length);
  });

  it("keeps the Portal entry anonymised, with no client", () => {
    const portal = entries.find((e) => e.id === "portal-design-system");
    expect(portal?.data.disclosure).toBe("anonymised");
    expect(portal?.data.hasClient).toBe(false);
  });
});
