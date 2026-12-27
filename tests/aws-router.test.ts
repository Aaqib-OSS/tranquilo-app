import type { VercelRequest, VercelResponse } from "@vercel/node";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const seen = vi.hoisted(() => ({
  calls: [] as { file: string; query: Record<string, unknown> }[],
}));

const handlerFor = (file: string) => ({
  default: (req: VercelRequest) => {
    if (req.query.fail) throw new Error("boom");
    seen.calls.push({ file, query: { ...req.query } });
  },
});

vi.mock("../api/account.ts", () => handlerFor("account"));
vi.mock("../api/items.ts", () => handlerFor("items"));
vi.mock("../api/submit-collection.ts", () => handlerFor("submit-collection"));
vi.mock("../api/subscribe.ts", () => handlerFor("subscribe"));
vi.mock("../api/track.ts", () => handlerFor("track"));
vi.mock("../api/sitemap.ts", () => handlerFor("sitemap"));
vi.mock("../api/v/[slug].ts", () => handlerFor("v"));
vi.mock("../api/img/[source]/[id]/[tier].ts", () => handlerFor("img"));
vi.mock("../api/og/[slug].ts", () => handlerFor("og"));

import * as account from "../aws/account.ts";
import * as forms from "../aws/forms.ts";
import * as images from "../aws/images.ts";
import * as items from "../aws/items.ts";
import * as pages from "../aws/pages.ts";
import * as track from "../aws/track.ts";

const groups = [account, forms, images, items, pages, track];

function handlerOf(method: string, path: string) {
  const verb = method === "HEAD" ? "GET" : method;
  const group = groups.find(({ routes }) =>
    Object.keys(routes).some((key) => {
      const pattern = key.replace(/\{\w+\}/g, "[^/]+");
      return new RegExp(`^${pattern}$`).test(`${verb} ${path}`);
    }),
  );
  return (group ?? items).default;
}

function response() {
  const res = {
    code: 0,
    body: undefined as unknown,
    location: "",
    status(code: number) {
      res.code = code;
      return res;
    },
    json(body: unknown) {
      res.body = body;
      return res;
    },
    redirect(code: number, url: string) {
      res.code = code;
      res.location = url;
      return res;
    },
  };
  return res;
}

const ORIGIN_SECRET = "cdn-secret";

async function call(
  method: string,
  path: string,
  query: Record<string, string> = {},
  headers: Record<string, string> = { "x-origin-secret": ORIGIN_SECRET },
) {
  const url = `https://api.invalid${path}`;
  const req = {
    method,
    url,
    query: { ...query },
    headers,
  } as unknown as VercelRequest;
  const res = response();
  await handlerOf(method, path)(req, res as unknown as VercelResponse);
  return res;
}

beforeEach(() => {
  seen.calls.length = 0;
  process.env.ORIGIN_SECRET = ORIGIN_SECRET;
});

afterEach(() => {
  delete process.env.ORIGIN_SECRET;
});

describe("aws routes origin check", () => {
  it("refuses a request without the CDN's origin secret", async () => {
    const res = await call("GET", "/api/items", {}, {});
    expect(res.code).toBe(403);
    expect(seen.calls).toHaveLength(0);
  });

  it("refuses a wrong origin secret", async () => {
    const res = await call(
      "GET",
      "/api/items",
      {},
      {
        "x-origin-secret": "wrong-secret",
      },
    );
    expect(res.code).toBe(403);
    expect(seen.calls).toHaveLength(0);
  });

  it("refuses everything when ORIGIN_SECRET is unset", async () => {
    delete process.env.ORIGIN_SECRET;
    const res = await call("GET", "/api/items");
    expect(res.code).toBe(403);
    expect(seen.calls).toHaveLength(0);
  });
});

describe("aws routes routing", () => {
  it("keeps the existing routes", async () => {
    await call("GET", "/api/items", { q: "x" });
    await call("POST", "/api/track");
    await call("GET", "/sitemap.xml");
    await call("GET", "/v/abc");
    expect(seen.calls.map((c) => c.file)).toEqual([
      "items",
      "track",
      "sitemap",
      "v",
    ]);
    expect(seen.calls[3].query.slug).toBe("abc");
  });

  it("serves the account endpoints with their area", async () => {
    await call("POST", "/api/auth");
    await call("GET", "/api/boards");
    expect(seen.calls.map((c) => [c.file, c.query.area])).toEqual([
      ["account", "auth"],
      ["account", "boards"],
    ]);
  });

  it("answers 404 for unknown routes and methods", async () => {
    expect((await call("GET", "/nope")).code).toBe(404);
    expect((await call("POST", "/api/items")).code).toBe(404);
    expect((await call("GET", "/constructor")).code).toBe(404);
    expect(seen.calls).toHaveLength(0);
  });

  it("serves /discover as the discover page", async () => {
    await call("GET", "/discover");
    expect(seen.calls).toEqual([{ file: "v", query: { slug: "discover" } }]);
  });

  it("serves /category/{slug} as the category- page slug", async () => {
    await call("GET", "/category/prints");
    expect(seen.calls[0].file).toBe("v");
    expect(seen.calls[0].query.slug).toBe("category-prints");
  });

  it("serves /shelf/{id} as the shelf- page slug", async () => {
    await call("GET", "/shelf/42");
    expect(seen.calls[0].query.slug).toBe("shelf-42");
  });

  it("serves /s/{id} with the s- prefix", async () => {
    await call("GET", "/s/7");
    await call("GET", "/s/8");
    expect(seen.calls.map((c) => c.query.slug)).toEqual(["s-7", "s-8"]);
  });

  it("serves /v1/items as the keyed items feed", async () => {
    await call("GET", "/v1/items", { audience: "other", q: "x" });
    expect(seen.calls[0].file).toBe("items");
    expect(seen.calls[0].query.audience).toBe("keyed");
    expect(seen.calls[0].query.q).toBe("x");
  });

  it("redirects the volunteer pages", async () => {
    for (const path of ["/pages/volunteer", "/pages/volunteer.html"]) {
      const res = await call("GET", path);
      expect(res.code).toBe(307);
      expect(res.location).toBe("/pages/get-involved.html");
    }
    expect(seen.calls).toHaveLength(0);
  });
});

describe("aws routes robustness", () => {
  it("serves HEAD like GET", async () => {
    await call("HEAD", "/sitemap.xml");
    expect(seen.calls.map((c) => c.file)).toEqual(["sitemap"]);
  });

  it("answers 500 when a handler throws", async () => {
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    seen.calls.length = 0;
    const res = await call("GET", "/api/items", { fail: "1" });
    errors.mockRestore();
    expect(res.code).toBe(500);
    expect(res.body).toEqual({ error: "Internal error" });
  });
});

describe("aws routes path parameters", () => {
  it("takes parameters from the concrete path", async () => {
    await call("GET", "/img/met/123/thumb");
    expect(seen.calls[0]).toEqual({
      file: "img",
      query: { source: "met", id: "123", tier: "thumb" },
    });
  });

  it("lets the path win over a query parameter of the same name", async () => {
    await call("GET", "/img/met/123/thumb", { source: "other", tier: "full" });
    expect(seen.calls[0].query).toMatchObject({
      source: "met",
      id: "123",
      tier: "thumb",
    });
  });

  it("strips .png from the og slug", async () => {
    await call("GET", "/og/hello.png");
    expect(seen.calls[0].query.slug).toBe("hello");
  });
});
