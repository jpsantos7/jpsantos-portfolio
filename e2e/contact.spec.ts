import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { contactPorts } from "../scripts/preview-port.mjs";

// Contact is on demand, so it runs against `astro dev` (see playwright.config.ts) and a stub
// of Resend that records what would have been sent. Each test marks its message with a unique
// token and finds it in the stub.
const { dev, stub } = contactPorts();
const stubUrl = `http://localhost:${stub}/sent`;
const MIN_FILL_MS = 3000;

interface Sent {
  from: string;
  to: string[];
  reply_to: string;
  subject: string;
  text: string;
  authorization: string;
}

async function sentWith(marker: string): Promise<Sent[]> {
  const all = (await (await fetch(stubUrl)).json()) as Sent[];
  return all.filter((m) => m.text.includes(marker));
}

async function fill(
  page: Page,
  values: { name?: string; email?: string; message?: string },
) {
  for (const [key, value] of Object.entries(values))
    await page.locator(`[name="${key}"]`).fill(value);
}

for (const js of [true, false]) {
  test.describe(`Contact form, JavaScript ${js ? "on" : "off"}`, () => {
    test.use({ baseURL: `http://localhost:${dev}`, javaScriptEnabled: js });

    test("the form is novalidate, with required fields and autocomplete", async ({
      page,
    }) => {
      await page.goto("/contact");
      await expect(page.locator("form")).toHaveAttribute("novalidate", "");
      for (const [name, autocomplete] of [
        ["name", "name"],
        ["email", "email"],
        ["message", "off"],
      ] as const) {
        const field = page.locator(`[name="${name}"]`);
        await expect(field).toHaveAttribute("required", "");
        await expect(field).toHaveAttribute("autocomplete", autocomplete);
      }
      await expect(page.locator('main a[href="/privacy"]')).toHaveCount(1);
    });

    test("the honeypot is hidden from everyone, assistive tech included", async ({
      page,
    }) => {
      await page.goto("/contact");
      const trap = page.locator('[name="homepage"]');
      await expect(trap).toHaveAttribute("autocomplete", "off");
      await expect(trap).toBeHidden();
      await expect(
        page.getByRole("textbox", { name: /homepage/i }),
      ).toHaveCount(0);
      expect(await page.locator("body").ariaSnapshot()).not.toContain(
        "homepage",
      );
    });

    test("an empty submit re-renders with a summary first, field messages and an Error: title", async ({
      page,
    }) => {
      await page.goto("/contact");
      const response = await Promise.all([
        page.waitForResponse((r) => r.request().method() === "POST"),
        page.locator('button[type="submit"]').click(),
      ]).then(([r]) => r);
      expect(response.status()).toBe(200);
      await expect(page).toHaveTitle(/^Error: /);
      const summary = page.locator("main section").first();
      await expect(summary.getByRole("heading", { level: 2 })).toBeVisible();
      await expect(summary.getByRole("link")).toHaveCount(3);
      // The summary comes before the h1 and the form.
      const order = await page.evaluate(() => {
        const top = (s: string) =>
          document.querySelector(s)?.getBoundingClientRect().top ?? -1;
        return [top(".contact-summary"), top("h1"), top("form")];
      });
      expect([...order].sort((a, b) => a - b)).toEqual(order);
      for (const name of ["name", "email", "message"]) {
        const field = page.locator(`#contact-${name}`);
        await expect(field).toHaveAttribute("aria-invalid", "true");
        const describedBy = await field.getAttribute("aria-describedby");
        await expect(page.locator(`#${describedBy}`)).toBeVisible();
        await expect(summary.locator(`a[href="#contact-${name}"]`)).toHaveCount(
          1,
        );
      }
      await expect(page.locator("h1")).toHaveCount(1);
    });

    for (const field of ["name", "email", "message"] as const) {
      test(`a missing ${field} is the only error, and the rest is kept`, async ({
        page,
      }) => {
        await page.goto("/contact");
        const values = {
          name: "Ada",
          email: "ada@example.com",
          message: "Keep me",
        };
        await fill(page, { ...values, [field]: "" });
        await page.locator('button[type="submit"]').click();
        await expect(page).toHaveTitle(/^Error: /);
        await expect(page.locator(".contact-summary a")).toHaveCount(1);
        await expect(page.locator(`#contact-${field}`)).toHaveAttribute(
          "aria-invalid",
          "true",
        );
        for (const [key, value] of Object.entries(values))
          if (key !== field)
            await expect(page.locator(`#contact-${key}`)).toHaveValue(value);
      });
    }

    test("an invalid email is an error and keeps what was typed", async ({
      page,
    }) => {
      await page.goto("/contact");
      await fill(page, { name: "Ada", email: "not-an-email", message: "Hi" });
      await page.locator('button[type="submit"]').click();
      await expect(page).toHaveTitle(/^Error: /);
      await expect(page.locator("#contact-email")).toHaveValue("not-an-email");
      await expect(page.locator("#contact-email")).toHaveAttribute(
        "aria-invalid",
        "true",
      );
    });

    test("success: 303 to the noindex sent page, mail to the Public address with Reply-To the visitor", async ({
      page,
    }, testInfo) => {
      const marker = `ok-${testInfo.project.name}-${js}-${Date.now()}`;
      await page.goto("/contact");
      await fill(page, {
        name: "Ada",
        email: "ada@example.com",
        message: marker,
      });
      // Past the time trap, so the message is not flagged.
      await page.waitForTimeout(MIN_FILL_MS + 200);
      const [post] = await Promise.all([
        page.waitForResponse((r) => r.request().method() === "POST"),
        page.locator('button[type="submit"]').click(),
      ]);
      expect(post.status()).toBe(303);
      await page.waitForURL("**/contact/sent");
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
        "content",
        "noindex",
      );
      const [mail] = await sentWith(marker);
      expect(mail?.to).toEqual(["public@e2e.test"]);
      expect(mail?.from).toBe("from@e2e.test");
      expect(mail?.reply_to).toBe("ada@example.com");
      expect(mail?.authorization).toBe("Bearer re_e2e_not_a_real_key");
      expect(mail?.subject).not.toContain("[Possible spam]");
    });

    test("time trap: too fast is delivered with the subject flagged", async ({
      page,
    }, testInfo) => {
      const marker = `fast-${testInfo.project.name}-${js}-${Date.now()}`;
      await page.goto("/contact");
      await fill(page, {
        name: "Bot",
        email: "bot@example.com",
        message: marker,
      });
      await page.locator('button[type="submit"]').click();
      await page.waitForURL("**/contact/sent");
      const [mail] = await sentWith(marker);
      expect(mail?.subject).toContain("[Possible spam]");
    });

    test("time trap: a forged token is delivered, flagged", async ({
      page,
    }, testInfo) => {
      const marker = `forged-${testInfo.project.name}-${js}-${Date.now()}`;
      await page.goto("/contact");
      await page
        .locator('[name="t"]')
        .evaluate((el: HTMLInputElement) => (el.value = "1." + "0".repeat(64)));
      await fill(page, {
        name: "Bot",
        email: "bot@example.com",
        message: marker,
      });
      await page.waitForTimeout(MIN_FILL_MS + 200);
      await page.locator('button[type="submit"]').click();
      await page.waitForURL("**/contact/sent");
      expect((await sentWith(marker))[0]?.subject).toContain("[Possible spam]");
    });

    test("honeypot filled: dropped, yet the visitor sees success", async ({
      page,
    }, testInfo) => {
      const marker = `honey-${testInfo.project.name}-${js}-${Date.now()}`;
      await page.goto("/contact");
      await fill(page, {
        name: "Bot",
        email: "bot@example.com",
        message: marker,
      });
      await page
        .locator('[name="homepage"]')
        .evaluate((el: HTMLInputElement) => (el.value = "http://spam.test"));
      await page.locator('button[type="submit"]').click();
      await page.waitForURL("**/contact/sent");
      expect(await sentWith(marker)).toHaveLength(0);
    });

    for (const [flag, label] of [
      ["FORCE_FAIL", "a send failure"],
      ["FORCE_CAP", "the sender's cap"],
    ] as const) {
      test(`${label}: re-renders with the text kept and the Public address`, async ({
        page,
      }, testInfo) => {
        const marker = `${flag}-${testInfo.project.name}-${js}`;
        await page.goto("/contact");
        await fill(page, {
          name: "Ada",
          email: "ada@example.com",
          message: marker,
        });
        await page.locator('button[type="submit"]').click();
        await expect(page).toHaveTitle(/^Error: /);
        await expect(page.locator("#contact-message")).toHaveValue(marker);
        await expect(
          page.locator('a[href="mailto:public@e2e.test"]'),
        ).toBeVisible();
        expect(await sentWith(marker)).toHaveLength(0);
      });
    }

    test("the response carries its own security headers", async ({
      request,
    }) => {
      const response = await request.get("/contact");
      const headers = response.headers();
      expect(headers["content-security-policy"]).toContain(
        "form-action 'self'",
      );
      expect(headers["x-content-type-options"]).toBe("nosniff");
      expect(headers["referrer-policy"]).toBeTruthy();
    });
  });
}

