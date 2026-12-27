import type { VercelRequest, VercelResponse } from "@vercel/node";
import { serve, type Route, type Routes } from "./serve.ts";

const area = (name: string): Route => ({
  load: () => import("../api/account.ts"),
  query: () => ({ area: name }),
});

export const routes: Routes = {
  "GET /api/auth": area("auth"),
  "POST /api/auth": area("auth"),
  "GET /api/boards": area("boards"),
  "POST /api/boards": area("boards"),
};

const respond = serve(routes);

export default function handler(req: VercelRequest, res: VercelResponse) {
  return respond(req, res);
}
