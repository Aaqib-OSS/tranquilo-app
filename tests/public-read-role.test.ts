import { readdirSync } from "node:fs";
import type { VercelRequest, VercelResponse } from "@vercel/node";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { makeSql } from "./helpers/pg.ts";

const state = vi.hoisted(() => ({
  owner: null as unknown,
  reader: null as unknown,
}));
const failures: string[] = [];
const statements: string[] = [];

vi.mock("../lib/db.ts", () => ({ getSql: () => state.owner }));
vi.mock("../lib/db-read.ts", () => ({ getReadSql: () => state.reader }));
vi.mock("@vercel/og", () => ({
  ImageResponse: class {
    arrayBuffer = async () => new ArrayBuffer(8);
  },
}));

const items = (await import("../api/items.ts")).default;
const sitemap = (await import("../api/sitemap.ts")).default;
const share = (await import("../api/v/[slug].ts")).default;
const card = (await import("../api/og/[slug].ts")).default;

type Db = Awaited<ReturnType<typeof makeSql>>;
let db: Db;

beforeAll(async () => {
  vi.stubEnv("IMG_CDN_BASE_URL", "https://cdn.example");
  vi.stubGlobal("fetch", async () => new Response(null, { status: 404 }));
  const files = readdirSync("sql")
    .filter((f) => f.endsWith(".sql"))
    .sort();
  db = await makeSql(files);
  await db.query(
    "INSERT INTO items (id, source, native_id, title, artist, img, license, review_status, category) " +
      "VALUES ('met:1', 'met', '1', 'Harbour', 'A. Painter', 'https://images.example/1.jpg', 'cc0', 'reviewed', 'Painting')",
  );
  state.owner = db;
  const query = async (text: string, params: unknown[] = []) => {
    statements.push(text);
    try {
      return await db.$db.transaction(
        async (tx: {
          exec(q: string): Promise<unknown>;
          query(q: string, p: unknown[]): Promise<{ rows: unknown[] }>;
        }) => {
          await tx.exec("SET LOCAL ROLE tranquilo_read");
          return (await tx.query(text, params)).rows;
        },
      );
    } catch (error) {
      failures.push(`${(error as Error).message}: ${text}`);
      throw error;
    }
  };
  const tagged = (strings: TemplateStringsArray, ...values: unknown[]) =>
    query(
      strings.reduce((text, part, i) => `${text}$${i}${part}`),
      values,
    );
  state.reader = Object.assign(tagged, { query });
}, 60000);

afterAll(async () => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  await db.$close();
});

async function call(
  handler: (req: VercelRequest, res: VercelResponse) => unknown,
  query: Record<string, string>,
) {
  const res = {
    statusCode: 200,
    setHeader() {},
    status(code: number) {
      this.statusCode = code;
      return this;
    },
    json() {},
    send() {},
    end() {},
  };
  await handler(
    {
      method: "GET",
      query,
      headers: { host: "tranquilo.art" },
    } as unknown as VercelRequest,
    res as unknown as VercelResponse,
  );
  return res.statusCode;
}

async function firstId(table: string, column: string): Promise<string> {
  const rows = await db.query(`SELECT ${column} AS id FROM ${table} LIMIT 1`);
  return String(rows[0]?.id ?? "none");
}

describe("public catalogue reads under the read-only role", () => {
  it.each([
    {},
    { shape: "manifest" },
    { shape: "count" },
    { shape: "facets" },
    { shape: "facets", coverage: "1", locale: "pt-BR" },
    { shape: "suggest", q: "har" },
    { shape: "suggest", q: "har", locale: "pt-BR" },
    { shape: "correction", q: "harbur" },
    { shape: "storylines" },
    { shape: "shelves", locale: "pt-BR" },
    { shape: "set_of_works" },
    { shape: "music" },
    { shape: "heroes" },
    { shape: "detail", id: "met:1", locale: "pt-BR" },
    { ids: "met:1", locale: "pt-BR" },
    { q: "harbour", has_storyline: "1", locale: "pt-BR" },
  ] as Record<string, string>[])("items %o", async (query) => {
    await call(items, query);
    expect(failures).toEqual([]);
  });

  it("detail shapes, share pages, cards and sitemap", async () => {
    const storyline = await firstId("storylines", "id");
    const shelf = await firstId("shelves", "id");
    const set = await firstId("set_of_works", "id");
    await call(items, {
      shape: "storyline",
      id: storyline,
      locale: "pt-BR",
    });
    await call(items, { shape: "set_of_work", id: set });
    for (const slug of [
      "met-1",
      `s-${storyline}`,
      `shelf-${shelf}`,
      "discover",
    ]) {
      await call(share, { slug });
      await call(card, { slug });
    }
    await call(sitemap, {});
    expect(failures).toEqual([]);
    expect(statements.length).toBeGreaterThan(20);
    expect(statements.join()).toContain("img_cache_entries");
    expect(statements.join()).toContain("source_fetch_state");
  });

  it.each([
    "users",
    "sessions",
    "auth_links",
    "api_keys",
    "visitor_fetch_state",
  ])("cannot read %s", async (table) => {
    const reader = state.reader as { query(q: string): Promise<unknown> };
    await expect(reader.query(`SELECT * FROM ${table}`)).rejects.toThrow(
      /permission denied/,
    );
    failures.length = 0;
  });

  it("cannot write the catalogue", async () => {
    const reader = state.reader as { query(q: string): Promise<unknown> };
    await expect(reader.query("DELETE FROM items")).rejects.toThrow(
      /permission denied/,
    );
  });
});
