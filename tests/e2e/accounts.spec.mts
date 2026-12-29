// Accounts: email sign-in, signed-in saves, and moving browser saves to the
// account. /api/auth and /api/boards are an in-memory fake per test; the
// UI is switched on with the preview key, since dist/ ships it off.

import type { Page, Route } from "@playwright/test";
import { expect, test } from "@playwright/test";
import { gotoFeed, ITEMS, scrollToSlide } from "./harness.mts";

const PREVIEW_KEY = "tranquilo:accounts-preview";
const COLLECTION_KEY = "tranquilo:collection";
const GOOD_TOKEN = "good-token";
type FixtureItem = { source: string; id: string };
const FIXTURE = ITEMS as FixtureItem[];

interface FakeAccount {
  signedIn: boolean;
  board: string[];
  capacity: number;
  requests: { action: string; body: Record<string, unknown> | null }[];
}

async function fakeAccountApi(
  page: Page,
  start: Partial<FakeAccount> = {},
): Promise<FakeAccount> {
  const state: FakeAccount = {
    signedIn: false,
    board: [],
    capacity: 2000,
    requests: [],
    ...start,
  };
  const reply = (route: Route, status: number, body: unknown) =>
    route.fulfill({
      status,
      contentType: "application/json",
      body: JSON.stringify(body),
    });

  await page.route("**/api/auth?**", (route: Route) => {
    const action = new URL(route.request().url()).searchParams.get("action");
    const body = route.request().postDataJSON() ?? null;
    state.requests.push({ action: `auth:${action}`, body });
    const user = { email: "mel@example.org" };
    if (action === "session")
      return reply(route, 200, { user: state.signedIn ? user : null });
    if (action === "request-link") return reply(route, 200, { ok: true });
    if (action === "verify") {
      if (body?.token !== GOOD_TOKEN) return reply(route, 400, { error: "x" });
      state.signedIn = true;
      return reply(route, 200, { user });
    }
    if (action === "logout") {
      state.signedIn = false;
      return reply(route, 200, { ok: true });
    }
    return reply(route, 400, { error: "x" });
  });

  await page.route("**/api/boards?**", (route: Route) => {
    const action = new URL(route.request().url()).searchParams.get("action");
    const body = route.request().postDataJSON() ?? null;
    state.requests.push({ action: `boards:${action}`, body });
    if (!state.signedIn) return reply(route, 401, { error: "x" });
    if (action === "list")
      return reply(route, 200, {
        boards: [{ id: 1, name: "Saved", itemIds: state.board }],
      });
    if (action === "import") {
      const known = new Set(FIXTURE.map((i) => `${i.source}:${i.id}`));
      const fresh = body.itemIds.filter(
        (id: string) => known.has(id) && !state.board.includes(id),
      );
      state.board.push(...fresh);
      return reply(route, 200, {
        added: fresh.length,
        skipped: body.itemIds.filter((id: string) => !known.has(id)),
      });
    }
    if (action === "add") {
      if (state.board.length >= state.capacity)
        return reply(route, 409, { error: "board_full" });
      state.board.push(body.itemId);
      return reply(route, 200, { ok: true });
    }
    if (action === "remove") {
      state.board = state.board.filter((id) => id !== body.itemId);
      return reply(route, 200, { ok: true });
    }
    return reply(route, 400, { error: "x" });
  });
  return state;
}

async function previewAccounts(page: Page, localSaves?: string[]) {
  await page.addInitScript(
    ([key, collectionKey, saves]) => {
      localStorage.setItem(key as string, "1");
      if (saves && !localStorage.getItem(collectionKey as string))
        localStorage.setItem(collectionKey as string, JSON.stringify(saves));
    },
    [PREVIEW_KEY, COLLECTION_KEY, localSaves ?? null] as const,
  );
}

async function slideKey(page: Page, index: number): Promise<string> {
  await scrollToSlide(page, index);
  const slide = page.locator("#feed .slide").nth(index);
  const slug = (await slide.getAttribute("data-slug")) ?? "";
  const item = FIXTURE.find(
    (i) => slug === `${i.source}-${i.id}` || slug.endsWith(`-${i.id}`),
  );
  return item ? `${item.source}:${item.id}` : "";
}

