// /api/auth end to end against real Postgres (PGlite), with Resend stubbed.
import type { VercelRequest, VercelResponse } from "@vercel/node";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TRANQUILO_CONFIG } from "../lib/config.generated.ts";
import { makeSql } from "./helpers/pg.ts";

type Sql = {
  query(text: string, params?: unknown[]): Promise<Record<string, unknown>[]>;
  $close(): Promise<void>;
};

const db = vi.hoisted(() => ({ sql: null as unknown as Sql }));
vi.mock("../lib/db.ts", () => ({ getSql: () => db.sql }));
vi.mock("../lib/sentry.ts", () => ({
  Sentry: {},
  reportError: vi.fn(),
  reportProblem: vi.fn(),
}));

const { default: handler } = await import("../lib/auth-api.ts");

const FILES = [
  "035_visitor_rate_state.sql",
  "065_visitor_spent.sql",
  "067_user_accounts.sql",
  "069_account_invites.sql",
];

const auth = TRANQUILO_CONFIG.auth as {
  enabled: boolean;
  invite_only: boolean;
  site_origin: string;
  request_min_ms: number;
  resend_cooldown_seconds: number;
};
let sentEmails: { to: string[]; text: string; html?: string }[];

beforeEach(async () => {
  db.sql = await makeSql(FILES);
  auth.enabled = true;
  auth.invite_only = false;
  auth.request_min_ms = 0;
  auth.resend_cooldown_seconds = 0;
  sentEmails = [];
  vi.stubEnv("RESEND_API_KEY", "re_test");
  vi.stubEnv("ITEMS_CURSOR_SECRET", "test-secret");
  vi.stubGlobal(
    "fetch",
    vi.fn(async (_url: string, init: RequestInit) => {
      sentEmails.push(JSON.parse(String(init.body)));
      return new Response(JSON.stringify({ id: "email_1" }), { status: 200 });
    }),
  );
});

