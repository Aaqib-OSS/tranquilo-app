// Connection for public catalogue reads (sql/071_public_read_role.sql).
import { neon } from "@neondatabase/serverless";
import { getSql, type Sql } from "./db.ts";

let reader: Sql | null = null;

export function getReadSql(): Sql | null {
  const url = process.env.DATABASE_READ_URL;
  if (!url) return getSql();
  reader ??= neon(url);
  return reader;
}
