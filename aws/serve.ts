import type { VercelRequest, VercelResponse } from "@vercel/node";
import { fromOurCdn } from "../lib/client-ip.ts";

export type Handler = (req: VercelRequest, res: VercelResponse) => unknown;

export interface Route {
  load: () => Promise<{ default: Handler }>;
  query?: (req: VercelRequest) => Record<string, string>;
}

export type Routes = Record<string, Route>;

interface Matcher {
  method: string;
  route: Route;
  names: string[];
  regex: RegExp;
}

interface Resolved {
  route: Route;
  params: Record<string, string>;
}

function matcher([key, route]: [string, Route]): Matcher {
  const [method, template] = key.split(" ");
  const names: string[] = [];
  const pattern = template.replace(/\{(\w+)\}/g, (_, name: string) => {
    names.push(name);
    return "([^/]+)";
  });
  return { method, route, names, regex: new RegExp(`^${pattern}$`) };
}

function resolve(
  matchers: Matcher[],
  method: string,
  pathname: string,
): Resolved | undefined {
  const verb = method === "HEAD" ? "GET" : method;
  for (const m of matchers) {
    if (m.method !== verb) continue;
    const hit = m.regex.exec(pathname);
    if (hit)
      return {
        route: m.route,
        params: Object.fromEntries(m.names.map((n, i) => [n, hit[i + 1]])),
      };
  }
  return undefined;
}

/** Serves the given routes to the site CDN only. */
export function serve(routes: Routes) {
  const matchers = Object.entries(routes).map(matcher);
  return async (req: VercelRequest, res: VercelResponse) => {
    if (!fromOurCdn(req.headers)) {
      return res.status(403).json({ error: "Forbidden" });
    }
    const pathname = new URL(req.url ?? "/", "https://router.invalid").pathname;
    const hit = resolve(matchers, req.method ?? "GET", pathname);

    if (!hit) return res.status(404).json({ error: "Not found" });

    try {
      const mod = await hit.route.load();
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
  };
}
