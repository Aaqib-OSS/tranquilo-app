// Server-side access to storylines (in Postgres, see
// sql/019_storylines.sql/sql/020_storylines_seed.sql), plus the slug scheme
// that gives a storyline a shareable URL.
//
// A prefixed slug rather than a dedicated route, since api/ is at Vercel
// Hobby's 12-function cap: /s/{id} rewrites into the existing
// api/v/[slug].js as slug "s-{id}", the same trick api/og/[slug].js and
// items.js's `?shape=` params use elsewhere. Safe because slug parsing
// splits on the first hyphen only, so "s-el-greco-evolution" yields the
// whole id -- stays safe only while no real source is named "s"
// (tests/storyline-share.test.js pins that).
//
// getStoryline()/getStorylineIndex() take an already-open `sql` client
// rather than opening their own, since every /api handler here already
// manages exactly one Neon client per invocation.

import type {
  StoryItemId,
  Storyline,
  StorylineChapter,
  StorylineIndexEntry,
} from "../src/types/Storyline.ts";
import type { Sql } from "./db.ts";
import { LIVE_ITEMS_PREDICATE } from "./items-sql.ts";

const STORYLINE_SLUG_PREFIX = "s";

function storylineSlug(id: string | number): string {
  return `${STORYLINE_SLUG_PREFIX}-${id}`;
}

// Returns the storyline id, or null if this slug addresses an artwork instead.
// Takes the raw slug rather than a parsed object so both handlers can ask the
// question before deciding whether to touch the database at all.
function parseStorylineSlug(slug?: string | null): string | null {
  const raw = String(slug == null ? "" : slug);
  const prefix = `${STORYLINE_SLUG_PREFIX}-`;
  if (raw.slice(0, prefix.length) !== prefix) return null;
  const id = raw.slice(prefix.length);
  return id ? id : null;
}

// JSONB columns come back already parsed under this project's driver family,
// handled defensively anyway so a wrong assumption fails soft.
function parseItemsField<T>(value: unknown): T[] {
  if (Array.isArray(value)) return value as T[];
  if (typeof value === "string") {
    try {
      return JSON.parse(value);
    } catch (_e) {
      return [];
    }
  }
  return [];
}

interface StorylineRow {
  id: string;
  title: string;
  type: string;
  tier: Storyline["tier"];
  cover_item_id: StoryItemId;
  intro_caption: string;
  source_note: string | null;
  items: unknown;
  // Absent until sql/071 runs.
  curated_by?: string | null;
  ai_drafted?: boolean | null;
}

// Fewer live chapters than this and a storyline is hidden everywhere.
const MIN_LIVE_CHAPTERS = 2;

// A chapter is live when its artwork is. Chapters naming a source use the
// (source, native_id) index; bare ids fall back to native_id alone.
const CHAPTER_IS_LIVE = `CASE WHEN c.chapter->>'source' IS NOT NULL
    THEN EXISTS (SELECT 1 FROM items i WHERE i.source = c.chapter->>'source'
      AND i.native_id = c.chapter->>'id' AND ${LIVE_ITEMS_PREDICATE})
    ELSE EXISTS (SELECT 1 FROM items i WHERE i.native_id = c.chapter->>'id'
      AND ${LIVE_ITEMS_PREDICATE})
  END`;

// Joined onto `storylines s`: its live chapters in saved order, and how many.
const LIVE_CHAPTERS_LATERAL = `CROSS JOIN LATERAL (
  SELECT coalesce(jsonb_agg(c.chapter ORDER BY (c.chapter->>'position')::int),
                  '[]'::jsonb) AS live_items,
         count(*) AS live_count
  FROM jsonb_array_elements(s.items) AS c(chapter)
  WHERE ${CHAPTER_IS_LIVE}
) live`;

const VISIBLE_STORYLINES_WHERE = `live.live_count >= ${MIN_LIVE_CHAPTERS}`;

type LiveStorylineRow = StorylineRow & { live_items: unknown };

function renumbered(liveItems: unknown): StorylineChapter[] {
  return parseItemsField<StorylineChapter>(liveItems).map((chapter, i) => ({
    ...chapter,
    position: i + 1,
  }));
}

// The saved cover when it is still live, otherwise the first live chapter.
function liveCover(
  coverId: StoryItemId,
  chapters: Pick<StorylineChapter, "id" | "source">[],
): { cover_item_id: StoryItemId; cover_source?: string } {
  const cover =
    chapters.find((c) => String(c.id) === String(coverId)) || chapters[0];
  return { cover_item_id: cover.id, cover_source: cover.source };
}

