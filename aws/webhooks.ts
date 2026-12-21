import type { VercelRequest, VercelResponse } from "@vercel/node";

type Handler = (req: VercelRequest, res: VercelResponse) => unknown;

const webhooks = new Map<string, () => Promise<{ default: Handler }>>([
  ["/api/webhooks/resend", () => import("../api/webhooks/resend.ts")],
  ["/api/webhooks/patreon", () => import("../api/webhooks/patreon.ts")],
]);

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const pathname = new URL(req.url ?? "/", "https://webhooks.invalid").pathname;
  const load = req.method === "POST" ? webhooks.get(pathname) : undefined;
  if (!load) return res.status(404).json({ error: "Not found" });
  try {
    return await (await load()).default(req, res);
  } catch (error) {
    console.error("webhook handler failed", error);
    return res.status(500).json({ error: "Internal error" });
  }
}
