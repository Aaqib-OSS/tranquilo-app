import type { VercelRequest, VercelResponse } from "@vercel/node";
import { beforeEach, describe, expect, it, vi } from "vitest";

const seen = vi.hoisted(() => ({ files: [] as string[] }));

vi.mock("../api/webhooks/resend.ts", () => ({
  default: () => seen.files.push("resend"),
}));
vi.mock("../api/webhooks/patreon.ts", () => ({
  default: () => seen.files.push("patreon"),
}));

import patreon from "../aws/patreonWebhook.ts";
import resend from "../aws/resendWebhook.ts";

async function call(handler: typeof resend, method: string) {
  const res = {
    code: 0,
    status(code: number) {
      res.code = code;
      return res;
    },
    json() {
      return res;
    },
  };
  const req = { method, url: "https://hooks.invalid/", headers: {} };
  await handler(
    req as unknown as VercelRequest,
    res as unknown as VercelResponse,
  );
  return res;
}

beforeEach(() => {
  seen.files.length = 0;
});

describe("aws webhooks", () => {
  it("serves both webhooks without the origin secret", async () => {
    await call(resend, "POST");
    await call(patreon, "POST");
    expect(seen.files).toEqual(["resend", "patreon"]);
  });

  it("answers 404 for any other method", async () => {
    expect((await call(resend, "GET")).code).toBe(404);
    expect((await call(patreon, "GET")).code).toBe(404);
    expect(seen.files).toHaveLength(0);
  });
});
