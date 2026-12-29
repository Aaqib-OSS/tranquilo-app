// A curator's credit is served only when it holds a name, and ai_drafted
// only when it is false. Both must work against a database that has not yet
// run sql/071 and sql/072.
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { getStoryline, getStorylineIndex } from "../lib/storylines.ts";
import { makeSql } from "./helpers/pg.ts";

type Sql = Awaited<ReturnType<typeof makeSql>>;

const db = vi.hoisted(() => ({ sql: null as unknown }));
vi.mock("../lib/db.ts", () => ({ getSql: () => db.sql }));
vi.mock("../lib/sentry.ts", () => ({ Sentry: {}, reportError: vi.fn() }));
const { default: itemsHandler } = await import("../api/items.ts");

const BASE_SCHEMA = [
  "001_items_schema.sql",
  "003_items_harmonization.sql",
  "004_items_rejected_state.sql",
  "005_items_search.sql",
  "006_items_region_alt.sql",
  "008_items_place_of_origin.sql",
  "017_items_shuffle_key.sql",
  "018_items_vocab.sql",
  "030_items_photograph_date.sql",
  "031_items_delisted_state.sql",
  "033_items_set_of_work_id.sql",
  "037_items_visual_metadata.sql",
  "038_items_palette_buckets.sql",
  "047_items_photographer.sql",
  "063_items_updated_at.sql",
  "019_storylines.sql",
  "049_translations.sql",
  "056_term_translations.sql",
];
const CURATOR_SCHEMA = [
  "071_storylines_curator.sql",
  "072_items_caption_curator.sql",
];

const TEST_CURATOR = "Test Curator";
const HTML_NAME = `<b>Test Curator</b> & "Co"`;

async function call(query: Record<string, string | string[]>) {
  const res = {
    statusCode: 200,
    body: null as Record<string, unknown> | null,
    headers: {} as Record<string, string>,
    setHeader(k: string, v: string) {
      this.headers[k] = v;
    },
    json(payload: Record<string, unknown>) {
      this.body = payload;
      return this;
    },
  };
  await itemsHandler(
    { method: "GET", query, headers: {} } as never,
    res as never,
  );
  return res;
}

async function detail(key: string, locale?: string) {
  const res = await call({
    shape: "detail",
    key,
    ...(locale ? { locale } : {}),
  });
  expect(res.statusCode, JSON.stringify(res.body)).toBe(200);
  return (res.body as { item: Record<string, unknown> }).item;
}

async function storyline(id: string, locale?: string) {
  const res = await call({
    shape: "storyline",
    id,
    ...(locale ? { locale } : {}),
  });
  expect(res.statusCode, JSON.stringify(res.body)).toBe(200);
  return res.body as Record<string, unknown>;
}

async function seed(sql: Sql) {
  for (const id of ["1", "2", "3", "4", "5", "6"]) {
    await sql.query(
      "INSERT INTO items (id, source, native_id, category, review_status, caption_tea) VALUES ($1, 'met', $2, 'Painting', 'ok', $3)",
      [`met:${id}`, id, id === "5" ? null : `Caption ${id}`],
    );
  }
  const chapters = JSON.stringify(
    ["1", "2"].map((id, i) => ({
      id,
      source: "met",
      position: i + 1,
      chapter_caption: `chapter ${id}`,
    })),
  );
  for (const id of ["credited", "plain", "handwritten", "html", "blank"]) {
    await sql.query(
      "INSERT INTO storylines (id, title, type, tier, cover_item_id, intro_caption, items) VALUES ($1, $1, 'x', 'structural', '1', 'intro', $2::jsonb)",
      [id, chapters],
    );
  }
}

async function credit(sql: Sql) {
  await sql.query(
    "UPDATE storylines SET curated_by = $1 WHERE id IN ('credited', 'handwritten')",
    [TEST_CURATOR],
  );
  await sql.query(
    "UPDATE storylines SET ai_drafted = false WHERE id = 'handwritten'",
  );
  await sql.query(
    "UPDATE storylines SET ai_drafted = true WHERE id = 'credited'",
  );
  await sql.query("UPDATE storylines SET curated_by = $1 WHERE id = 'html'", [
    HTML_NAME,
  ]);
  await sql.query(
    "UPDATE storylines SET curated_by = '   ' WHERE id = 'blank'",
  );

  await sql.query(
    "UPDATE items SET caption_curated_by = $1, caption_ai_drafted = true WHERE native_id = '1'",
    [TEST_CURATOR],
  );
  await sql.query(
    "UPDATE items SET caption_curated_by = $1, caption_ai_drafted = false WHERE native_id IN ('2', '5')",
    [TEST_CURATOR],
  );
  await sql.query(
    "UPDATE items SET caption_curated_by = $1 WHERE native_id = '3'",
    [HTML_NAME],
  );
  await sql.query(
    "UPDATE items SET caption_curated_by = '', caption_ai_drafted = false WHERE native_id = '6'",
  );
}