afterEach(async () => {
  await db.sql.$close();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

interface Reply {
  statusCode: number;
  headers: Record<string, string | string[]>;
  body: unknown;
}

async function call(
  method: string,
  action: string,
  body: unknown = {},
  headers: Record<string, string> = {},
): Promise<Reply> {
  const res = {
    statusCode: 200,
    headers: {} as Record<string, string | string[]>,
    body: undefined as unknown,
    setHeader(name: string, value: string | string[]) {
      res.headers[name.toLowerCase()] = value;
      return res;
    },
    json(payload: unknown) {
      res.body = payload;
      return res;
    },
  };
  await handler(
    {
      method,
      query: { action },
      body,
      headers: {
        host: "tranquilo.art",
        "content-type": "application/json",
        ...headers,
      },
    } as unknown as VercelRequest,
    res as unknown as VercelResponse,
  );
  return res as Reply;
}

it("refuses a POST that is not JSON", async () => {
  const reply = await call(
    "POST",
    "verify",
    { token: "x" },
    { "content-type": "application/x-www-form-urlencoded" },
  );
  expect(reply.statusCode).toBe(415);
});

function linkToken(): string {
  const text = sentEmails.at(-1)?.text ?? "";
  const match = /\?signin=([A-Za-z0-9_-]+)/.exec(text);
  if (!match) throw new Error("no sign-in link in the email");
  return match[1];
}

function cookiePair(reply: Reply): string {
  const raw = reply.headers["set-cookie"];
  const value = Array.isArray(raw) ? raw[0] : raw;
  return String(value).split(";")[0];
}

async function signIn(email = "mel@example.org"): Promise<string> {
  await call("POST", "request-link", { email });
  const reply = await call("POST", "verify", { token: linkToken() });
  expect(reply.statusCode).toBe(200);
  return cookiePair(reply);
}

describe("/api/auth", () => {
  it("is not found while auth is switched off", async () => {
    auth.enabled = false;
    const reply = await call("POST", "request-link", {
      email: "mel@example.org",
    });
    expect(reply.statusCode).toBe(404);
    expect(sentEmails).toEqual([]);
  });

  it("never lets a response be cached", async () => {
    const reply = await call("GET", "session");
    expect(reply.headers["cache-control"]).toBe("no-store");
  });

  it("rejects an unknown action and a wrong method", async () => {
    expect((await call("POST", "explode")).statusCode).toBe(400);
    expect((await call("POST", "constructor")).statusCode).toBe(400);
    expect((await call("GET", "request-link")).statusCode).toBe(405);
    expect((await call("POST", "session")).statusCode).toBe(405);
  });

  it("emails one sign-in link and rejects a bad address", async () => {
    expect(
      (await call("POST", "request-link", { email: "nope" })).statusCode,
    ).toBe(400);
    const reply = await call("POST", "request-link", {
      email: "mel@example.org",
    });
    expect(reply.statusCode).toBe(200);
    expect(sentEmails).toHaveLength(1);
    expect(sentEmails[0].to).toEqual(["mel@example.org"]);
  });

  it("puts the configured origin in the link even under a forged Host", async () => {
    await call(
      "POST",
      "request-link",
      { email: "mel@example.org" },
      { host: "evil.example", "x-forwarded-host": "evil.example" },
    );
    const text = sentEmails[0].text;
    expect(text).toContain(`${auth.site_origin}/?signin=`);
    expect(text).not.toContain("evil.example");
  });

  it("answers the same for a new and an existing account", async () => {
    await signIn("old@example.org");
    const existing = await call("POST", "request-link", {
      email: "old@example.org",
    });
    const fresh = await call("POST", "request-link", {
      email: "new@example.org",
    });
    expect(existing.statusCode).toBe(fresh.statusCode);
    expect(existing.body).toEqual(fresh.body);
  });

  it("signs in with the emailed token and sets a session cookie", async () => {
    const cookie = await signIn();
    const session = await call("GET", "session", {}, { cookie });
    expect(session.body).toEqual({ user: { email: "mel@example.org" } });
  });

  it("refuses a used or made-up token without setting a cookie", async () => {
    await call("POST", "request-link", { email: "mel@example.org" });
    const token = linkToken();
    await call("POST", "verify", { token });
    for (const t of [token, "made-up", undefined]) {
      const reply = await call("POST", "verify", { token: t });
      expect(reply.statusCode).toBe(400);
      expect(reply.headers["set-cookie"]).toBeUndefined();
    }
  });

  it("reports no user without a valid cookie", async () => {
    expect((await call("GET", "session")).body).toEqual({ user: null });
    expect(
      (await call("GET", "session", {}, { cookie: "tq_session=forged" })).body,
    ).toEqual({ user: null });
  });

  it("signs out: the old cookie stops working and is cleared", async () => {
    const cookie = await signIn();
    const out = await call("POST", "logout", {}, { cookie });
    expect(out.statusCode).toBe(200);
    expect(String(out.headers["set-cookie"])).toMatch(/Max-Age=0/);
    const session = await call("GET", "session", {}, { cookie });
    expect(session.body).toEqual({ user: null });
  });

  it("stops emailing one address once its budget is spent", async () => {
    let limited = false;
    for (let i = 0; i < 50 && !limited; i++) {
      const reply = await call("POST", "request-link", {
        email: "mel@example.org",
      });
      limited = reply.statusCode === 429;
    }
    expect(limited).toBe(true);
    const before = sentEmails.length;
    await call("POST", "request-link", { email: "mel@example.org" });
    expect(sentEmails.length).toBe(before);
  });

  it("does not report success when the email fails to send", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("nope", { status: 500 })),
    );
    const reply = await call("POST", "request-link", {
      email: "mel@example.org",
    });
    expect(reply.statusCode).toBe(502);
  });

  it("sends one email per address within the cooldown", async () => {
    auth.resend_cooldown_seconds = 60;
    for (const ip of ["203.0.113.1", "203.0.113.2"]) {
      const reply = await call(
        "POST",
        "request-link",
        { email: "mel@example.org" },
        { "x-forwarded-for": ip },
      );
      expect(reply.statusCode).toBe(200);
    }
    expect(sentEmails).toHaveLength(1);
  });

  it("counts the address budget per visitor", async () => {
    const ask = (ip: string) =>
      call(
        "POST",
        "request-link",
        { email: "mel@example.org" },
        { "x-forwarded-for": ip },
      );
    let status = 200;
    for (let i = 0; i < 50 && status === 200; i++)
      status = (await ask("203.0.113.1")).statusCode;
    expect(status).toBe(429);
    expect((await ask("203.0.113.2")).statusCode).toBe(200);
  });

  it("sends one email when requests for an address arrive together", async () => {
    auth.resend_cooldown_seconds = 60;
    await Promise.all(
      Array.from({ length: 4 }, (_, i) =>
        call(
          "POST",
          "request-link",
          { email: "mel@example.org" },
          { "x-forwarded-for": `203.0.113.${i + 1}` },
        ),
      ),
    );
    expect(sentEmails).toHaveLength(1);
  });

  it("caps emails to one address across visitors", async () => {
    const { capacity } = TRANQUILO_CONFIG.auth_address_rate_limit;
    const statuses: number[] = [];
    for (let i = 0; i <= capacity; i++) {
      const reply = await call(
        "POST",
        "request-link",
        { email: "mel@example.org" },
        { "x-forwarded-for": `203.0.113.${i + 1}` },
      );
      statuses.push(reply.statusCode);
    }
    expect(statuses.at(-1)).toBe(429);
    expect(sentEmails).toHaveLength(capacity);
  });

  it("keeps the link when the send times out", async () => {
    auth.resend_cooldown_seconds = 60;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_url: string, init: RequestInit) => {
        sentEmails.push(JSON.parse(String(init.body)));
        throw new DOMException("timed out", "TimeoutError");
      }),
    );
    const reply = await call("POST", "request-link", {
      email: "mel@example.org",
    });
    expect(reply.statusCode).toBe(502);
    const verified = await call("POST", "verify", { token: linkToken() });
    expect(verified.statusCode).toBe(200);
  });

  it("keeps the link when the email service errors", async () => {
    const accept = globalThis.fetch;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string, init?: RequestInit) => {
        await accept(url, init);
        return new Response("{}", { status: 503 });
      }),
    );
    const reply = await call("POST", "request-link", {
      email: "mel@example.org",
    });
    expect(reply.statusCode).toBe(502);
    const verified = await call("POST", "verify", { token: linkToken() });
    expect(verified.statusCode).toBe(200);
  });

  it("allows a retry at once after a refused send", async () => {
    auth.resend_cooldown_seconds = 60;
    const accept = globalThis.fetch;
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("{}", { status: 422 })),
    );
    await call("POST", "request-link", { email: "mel@example.org" });
    expect(await db.sql.query("SELECT 1 FROM auth_links")).toEqual([]);
    vi.stubGlobal("fetch", accept);
    await call("POST", "request-link", { email: "mel@example.org" });
    expect(sentEmails).toHaveLength(1);
  });

  describe("while invite-only", () => {
    beforeEach(async () => {
      auth.invite_only = true;
      await db.sql.query(
        "INSERT INTO account_invites (email) VALUES ('mel@example.org')",
      );
    });

    it("emails an invited address whatever its case", async () => {
      await call("POST", "request-link", { email: "Mel@Example.org" });
      expect(sentEmails).toHaveLength(1);
    });

    it("answers an uninvited address the same but sends nothing", async () => {
      const invited = await call("POST", "request-link", {
        email: "mel@example.org",
      });
      const uninvited = await call("POST", "request-link", {
        email: "stranger@example.org",
      });
      expect(uninvited.statusCode).toBe(invited.statusCode);
      expect(uninvited.body).toEqual(invited.body);
      expect(sentEmails.map((m) => m.to)).toEqual([["mel@example.org"]]);
    });

    it("answers both no sooner than the minimum", async () => {
      auth.request_min_ms = 150;
      for (const email of ["mel@example.org", "stranger@example.org"]) {
        const started = Date.now();
        await call("POST", "request-link", { email });
        expect(Date.now() - started).toBeGreaterThanOrEqual(145);
      }
    });

    it("answers the same when the email fails to send", async () => {
      vi.stubGlobal(
        "fetch",
        vi.fn(async () => new Response("nope", { status: 422 })),
      );
      const reply = await call("POST", "request-link", {
        email: "mel@example.org",
      });
      expect(reply.statusCode).toBe(200);
      expect(await db.sql.query("SELECT 1 FROM auth_links")).toEqual([]);
    });

    it("ends the sessions of an address whose invite is removed", async () => {
      const cookie = await signIn();
      await db.sql.query("DELETE FROM account_invites");
      const session = await call("GET", "session", {}, { cookie });
      expect(session.body).toEqual({ user: null });
    });
  });
});
