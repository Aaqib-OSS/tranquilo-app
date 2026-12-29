// Garments are findable by what they are, and a search that names a kind of
// garment lists the garments themselves before artworks that depict one.
// Against real Postgres (PGlite): the classification is a SQL function behind
// a generated column, and the ranking is a property of the paged query.

import type { VercelRequest, VercelResponse } from "@vercel/node";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { makeSql } from "./helpers/pg.ts";

const db = vi.hoisted(() => ({ sql: null as unknown }));
vi.mock("../lib/db.ts", () => ({ getSql: () => db.sql }));
vi.mock("../lib/sentry.ts", () => ({ Sentry: {}, reportError: vi.fn() }));

const {
  default: handler,
  encodeShuffleCursor,
  decodeShuffleCursor,
} = await import("../api/items.ts");

type Sql = Awaited<ReturnType<typeof makeSql>>;
let sql: Sql;

interface Row {
  id: string;
  title: string;
  category: string;
  media_type: string;
  department?: string;
  shuffle_key: number;
}

const ROWS: Row[] = [
  {
    id: "met:bonnet",
    title: "Wedding bonnet",
    category: "Sculpture & Objects",
    media_type: "Textile",
    department: "Costume Institute",
    shuffle_key: 0.9,
  },
  {
    id: "met:courtdress",
    title: "Court dress",
    category: "Sculpture & Objects",
    media_type: "Textile",
    department: "Costume Institute",
    shuffle_key: 0.7,
  },
  {
    id: "cleveland:kimono",
    title: "Woman's Kimono with Cranes",
    category: "Sculpture & Objects",
    media_type: "Textile",
    shuffle_key: 0.2,
  },
  {
    id: "cleveland:aba",
    title: '"Aba": Woman\'s Dress',
    category: "Sculpture & Objects",
    media_type: "Textile",
    shuffle_key: 0.95,
  },
  {
    id: "nga:bluedress",
    title: "Woman in a Blue Dress",
    category: "Paintings & Portraits",
    media_type: "Painting",
    shuffle_key: 0.1,
  },
  {
    id: "met:dressplate",
    title: "Evening dress (fashion plate)",
    category: "Works on Paper",
    media_type: "Print/Drawing",
    department: "Costume Institute",
    shuffle_key: 0.5,
  },
  {
    id: "met:ornament",
    title: "Dress ornament",
    category: "Sculpture & Objects",
    media_type: "Metalwork",
    shuffle_key: 0.3,
  },
  {
    id: "cleveland:band",
    title: "Decorated Band from a Tunic",
    category: "Sculpture & Objects",
    media_type: "Textile",
    shuffle_key: 0.4,
  },
  {
    id: "met:arms",
    title: "Embroidered Sampler: Coat of Arms",
    category: "Sculpture & Objects",
    media_type: "Textile",
    shuffle_key: 0.6,
  },
  {
    id: "nga:sky",
    title: "Evening Sky",
    category: "Paintings & Portraits",
    media_type: "Painting",
    shuffle_key: 0.8,
  },
];

beforeAll(async () => {
  process.env.ITEMS_CURSOR_SECRET = "garments-test-secret";
  sql = await makeSql([
    "001_items_schema.sql",
    "003_items_harmonization.sql",
    "004_items_rejected_state.sql",
    "005_items_search.sql",
    "006_items_region_alt.sql",
    "008_items_place_of_origin.sql",
    "014_items_department.sql",
    "017_items_shuffle_key.sql",
    "033_items_set_of_work_id.sql",
    "035_visitor_rate_state.sql",
    "043_items_search_place_of_origin.sql",
    "060_visitor_budget_events.sql",
    "061_visitor_state_hashed_keys.sql",
    "062_api_keys.sql",
    "065_visitor_spent.sql",
    "070_visitor_bypass_counts.sql",
    "073_items_object_terms.sql",
  ]);
  for (const r of ROWS) {
    const cut = r.id.indexOf(":");
    await sql.query(
      "INSERT INTO items (id, source, native_id, title, category, media_type, department, shuffle_key) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)",
      [
        r.id,
        r.id.slice(0, cut),
        r.id.slice(cut + 1),
        r.title,
        r.category,
        r.media_type,
        r.department ?? null,
        r.shuffle_key,
      ],
    );
  }
  db.sql = sql;
});
afterAll(async () => {
  if (sql) await sql.$close();
});

const GARMENTS = [
  "met:bonnet",
  "met:courtdress",
  "cleveland:kimono",
  "cleveland:aba",
];

async function objectTerms(id: string): Promise<string | null> {
  const rows = await sql.query("SELECT object_terms FROM items WHERE id = $1", [
    id,
  ]);
  return rows[0].object_terms;
}

const searchIds = async (q: string) =>
  (
    await sql.query(
      "SELECT id FROM items WHERE search_text LIKE '%' || immutable_unaccent(lower($1)) || '%' ORDER BY id",
      [q],
    )
  ).map((r: { id: string }) => r.id);