function rowToStoryline(row: LiveStorylineRow): Storyline {
  const chapters = renumbered(row.live_items);
  return {
    id: row.id,
    title: row.title,
    type: row.type,
    tier: row.tier,
    ...liveCover(row.cover_item_id, chapters),
    intro_caption: row.intro_caption,
    source_note: row.source_note || undefined,
    items: chapters,
    ...(row.curated_by?.trim() ? { curated_by: row.curated_by } : {}),
    ...(row.ai_drafted === false ? { ai_drafted: false as const } : {}),
  };
}

// Full storyline detail, everything TranquiloStorylineMode.ts's open() needs
// to render. The LAZY half: fetched only when a reader opens that storyline,
// not on every page load.
async function getStoryline(
  sql: Sql,
  id?: string | null,
): Promise<Storyline | null> {
  if (!id) return null;
  const rows = (await sql.query(
    `SELECT s.*, live.live_items FROM storylines s ${LIVE_CHAPTERS_LATERAL}
       WHERE s.id = $1 AND ${VISIBLE_STORYLINES_WHERE}`,
    [id],
  )) as LiveStorylineRow[];
  return rows[0] ? rowToStoryline(rows[0]) : null;
}

// The EAGER half: just enough for the always-on consumers (slideBuilder's
// chip/position label, shelves.ts's "Storylines" hero shelf), deliberately
// omitting title/intro_caption/source_note/chapter_caption -- the reason
// this is split out from getStoryline() at all.
async function getStorylineIndex(sql: Sql): Promise<StorylineIndexEntry[]> {
  const rows = (await sql.query(
    `SELECT s.id, s.cover_item_id, live.live_items FROM storylines s
       ${LIVE_CHAPTERS_LATERAL} WHERE ${VISIBLE_STORYLINES_WHERE}`,
  )) as Pick<LiveStorylineRow, "id" | "cover_item_id" | "live_items">[];
  return rows.map((row) => {
    const chapters = renumbered(row.live_items);
    return {
      id: row.id,
      ...liveCover(row.cover_item_id, chapters),
      items: chapters.map((chapter) => ({
        id: chapter.id,
        source: chapter.source,
        position: chapter.position,
      })),
    };
  });
}

// (source, native_id) of every live chapter in a visible storyline, for
// the feed's storyline filter. Returned as arrays rather than a subquery:
// the planner misestimates jsonb row counts and scans the catalogue.
async function getVisibleStorylineKeys(
  sql: Sql,
): Promise<{ sources: string[]; nativeIds: string[] }> {
  const chapters = (await getStorylineIndex(sql)).flatMap((s) => s.items);
  const sources: string[] = [];
  const nativeIds: string[] = [];
  const bare: string[] = [];
  for (const chapter of chapters) {
    if (chapter.source) {
      sources.push(chapter.source);
      nativeIds.push(String(chapter.id));
    } else {
      bare.push(String(chapter.id));
    }
  }
  if (bare.length) {
    const rows = (await sql.query(
      `SELECT source, native_id FROM items
         WHERE native_id = ANY($1) AND ${LIVE_ITEMS_PREDICATE}`,
      [bare],
    )) as { source: string; native_id: string }[];
    for (const row of rows) {
      sources.push(row.source);
      nativeIds.push(row.native_id);
    }
  }
  return { sources, nativeIds };
}

// Health-check alert: a storyline hidden because one of its artworks
// changed in the last day. Catalogue rows are never deleted, so a
// status change always leaves a fresh updated_at behind.
async function checkHiddenStorylines(sql: Sql): Promise<string[]> {
  const rows = (await sql.query(
    `SELECT s.id, s.title, live.live_count FROM storylines s ${LIVE_CHAPTERS_LATERAL}
       WHERE NOT (${VISIBLE_STORYLINES_WHERE})
         AND EXISTS (
           SELECT 1 FROM jsonb_array_elements(s.items) AS c(chapter)
           JOIN items i ON i.native_id = c.chapter->>'id'
             AND (c.chapter->>'source' IS NULL OR i.source = c.chapter->>'source')
           WHERE NOT coalesce(${LIVE_ITEMS_PREDICATE}, false)
             AND i.updated_at >= now() - interval '24 hours'
         )
       ORDER BY s.id`,
  )) as { id: string; title: string; live_count: number | string }[];
  return rows.map(
    (r) =>
      `Storyline '${r.id}' ("${r.title}") is hidden: ${r.live_count} live chapter(s) left, fewer than ${MIN_LIVE_CHAPTERS}. An artwork in it changed status in the last 24h.`,
  );
}

export {
  checkHiddenStorylines,
  getStoryline,
  getStorylineIndex,
  getVisibleStorylineKeys,
  parseStorylineSlug,
  STORYLINE_SLUG_PREFIX,
  storylineSlug,
};
