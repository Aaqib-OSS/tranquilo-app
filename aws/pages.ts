import type { VercelRequest, VercelResponse } from "@vercel/node";
import { serve, type Route, type Routes } from "./serve.ts";

function firstValue(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

function pageSlug(prefix: string, ...params: string[]): Route["query"] {
  return (req: VercelRequest) => {
    const value = params
      .map((name) => firstValue(req.query[name]))
      .find(Boolean);
    return { slug: `${prefix}${value ?? ""}` };
  };
}

const page = (query?: Route["query"]): Route => ({
  load: () => import("../api/v/[slug].ts"),
  query,
});

const volunteerRedirect: Route = {
  load: async () => ({
    default: (_req: VercelRequest, res: VercelResponse) =>
      res.redirect(307, "/pages/get-involved.html"),
  }),
};

export const routes: Routes = {
  "GET /sitemap.xml": { load: () => import("../api/sitemap.ts") },
  "GET /v/{slug}": page(),
  "GET /s/{id}": page(pageSlug("s-", "id", "slug")),
  "GET /discover": page(() => ({ slug: "discover" })),
  "GET /category/{slug}": page(pageSlug("category-", "slug", "id")),
  "GET /shelf/{id}": page(pageSlug("shelf-", "id", "slug")),
  "GET /pages/volunteer": volunteerRedirect,
  "GET /pages/volunteer.html": volunteerRedirect,
};

const respond = serve(routes);

export default function handler(req: VercelRequest, res: VercelResponse) {
  return respond(req, res);
}