describe("object_terms", () => {
  it("marks costume-department pieces and garment textiles as garments", async () => {
    for (const id of GARMENTS) {
      expect(await objectTerms(id)).toContain("clothing");
    }
  });

  it("names the kind of garment the title gives", async () => {
    expect(await objectTerms("cleveland:kimono")).toContain("kimono");
    expect(await objectTerms("met:courtdress")).toContain("dress");
  });

  it("leaves depictions, ornaments, fragments and heraldry unmarked", async () => {
    for (const id of [
      "nga:bluedress",
      "met:dressplate",
      "met:ornament",
      "cleveland:band",
      "met:arms",
      "nga:sky",
    ]) {
      expect(await objectTerms(id)).toBeNull();
    }
  });

  it("follows a title change, so new and edited rows need no backfill", async () => {
    await sql.query("UPDATE items SET title = 'Silk Gown' WHERE id = $1", [
      "nga:sky",
    ]);
    expect(await objectTerms("nga:sky")).toBeNull();
    await sql.query(
      "UPDATE items SET category = 'Sculpture & Objects', media_type = 'Textile' WHERE id = $1",
      ["nga:sky"],
    );
    expect(await objectTerms("nga:sky")).toContain("gown");
    await sql.query(
      "UPDATE items SET title = 'Evening Sky', category = 'Paintings & Portraits', media_type = 'Painting' WHERE id = $1",
      ["nga:sky"],
    );
    expect(await objectTerms("nga:sky")).toBeNull();
  });
});

describe("search_text", () => {
  it("finds garments by a general word their titles lack", async () => {
    expect(await searchIds("costume")).toEqual([...GARMENTS].sort());
    expect(await searchIds("clothing")).toEqual([...GARMENTS].sort());
  });

  it("still finds what it found before", async () => {
    expect(await searchIds("blue dress")).toEqual(["nga:bluedress"]);
    expect(await searchIds("evening sky")).toEqual(["nga:sky"]);
  });
});

interface ManifestBody {
  items: { id: string; source: string }[];
  next_cursor: string | null;
}

async function call(query: Record<string, string>) {
  const res = {
    statusCode: 200,
    headers: {} as Record<string, string>,
    body: null as unknown,
    setHeader(name: string, value: string) {
      res.headers[name] = value;
    },
    json(payload: unknown) {
      res.body = payload;
      return res;
    },
  };
  await handler(
    {
      method: "GET",
      query: { shape: "manifest", order: "shuffle", ...query },
      headers: { "x-forwarded-for": "203.0.113.7" },
    } as unknown as VercelRequest,
    res as unknown as VercelResponse,
  );
  return res as typeof res & { body: ManifestBody };
}

async function walk(first: Record<string, string>) {
  const pages: string[][] = [];
  let cursor: string | null = null;
  for (let n = 0; n < 30; n++) {
    const res = await call(cursor ? { ...first, cursor } : first);
    expect(res.statusCode).toBe(200);
    pages.push(res.body.items.map((i) => `${i.source}:${i.id}`));
    cursor = res.body.next_cursor;
    if (!cursor) return pages;
  }
  throw new Error("search paging did not end");
}

describe("search paging", () => {
  const DRESS_GARMENTS = ["met:courtdress", "cleveland:aba"];
  const DRESS_OTHERS = ["nga:bluedress", "met:dressplate", "met:ornament"];

  for (const start of ["0", "0.6", "0.99"]) {
    for (const limit of ["1", "2", "50"]) {
      it(`lists garments first, then the rest, each once (start ${start}, limit ${limit})`, async () => {
        const seen = (await walk({ q: "dress", start, limit })).flat();
        expect([...seen].sort()).toEqual(
          [...DRESS_GARMENTS, ...DRESS_OTHERS].sort(),
        );
        expect(seen.slice(0, DRESS_GARMENTS.length).sort()).toEqual(
          [...DRESS_GARMENTS].sort(),
        );
      });
    }
  }

  it("ranks a garment named only by its kind", async () => {
    const seen = (await walk({ q: "kimono", start: "0", limit: "50" })).flat();
    expect(seen).toEqual(["cleveland:kimono"]);
  });

  it("serves a first page for a search that matches no garment", async () => {
    const res = await call({ q: "evening", start: "0.99", limit: "50" });
    expect(res.body.items.map((i) => `${i.source}:${i.id}`).sort()).toEqual(
      ["met:dressplate", "nga:sky"].sort(),
    );
  });

  it("keeps the plain feed's paging unchanged", async () => {
    const seen = (await walk({ start: "0.5", limit: "3" })).flat();
    expect(seen).toHaveLength(ROWS.length);
    const keys = new Map(ROWS.map((r) => [r.id, r.shuffle_key]));
    const unwrapped = seen.filter((id) => (keys.get(id) as number) >= 0.5);
    expect(seen.slice(0, unwrapped.length)).toEqual(unwrapped);
  });

  it("still accepts a cursor issued before ranking existed", async () => {
    const legacy = encodeShuffleCursor(0.65, "", 0.65, false);
    const res = await call({ q: "dress", cursor: legacy, limit: "50" });
    expect(res.statusCode).toBe(200);
    expect(res.body.items.map((i) => `${i.source}:${i.id}`)).toEqual([
      "met:courtdress",
      "cleveland:aba",
    ]);
  });
});

describe("shuffle cursor", () => {
  it("round-trips the ranking tier", () => {
    const back = decodeShuffleCursor(
      encodeShuffleCursor(0.42, "abc", 0.25, true, 2),
    );
    expect(back.tier).toBe(2);
    expect(back.wrapped).toBe(true);
  });

  it("reads an untiered cursor as tier 0", () => {
    const back = decodeShuffleCursor(
      encodeShuffleCursor(0.42, "abc", 0.25, false),
    );
    expect(back.tier).toBe(0);
  });
});
