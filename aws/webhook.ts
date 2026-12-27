import type { VercelRequest, VercelResponse } from "@vercel/node";
import type { Handler } from "./serve.ts";

/** Serves POST requests only; the sender is verified by the loaded handler. */
export async function serveWebhook(
  load: () => Promise<{ default: Handler }>,
  req: VercelRequest,
  res: VercelResponse,
) {
  if (req.method !== "POST")
    return res.status(404).json({ error: "Not found" });
  try {
    return await (await load()).default(req, res);
  } catch (error) {
    console.error("webhook handler failed", error);
    return res.status(500).json({ error: "Internal error" });
  }
}
