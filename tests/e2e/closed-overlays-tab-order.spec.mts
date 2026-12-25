// Closed overlays fade out with opacity, which hides them from the eye but
// not from the keyboard: Tab used to land on the invisible close button of
// a panel nobody had opened. Focus is checked with real Tab presses, since
// the tab order is what a keyboard visitor gets.

import { expect, type Page, test } from "@playwright/test";
import { gotoFeed, openNewsletterDialog } from "./harness.mts";

const CLOSED_OVERLAYS = [
  ".detail-modal:not(.open)",
  ".lightbox:not(.open)",
  ".storyline-mode:not(.open)",
  ".set-of-works-mode:not(.open)",
  ".shelves-mode:not(.open)",
  ".shelf-mode:not(.open)",
  ".export-modal:not(.open)",
  ".upsell-toast:not(.show)",
  ".support-dialog:not(.open)",
].join(", ");

// Tabs until focus leaves the page or comes back to the first stop, and
// returns every stop that sits inside a closed overlay.
async function stopsInClosedOverlays(page: Page) {
  const trapped: string[] = [];
  let stops = 0;
  for (; stops < 400; stops++) {
    await page.keyboard.press("Tab");
    const stop = await page.evaluate((closed) => {
      const el = document.activeElement;
      if (!el || el === document.body) return null;
      if (el.hasAttribute("data-first-tab-stop")) return null;
      if (!document.querySelector("[data-first-tab-stop]")) {
        el.setAttribute("data-first-tab-stop", "");
      }
      const overlay = el.closest(closed);
      return {
        inside: overlay ? `${overlay.className} > ${el.className}` : "",
      };
    }, CLOSED_OVERLAYS);
    if (!stop) break;
    if (stop.inside) trapped.push(stop.inside);
  }
  return { trapped, stops };
}

test("Tab never reaches into a closed overlay on the homepage", async ({
  page,
}) => {
  await gotoFeed(page);
  // Built on first use, so it has to be opened once to be in the page.
  await openNewsletterDialog(page);
  await expect(page.locator("#newsletterEmail")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.locator("#newsletterDialog")).toHaveCSS("opacity", "0");
  // Closing refocuses the opener, which the helper appends last.
  await page.evaluate(() => {
    const start = document.createElement("div");
    start.tabIndex = -1;
    document.body.prepend(start);
    start.focus();
  });

  const { trapped, stops } = await stopsInClosedOverlays(page);
  expect(stops).toBeGreaterThan(5);
  expect(trapped).toEqual([]);
});

test("a closing dialog stays visible until its fade-out ends", async ({
  page,
}) => {
  await gotoFeed(page);
  await openNewsletterDialog(page);
  const dialog = page.locator("#newsletterDialog");
  await expect(dialog).toHaveCSS("opacity", "1");

  const duringFade = await dialog.evaluate((el) => {
    el.classList.remove("open");
    const { opacity, visibility } = getComputedStyle(el);
    return { opacity, visibility };
  });
  expect(duringFade).toEqual({ opacity: "1", visibility: "visible" });
  await expect(dialog).toHaveCSS("visibility", "hidden");
});
