import type { VercelRequest, VercelResponse } from "@vercel/node";
import { serveWebhook } from "./webhook.ts";

export default function handler(req: VercelRequest, res: VercelResponse) {
  return serveWebhook(() => import("../api/webhooks/patreon.ts"), req, res);
}