describe("before sql/071 and sql/072 run", () => {
  let sql: Sql;
  beforeAll(async () => {
    sql = await makeSql(BASE_SCHEMA);
    db.sql = sql;
    await seed(sql);
  });
  afterAll(async () => {
    if (sql) await sql.$close();
  });

  it("serves a storyline with no credit fields", async () => {
    db.sql = sql;
    const body = await storyline("credited");
    expect(body.title).toBe("credited");
    expect(body).not.toHaveProperty("curated_by");
    expect(body).not.toHaveProperty("ai_drafted");
  });

  it("serves a caption with no credit fields", async () => {
    db.sql = sql;
    const item = await detail("met:1");
    expect(item.caption_tea).toBe("Caption 1");
    expect(item).not.toHaveProperty("caption_curated_by");
    expect(item).not.toHaveProperty("caption_ai_drafted");
  });
});

describe("after sql/071 and sql/072 run", () => {
  let sql: Sql;
  beforeAll(async () => {
    sql = await makeSql([...BASE_SCHEMA, ...CURATOR_SCHEMA]);
    db.sql = sql;
    await seed(sql);
    await credit(sql);
  });
  afterAll(async () => {
    if (sql) await sql.$close();
  });

  describe("a storyline", () => {
    it("carries its curator's name exactly as stored", async () => {
      db.sql = sql;
      expect((await getStoryline(sql, "credited"))?.curated_by).toBe(
        TEST_CURATOR,
      );
      expect((await getStoryline(sql, "html"))?.curated_by).toBe(HTML_NAME);
    });

    it("leaves ai_drafted out unless it is false", async () => {
      expect(await getStoryline(sql, "credited")).not.toHaveProperty(
        "ai_drafted",
      );
      expect((await getStoryline(sql, "handwritten"))?.ai_drafted).toBe(false);
    });

    it("leaves curated_by out when it holds no name", async () => {
      expect(await getStoryline(sql, "plain")).not.toHaveProperty("curated_by");
      expect(await getStoryline(sql, "blank")).not.toHaveProperty("curated_by");
    });

    it("keeps the name untranslated in pt-BR", async () => {
      db.sql = sql;
      const body = await storyline("credited", "pt-BR");
      expect(body.curated_by).toBe(TEST_CURATOR);
    });

    it("is not credited in the index", async () => {
      const entry = (await getStorylineIndex(sql)).find(
        (s) => s.id === "credited",
      );
      expect(entry).toBeDefined();
      expect(entry).not.toHaveProperty("curated_by");
      expect(entry).not.toHaveProperty("ai_drafted");
    });
  });

  describe("a caption", () => {
    it("carries its curator's name exactly as stored", async () => {
      db.sql = sql;
      expect((await detail("met:1")).caption_curated_by).toBe(TEST_CURATOR);
      expect((await detail("met:3")).caption_curated_by).toBe(HTML_NAME);
    });

    it("leaves caption_ai_drafted out unless it is false", async () => {
      db.sql = sql;
      expect(await detail("met:1")).not.toHaveProperty("caption_ai_drafted");
      expect(await detail("met:3")).not.toHaveProperty("caption_ai_drafted");
      expect((await detail("met:2")).caption_ai_drafted).toBe(false);
    });

    it("carries no credit when it holds no name", async () => {
      db.sql = sql;
      expect(await detail("met:4")).not.toHaveProperty("caption_curated_by");
      expect(await detail("met:6")).not.toHaveProperty("caption_curated_by");
    });

    it("carries no credit when the work has no caption_tea", async () => {
      db.sql = sql;
      const item = await detail("met:5");
      expect(item).not.toHaveProperty("caption_curated_by");
      expect(item).not.toHaveProperty("caption_ai_drafted");
    });

    it("keeps the name untranslated in pt-BR", async () => {
      db.sql = sql;
      expect((await detail("met:1", "pt-BR")).caption_curated_by).toBe(
        TEST_CURATOR,
      );
    });

    it("is never on a feed row", async () => {
      db.sql = sql;
      const res = await call({ ids: ["1", "2", "3"] });
      expect(res.statusCode, JSON.stringify(res.body)).toBe(200);
      const rows = (res.body?.items ?? []) as Record<string, unknown>[];
      expect(rows.length).toBeGreaterThan(0);
      for (const row of rows) {
        expect(row).not.toHaveProperty("caption_curated_by");
        expect(row).not.toHaveProperty("caption_ai_drafted");
      }
    });
  });
});