test.describe("Contact form pages", () => {
  test.use({ baseURL: `http://localhost:${dev}` });

  test("no console errors under the CSP, and the form works with its CSS", async ({
    page,
  }) => {
    const problems: string[] = [];
    page.on("console", (m) => {
      if (m.type() === "error") problems.push(m.text());
    });
    page.on("pageerror", (e) => problems.push(e.message));
    await page.goto("/contact");
    await page.locator('button[type="submit"]').click();
    await expect(page).toHaveTitle(/^Error: /);
    expect(problems).toEqual([]);
  });

  test("a bare or JSON POST is answered with the page or a 4xx, never a 500", async ({
    request,
  }) => {
    for (const url of ["/contact", "/contact?_action=contact"]) {
      for (const options of [{}, { data: { name: "x" } }]) {
        const response = await request.post(url, options);
        // Astro may refuse a body it cannot read (4xx); the page must not crash (5xx).
        expect(
          response.status(),
          `${url} ${JSON.stringify(options)}`,
        ).toBeLessThan(500);
        if (response.ok()) expect(await response.text()).toContain("<form");
      }
    }
    // The Action itself (not the page) also takes a form POST at /_actions/contact.
    const direct = await request.post("/_actions/contact", {
      form: { name: "", email: "", message: "" },
    });
    expect(direct.status()).toBeLessThan(500);
  });

  test("an Action error (wrong content type) re-renders the not-sent notice with status 200", async ({
    request,
  }) => {
    const response = await request.post("/contact?_action=contact", {
      headers: { "Content-Type": "text/plain" },
      data: "name=x",
    });
    expect(response.status()).toBe(200);
    expect(await response.text()).toContain("Your message was not sent");
  });

  test("an Action error (body over the size limit) re-renders the not-sent notice with status 200", async ({
    request,
  }) => {
    const response = await request.post("/contact?_action=contact", {
      form: { name: "x", email: "x@example.com", message: "a".repeat(1.5e6) },
    });
    expect(response.status()).toBe(200);
    expect(await response.text()).toContain("Your message was not sent");
  });

  test("a spelling of the path that skips the rate limit is a 404 and sends nothing", async ({
    request,
  }, testInfo) => {
    const marker = `stray-${testInfo.project.name}`;
    const form = { name: "Ada", email: "ada@example.com", message: marker };
    for (const path of [
      "/c%6Fntact?_action=contact",
      "/contact/index.html?_action=contact",
      "/contact/index.html",
      "/_actions/%63ontact",
    ]) {
      const response = await request.post(path, { form });
      expect(response.status(), path).toBe(404);
    }
    expect(await sentWith(marker)).toHaveLength(0);
    // A GET of the page by its exact path is untouched, and a GET of another page too.
    expect((await request.get("/contact")).status()).toBe(200);
    expect((await request.get("/about")).status()).toBe(200);
  });

  test("the summary links have different texts (WCAG 2.4.4)", async ({
    page,
  }) => {
    await page.goto("/contact");
    await page.locator('button[type="submit"]').click();
    const texts = await page.locator(".contact-summary a").allTextContents();
    expect(texts).toHaveLength(3);
    expect(new Set(texts).size).toBe(3);
  });

  test("an invalid field has a thicker start border than a valid one", async ({
    page,
  }) => {
    await page.goto("/contact");
    await fill(page, { name: "Ada", email: "ada@example.com" });
    await page.locator('button[type="submit"]').click();
    const width = (id: string) =>
      page
        .locator(id)
        .evaluate((el) =>
          parseFloat(getComputedStyle(el).borderInlineStartWidth),
        );
    const invalid = await width("#contact-message");
    expect(invalid).toBeGreaterThan(1);
    expect(await width("#contact-name")).toBe(1);
  });

  // A summary link jumps to a field. Its whole group (label, error, input) must land below the
  // sticky header, or at the top of the viewport where the header is not sticky (short
  // viewport, e.g. 400% zoom at 320x256).
  for (const size of [
    { width: 320, height: 700 },
    { width: 320, height: 256 },
    { width: 360, height: 640 },
    { width: 1280, height: 720 },
  ]) {
    for (const field of ["name", "email", "message"]) {
      test(`a summary link lands the ${field} group below the header at ${size.width}x${size.height}`, async ({
        page,
      }) => {
        await page.setViewportSize(size);
        await page.goto("/contact");
        await page.locator('button[type="submit"]').click();
        await page
          .locator(`.contact-summary a[href="#contact-${field}"]`)
          .click();
        await expect(page.locator(`#contact-${field}`)).toBeFocused();
        const tops = await page.evaluate((id) => {
          const header = document.querySelector("header");
          const sticky =
            header !== null && getComputedStyle(header).position === "sticky";
          const top = (selector: string) =>
            document.querySelector(selector)?.getBoundingClientRect().top ??
            NaN;
          return {
            limit: sticky ? (header?.getBoundingClientRect().bottom ?? 0) : 0,
            label: top(`label[for="${id}"]`),
            error: top(`#${id}-error`),
            input: top(`#${id}`),
          };
        }, `contact-${field}`);
        expect(tops.label).toBeGreaterThanOrEqual(tops.limit);
        expect(tops.error).toBeGreaterThanOrEqual(tops.limit);
        expect(tops.input).toBeGreaterThanOrEqual(tops.limit);
      });
    }
  }

  test("axe: the form and its error state", async ({ page, browserName }) => {
    test.skip(browserName !== "chromium", "axe scan runs on Chromium only");
    for (const submit of [false, true]) {
      await page.goto("/contact");
      if (submit) await page.locator('button[type="submit"]').click();
      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
        .analyze();
      expect(results.violations).toEqual([]);
    }
  });
});
