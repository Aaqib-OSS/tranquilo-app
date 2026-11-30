// Signed-in account endpoints behind one function, dispatched on ?area=.
// vercel.json rewrites /api/auth and /api/boards here; the handlers live in
// lib/auth-api.ts and lib/boards-api.ts.

import type { VercelRequest, VercelResponse } from "@vercel/node";
import authHandler from "../lib/auth-api.ts";
import boardsHandler from "../lib/boards-api.ts";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  switch (req.query?.area) {
    case "auth":
      return authHandler(req, res);
    case "boards":
      return boardsHandler(req, res);
    default:
      res.setHeader("Cache-Control", "no-store");
      res.statusCode = 404;
      res.json({ error: "Not found" });
  }
}
