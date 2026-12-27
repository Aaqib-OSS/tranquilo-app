import type { VercelRequest, VercelResponse } from "@vercel/node";
import { serve, type Routes } from "./serve.ts";

export const routes: Routes = {
  "GET /img/{source}/{id}/{tier}": {
    load: () => import("../api/img/[source]/[id]/[tier].ts"),
  },
  "GET /og/{slug}": { load: () => import("../api/og/[slug].ts") },
};

const respond = serve(routes);

export default function handler(req: VercelRequest, res: VercelResponse) {
  return respond(req, res);
}
