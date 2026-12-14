import { describe, expect, it } from "vitest";
import { PRERENDER_HOLD_SCRIPT } from "../src/scripts/prerender-hold";

function run(prerendering: boolean) {
  const dataset: Record<string, string> = {};
  const listeners: Record<string, () => void> = {};
  const options: Record<string, unknown> = {};
  const document = {
    ...(prerendering ? { prerendering: true } : {}),
    documentElement: { dataset },
    addEventListener: (n: string, l: () => void, o?: unknown) => {
      listeners[n] = l;
      options[n] = o;
    },
  };
  new Function("document", PRERENDER_HOLD_SCRIPT)(document);
  return { dataset, listeners, options };
}

describe("prerender hold script", () => {
  it("marks html while prerendering and clears it on activation", () => {
    const r = run(true);
    expect(r.dataset["prerendering"]).toBe("");
    expect(r.options["prerenderingchange"]).toMatchObject({ once: true });
    r.listeners["prerenderingchange"]?.();
    expect(r.dataset["prerendering"]).toBeUndefined();
  });

  it("does nothing where the page is not prerendering", () => {
    const r = run(false);
    expect(r.dataset["prerendering"]).toBeUndefined();
    expect(r.listeners["prerenderingchange"]).toBeUndefined();
  });
});
