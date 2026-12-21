import type { VercelRequest, VercelResponse } from "@vercel/node";
import { beforeEach, describe, expect, it, vi } from "vitest";

const seen = vi.hoisted(() => ({ files: [] as string[] }));

vi.mock("../api/webhooks/resend.ts", () => ({
  default: () => seen.files.push("resend"),
}));
vi.mock("../api/webhooks/patreon.ts", () => ({
  default: () => seen.files.push("patreon"),
}));

import handler from "../aws/webhooks.ts";

async function call(method: string, path: string) {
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
  const req = { method, url: `https://hooks.invalid${path}`, headers: {} };
  await handler(
    req as unknown as VercelRequest,
    res as unknown as VercelResponse,
  );
  return res;
}

beforeEach(() => {
  seen.files.length = 0;
});

describe("aws/webhooks", () => {
  it("serves both webhooks without the origin secret", async () => {
    await call("POST", "/api/webhooks/resend");
    await call("POST", "/api/webhooks/patreon");
    expect(seen.files).toEqual(["resend", "patreon"]);
  });

  it("answers 404 for any other path or method", async () => {
    expect((await call("GET", "/api/webhooks/resend")).code).toBe(404);
    expect((await call("POST", "/api/items")).code).toBe(404);
    expect(seen.files).toHaveLength(0);
  });
});
