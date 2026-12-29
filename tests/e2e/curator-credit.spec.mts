// An outside curator is credited by name on the storyline intro page and
// under a caption in the detail panel. Anything without a curator renders
// exactly as before.

import type { Page } from "@playwright/test";
import { expect, test } from "@playwright/test";
import {
  fixtureStoryline,
  ITEMS,
  STORYLINES,
  stubBackend,
} from "./harness.mts";

const TEST_CURATOR = "Test Curator";
const HTML_NAME = `<b>Test Curator</b> & "Co"`;

interface FixtureItem {
  id: string | number;
  source?: string;
  caption_tea?: string;
  tea_voice_sources?: unknown[];
}

const STORYLINE = fixtureStoryline();
const FIXTURE_ITEMS = ITEMS as FixtureItem[];
const CAPTIONED = (FIXTURE_ITEMS.find(
  (i) => i.caption_tea && i.tea_voice_sources?.length,
) ?? FIXTURE_ITEMS.find((i) => i.caption_tea)) as FixtureItem & {
  caption_tea: string;
};

async function openStoryline(page: Page, overrides: Record<string, unknown>) {
  const storylines = (STORYLINES as { id: string }[]).map((s) =>
    s.id === STORYLINE.id ? { ...s, ...overrides } : s,
  );
  await stubBackend(page, { storylines });
  await page.goto(`/s/${encodeURIComponent(STORYLINE.id)}`);
  await page.waitForSelector("#storylineMode.open");
  return page.locator("#storylineMode .storyline-intro-page");
}

async function openDetail(page: Page, overrides: Record<string, unknown>) {
  const items = FIXTURE_ITEMS.map((i) =>
    i === CAPTIONED ? { ...i, ...overrides } : i,
  );
  await stubBackend(page, { items });
  await page.goto(
    `/v/${encodeURIComponent(`${CAPTIONED.source || "met"}-${CAPTIONED.id}`)}`,
  );
  const box = page.locator("#detailModal.open .fact-box").first();
  await expect(box).toContainText(CAPTIONED.caption_tea.slice(0, 20));
  return box;
}

function usePortuguese(page: Page) {
  return page.addInitScript(() => {
    localStorage.setItem("tranquilo:locale", "pt-BR");
  });
}

test.describe("a storyline's intro page", () => {
  test("credits its curator between the title and the intro", async ({
    page,
  }) => {
    const intro = await openStoryline(page, { curated_by: TEST_CURATOR });
    const credit = intro.locator(".storyline-intro-credit");
    await expect(credit).toHaveText(`Curated by ${TEST_CURATOR}`);
    const order = await intro.evaluate((el) =>
      [...el.children].map((c) => c.className),
    );
    const at = order.indexOf("storyline-intro-credit");
    expect(order[at - 1]).toBe("storyline-intro-title");
    expect(order[at + 1]).toBe("storyline-intro-caption");
    await expect(intro.locator("[data-ai-disclosure]")).toHaveCount(1);
  });

  test("looks as before with no curator", async ({ page }) => {
    const intro = await openStoryline(page, {});
    await expect(intro.locator(".storyline-intro-credit")).toHaveCount(0);
    await expect(intro.locator("[data-ai-disclosure]")).toHaveCount(1);
  });

  test("shows a name with HTML characters as plain text", async ({ page }) => {
    const intro = await openStoryline(page, { curated_by: HTML_NAME });
    const credit = intro.locator(".storyline-intro-credit");
    await expect(credit).toHaveText(`Curated by ${HTML_NAME}`);
    await expect(credit.locator("b")).toHaveCount(0);
  });

  test("drops the AI note when the curator wrote it without AI", async ({
    page,
  }) => {
    const intro = await openStoryline(page, {
      curated_by: TEST_CURATOR,
      ai_drafted: false,
    });
    await expect(intro.locator(".storyline-intro-credit")).toBeVisible();
    await expect(intro.locator("[data-ai-disclosure]")).toHaveCount(0);
  });

  test("puts the credit on the intro page only", async ({ page }) => {
    await openStoryline(page, { curated_by: TEST_CURATOR });
    await expect(
      page.locator("#storylineTrack .storyline-intro-credit"),
    ).toHaveCount(1);
    await expect(
      page.locator("#storylineTrack .storyline-chapter-page"),
    ).not.toHaveCount(0);
    await expect(
      page.locator(
        "#storylineTrack .storyline-chapter-page .storyline-intro-credit",
      ),
    ).toHaveCount(0);
  });

  test("says Curadoria de in Portuguese, name untouched", async ({ page }) => {
    await usePortuguese(page);
    const intro = await openStoryline(page, { curated_by: TEST_CURATOR });
    await expect(intro.locator(".storyline-intro-credit")).toHaveText(
      `Curadoria de ${TEST_CURATOR}`,
    );
  });
});

test.describe("a caption in the artwork's details", () => {
  test("credits its curator under the caption, above the sources", async ({
    page,
  }) => {
    const box = await openDetail(page, { caption_curated_by: TEST_CURATOR });
    await expect(box.locator(".fact-credit")).toHaveText(
      `Caption by ${TEST_CURATOR}`,
    );
    const order = await box.evaluate((el) =>
      [...el.children].map((c) => c.className || c.tagName),
    );
    const at = order.indexOf("fact-credit");
    expect(order[at - 1]).toBe("P");
    if (CAPTIONED.tea_voice_sources?.length) {
      expect(order[at + 1]).toBe("tea-sources");
    }
    await expect(box.locator("[data-ai-disclosure]")).toHaveCount(1);
  });

  test("looks as before with no curator", async ({ page }) => {
    const box = await openDetail(page, {});
    await expect(box.locator(".fact-credit")).toHaveCount(0);
    await expect(box.locator("[data-ai-disclosure]")).toHaveCount(1);
  });

  test("shows a name with HTML characters as plain text", async ({ page }) => {
    const box = await openDetail(page, { caption_curated_by: HTML_NAME });
    const credit = box.locator(".fact-credit");
    await expect(credit).toHaveText(`Caption by ${HTML_NAME}`);
    await expect(credit.locator("b")).toHaveCount(0);
  });

  test("drops the AI note when the curator wrote it without AI", async ({
    page,
  }) => {
    const box = await openDetail(page, {
      caption_curated_by: TEST_CURATOR,
      caption_ai_drafted: false,
    });
    await expect(box.locator(".fact-credit")).toBeVisible();
    await expect(box.locator("[data-ai-disclosure]")).toHaveCount(0);
  });

  test("says Legenda de in Portuguese, name untouched", async ({ page }) => {
    await usePortuguese(page);
    const box = await openDetail(page, { caption_curated_by: TEST_CURATOR });
    await expect(box.locator(".fact-credit")).toHaveText(
      `Legenda de ${TEST_CURATOR}`,
    );
  });
});
