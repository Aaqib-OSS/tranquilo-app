import type { VercelRequest, VercelResponse } from "@vercel/node";
import { serve, type Routes } from "./serve.ts";

export const routes: Routes = {
  "GET /api/items": { load: () => import("../api/items.ts") },
  "GET /v1/items": {
    load: () => import("../api/items.ts"),
    query: () => ({ audience: "keyed" }),
  },
};

const respond = serve(routes);

export default function handler(req: VercelRequest, res: VercelResponse) {
  return respond(req, res);
}
