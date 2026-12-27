import type { VercelRequest, VercelResponse } from "@vercel/node";
import { serve, type Routes } from "./serve.ts";

export const routes: Routes = {
  "POST /api/submit-collection": {
    load: () => import("../api/submit-collection.ts"),
  },
  "POST /api/subscribe": { load: () => import("../api/subscribe.ts") },
};

const respond = serve(routes);

export default function handler(req: VercelRequest, res: VercelResponse) {
  return respond(req, res);
}