test("Accounts: no account button while accounts are off", async ({ page }) => {
  await gotoFeed(page);
  await expect(page.locator("#accountToggle")).toHaveCount(0);
});

test("Accounts: asking for a sign-in link", async ({ page }) => {
  const api = await fakeAccountApi(page);
  await previewAccounts(page);
  await gotoFeed(page);

  await page.locator("#accountToggle").click();
  await expect(page.locator("#accountDialog")).toHaveClass(/open/);
  await page.locator("#accountEmail").fill("not-an-email");
  await page.locator("#accountSubmitBtn").click();
  await expect(
    page.locator('#accountDialog [data-field="accountEmail"]'),
  ).toHaveClass(/error/);

  await page.locator("#accountEmail").fill("mel@example.org");
  await page.locator("#accountSubmitBtn").click();
  await expect(page.locator("#accountSent")).toBeVisible();
  expect(api.requests).toContainEqual({
    action: "auth:request-link",
    body: { email: "mel@example.org" },
  });
});

test("Accounts: the emailed link signs in and moves browser saves over", async ({
  page,
}) => {
  const saved = `${FIXTURE[0].source}:${FIXTURE[0].id}`;
  const api = await fakeAccountApi(page);
  await previewAccounts(page, [saved, "met:not-in-catalogue"]);
  await gotoFeed(page, `?signin=${GOOD_TOKEN}`);

  await expect(page.locator("#accountConfirmBtn")).toBeVisible();
  expect(api.requests.map((r) => r.action)).not.toContain("auth:verify");
  await page.locator("#accountConfirmBtn").click();
  await expect(page.locator("#collectionToggle")).toBeHidden();
  await expect(page.locator("#accountToggle")).not.toHaveClass(/active/);
  // The one-time token must not survive in the address bar or history.
  expect(page.url()).not.toContain("signin");
  expect(api.requests).toContainEqual({
    action: "auth:verify",
    body: { token: GOOD_TOKEN },
  });
  await expect.poll(() => api.board).toEqual([saved]);
  // Only what the account could not take stays in the browser.
  await expect
    .poll(() => page.evaluate((k) => localStorage.getItem(k), COLLECTION_KEY))
    .toBe(JSON.stringify(["met:not-in-catalogue"]));
  await expect(page.locator("#collectionCount")).toHaveText("1");

  await page.locator("#accountToggle").click();
  await expect(page.locator("#filterBannerAccount")).toContainText(
    "mel@example.org",
  );
});

test("Accounts: dismissing the confirmation stays signed out", async ({
  page,
}) => {
  const api = await fakeAccountApi(page);
  await previewAccounts(page);
  await gotoFeed(page, `?signin=${GOOD_TOKEN}`);
  await page.locator("#accountDialog [data-account-close]").click();
  await expect(page.locator("#collectionToggle")).toBeVisible();
  await expect
    .poll(() => api.requests.map((r) => r.action))
    .toContain("auth:session");
  expect(api.requests.map((r) => r.action)).not.toContain("auth:verify");
});

test("Accounts: a used or expired link says so and stays signed out", async ({
  page,
}) => {
  await fakeAccountApi(page);
  await previewAccounts(page);
  await gotoFeed(page, "?signin=stale");
  await page.locator("#accountConfirmBtn").click();
  await expect(page.locator("#toast")).toContainText("expired");
  await expect(page.locator("#collectionToggle")).toBeVisible();
  await expect(page.locator("#accountToggle")).not.toHaveClass(/active/);
  expect(page.url()).not.toContain("signin");
});

test("Accounts: saving while signed in goes to the account", async ({
  page,
}) => {
  const api = await fakeAccountApi(page, { signedIn: true });
  await previewAccounts(page);
  await gotoFeed(page);
  await expect(page.locator("#collectionToggle")).toBeHidden();

  const key = await slideKey(page, 2);
  const btn = page.locator("#feed .slide").nth(2).locator(".btn-collect");
  await btn.click();
  await expect(btn).toHaveAttribute("aria-pressed", "true");
  await expect.poll(() => api.board).toEqual([key]);
  expect(
    await page.evaluate((k) => localStorage.getItem(k), COLLECTION_KEY),
  ).toBeNull();

  await btn.click();
  await expect(btn).toHaveAttribute("aria-pressed", "false");
  await expect.poll(() => api.board).toEqual([]);
});

