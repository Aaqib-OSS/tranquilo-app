import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TRANQUILO_CONFIG } from "../lib/config.generated.ts";
import { pageRateLimitOrRespond } from "../lib/items-rate-limit.ts";
import { makeSql } from "./helpers/pg.ts";

const FILES = [
  "035_visitor_rate_state.sql",
  "060_visitor_budget_events.sql",
  "061_visitor_state_hashed_keys.sql",
  "065_visitor_spent.sql",
  "070_visitor_bypass_counts.sql",
];

let sql: Awaited<ReturnType<typeof makeSql>>;

beforeEach(async () => {
  sql = await makeSql(FILES);
  vi.stubEnv("ITEMS_CURSOR_SECRET", "test-secret");
});

afterEach(async () => {
  await sql.$close();
  vi.unstubAllEnvs();
});

function fakeRes() {
  const res = {
    statusCode: 200,
    headers: {} as Record<string, string>,
    setHeader(name: string, value: string) {
      res.headers[name.toLowerCase()] = value;
    },
    json() {},
    text: "",
    end(body: string) {
      res.text = body;
    },
  };
  return res;
}

const from = (ip: string) => ({ headers: { "x-forwarded-for": ip } });

describe("page request budget", () => {
  it.each([
    ["share", TRANQUILO_CONFIG.page_visitor_rate_limit],
    ["sitemap", TRANQUILO_CONFIG.sitemap_visitor_rate_limit],
  ] as const)("answers 429 past the %s burst", async (route, limits) => {
    const req = from("203.0.113.1");
    let res = fakeRes();
    let served = 0;
    while (
      served <= limits.capacity + 5 &&
      !(await pageRateLimitOrRespond(sql, req, res, route))
    ) {
      served++;
      res = fakeRes();
    }
    expect(served).toBeGreaterThanOrEqual(limits.capacity);
    expect(res.statusCode).toBe(429);
    expect(Number(res.headers["retry-after"])).toBeGreaterThan(0);
    expect(
      await pageRateLimitOrRespond(sql, from("203.0.113.2"), fakeRes(), route),
    ).toBe(false);
  });

  it("refuses a share page in plain text", async () => {
    let res = fakeRes();
    while (
      !(await pageRateLimitOrRespond(sql, from("203.0.113.9"), res, "share"))
    )
      res = fakeRes();
    expect(res.headers["content-type"]).toBe("text/plain; charset=utf-8");
    expect(res.text).toContain("Too many requests");
  });

  it("serves the page when the budget cannot be read", async () => {
    const broken = {
      query: async () => {
        throw new Error("down");
      },
    };
    expect(
      await pageRateLimitOrRespond(
        broken,
        from("203.0.113.1"),
        fakeRes(),
        "share",
      ),
    ).toBe(false);
  });
});
