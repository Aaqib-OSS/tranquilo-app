import type { VercelRequest, VercelResponse } from "@vercel/node";
import { fromOurCdn } from "../lib/client-ip.ts";

type RouteModule = {
  default: (req: VercelRequest, res: VercelResponse) => unknown;
};

interface Route {
  load: () => Promise<RouteModule>;
  query?: (req: VercelRequest) => Record<string, string>;
}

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

const storylinePage: Route = {
  load: () => import("../api/v/[slug].ts"),
  query: pageSlug("s-", "id", "slug"),
};

const volunteerRedirect: Route = {
  load: async () => ({
    default: (_req: VercelRequest, res: VercelResponse) =>
      res.redirect(307, "/pages/get-involved.html"),
  }),
};

const accountArea = (area: string): Route => ({
  load: () => import("../api/account.ts"),
  query: () => ({ area }),
});

export const routes = new Map<string, Route>(
  Object.entries({
    "GET /api/auth": accountArea("auth"),
    "POST /api/auth": accountArea("auth"),
    "GET /api/boards": accountArea("boards"),
    "POST /api/boards": accountArea("boards"),
    "GET /api/items": { load: () => import("../api/items.ts") },
    "GET /v1/items": {
      load: () => import("../api/items.ts"),
      query: () => ({ audience: "keyed" }),
    },
    "POST /api/submit-collection": {
      load: () => import("../api/submit-collection.ts"),
    },
    "POST /api/subscribe": { load: () => import("../api/subscribe.ts") },
    "POST /api/track": { load: () => import("../api/track.ts") },
    "GET /sitemap.xml": { load: () => import("../api/sitemap.ts") },
    "GET /v/{slug}": { load: () => import("../api/v/[slug].ts") },
    "GET /s/{id}": storylinePage,
    "GET /discover": {
      load: () => import("../api/v/[slug].ts"),
      query: () => ({ slug: "discover" }),
    },
    "GET /category/{slug}": {
      load: () => import("../api/v/[slug].ts"),
      query: pageSlug("category-", "slug", "id"),
    },
    "GET /shelf/{id}": {
      load: () => import("../api/v/[slug].ts"),
      query: pageSlug("shelf-", "id", "slug"),
    },
    "GET /img/{source}/{id}/{tier}": {
      load: () => import("../api/img/[source]/[id]/[tier].ts"),
    },
    "GET /og/{slug}": { load: () => import("../api/og/[slug].ts") },
    "GET /pages/volunteer": volunteerRedirect,
    "GET /pages/volunteer.html": volunteerRedirect,
  } satisfies Record<string, Route>),
);

type Matcher = {
  method: string;
  route: Route;
  names: string[];
  regex: RegExp;
};

type Resolved = { route: Route; params: Record<string, string> };

const matchers: Matcher[] = [...routes].map(([key, route]): Matcher => {
  const [method, template] = key.split(" ");
  const names: string[] = [];
  const pattern = template.replace(/\{(\w+)\}/g, (_, name: string) => {
    names.push(name);
    return "([^/]+)";
  });
  return { method, route, names, regex: new RegExp(`^${pattern}$`) };
});

function resolve(method: string, pathname: string): Resolved | undefined {
  const verb = method === "HEAD" ? "GET" : method;
  for (const m of matchers) {
    if (m.method !== verb) continue;
    const hit = m.regex.exec(pathname);
    if (hit) return { route: m.route, params: Object.fromEntries(m.names.map((n, i) => [n, hit[i + 1]])) };
  }
  return undefined;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // Only the site CDN, with its WAF, may reach these routes.
  if (!fromOurCdn(req.headers)) {
    return res.status(403).json({ error: "Forbidden" });
  }
  const pathname = new URL(req.url ?? "/", "https://router.invalid").pathname;
  const hit = resolve(req.method ?? "GET", pathname);

  if (!hit) return res.status(404).json({ error: "Not found" });

  try {
    const mod: RouteModule = await hit.route.load();
    for (const [name, value] of Object.entries(hit.params)) {
      req.query[name] =
        name === "slug" && pathname.startsWith("/og/")
          ? value.replace(/\.png$/, "")
          : value;
    }
    if (hit.route.query) Object.assign(req.query, hit.route.query(req));
    return await mod.default(req, res);
  } catch (error) {
    console.error("router handler failed", error);
    return res.status(500).json({ error: "Internal error" });
  }
}