test("Accounts: a full board undoes the save and says why", async ({
  page,
}) => {
  await fakeAccountApi(page, { signedIn: true, capacity: 0 });
  await previewAccounts(page);
  await gotoFeed(page);
  await expect(page.locator("#collectionToggle")).toBeHidden();

  await scrollToSlide(page, 2);
  const btn = page.locator("#feed .slide").nth(2).locator(".btn-collect");
  await btn.click();
  await expect(page.locator("#toast")).toContainText("full");
  await expect(btn).toHaveAttribute("aria-pressed", "false");
});

test("Accounts: signing out returns to the browser's own saves", async ({
  page,
}) => {
  const saved = `${FIXTURE[0].source}:${FIXTURE[0].id}`;
  const api = await fakeAccountApi(page, { signedIn: true, board: [saved] });
  await previewAccounts(page);
  await gotoFeed(page);
  await expect(page.locator("#collectionCount")).toHaveText("1");

  await page.locator("#accountToggle").click();
  await page.locator("#filterBannerSignOut").click();
  await expect(page.locator("#filterBanner")).toBeHidden();
  await expect(page.locator("#accountToggle")).not.toHaveClass(/active/);
  await expect(page.locator("#collectionToggle")).toBeVisible();
  await expect(page.locator("#collectionCount")).toHaveText("");
  await expect
    .poll(() => api.requests.map((r) => r.action))
    .toContain("auth:logout");

  await page.locator("#accountToggle").click();
  await expect(page.locator("#accountDialog")).toHaveClass(/open/);
});

test("Accounts: signed in, the person icon opens your saves", async ({
  page,
}) => {
  const saved = `${FIXTURE[0].source}:${FIXTURE[0].id}`;
  await fakeAccountApi(page, { signedIn: true, board: [saved] });
  await previewAccounts(page);
  await gotoFeed(page);
  await expect(page.locator("#collectionToggle")).toBeHidden();
  await expect(page.locator("#accountToggle")).not.toHaveClass(/active/);

  await page.locator("#accountToggle").click();
  await expect(page.locator("#accountDialog.open")).toHaveCount(0);
  await expect(page.locator("#filterBanner")).toBeVisible();
  await expect(page.locator("#accountToggle")).toHaveClass(/active/);
  await expect(page.locator("#filterBannerAccount")).toContainText(
    "mel@example.org",
  );
  await expect(page.locator("#filterBannerSignOut")).toBeVisible();

  await page.locator("#filterBannerClear").click();
  await expect(page.locator("#filterBanner")).toBeHidden();
  await expect(page.locator("#accountToggle")).not.toHaveClass(/active/);
});

test("Accounts: signed out, the collection view has no account strip", async ({
  page,
}) => {
  await fakeAccountApi(page);
  await previewAccounts(page);
  await gotoFeed(page);
  await page.locator("#collectionToggle").click();
  await expect(page.locator("#filterBanner")).toBeVisible();
  await expect(page.locator("#filterBannerAccount")).toBeHidden();
  await expect(page.locator("#accountToggle")).not.toHaveClass(/active/);
});

test("Accounts: an invite link shows the account button and remembers it", async ({
  page,
}) => {
  await fakeAccountApi(page);
  await gotoFeed(page, "?accounts=1");
  await expect(page.locator("#accountToggle")).toBeVisible();
  await page.goto("/index.html");
  await expect(page.locator("#accountToggle")).toBeVisible();
});

test("Accounts: a sign-in link works in a browser that never saw an invite", async ({
  page,
}) => {
  await fakeAccountApi(page);
  await gotoFeed(page, `?signin=${GOOD_TOKEN}`);
  await page.locator("#accountConfirmBtn").click();
  await expect(page.locator("#collectionToggle")).toBeHidden();
  expect(page.url()).not.toContain("signin");
});
