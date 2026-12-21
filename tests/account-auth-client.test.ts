// The browser side of email sign-in: what each /api/auth answer means to
// the account dialog, and taking the one-time token out of the address bar.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  currentUser,
  requestSignInLink,
  signOut,
  takeSignInToken,
  verifySignIn,
} from "../src/app/accountAuth";

vi.mock("../src/lib/callApi", () => ({
  callApi: (...args: Parameters<typeof fetch>) => fetch(...args),
}));

let calls: { url: string; method?: string; body: unknown }[];
let status: number;
let payload: unknown;

beforeEach(() => {
  calls = [];
  status = 200;
  payload = { ok: true };
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      calls.push({
        url,
        method: init?.method,
        body: init?.body ? JSON.parse(String(init.body)) : undefined,
      });
      return new Response(JSON.stringify(payload), { status });
    }),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("requestSignInLink", () => {
  it.each([
    [200, "sent"],
    [400, "invalid"],
    [429, "limited"],
    [502, "failed"],
    [503, "failed"],
  ])("reads %i as %s", async (code, outcome) => {
    status = code;
    expect(await requestSignInLink("mel@example.org")).toBe(outcome);
    expect(calls[0]).toEqual({
      url: "/api/auth?action=request-link",
      method: "POST",
      body: { email: "mel@example.org" },
    });
  });

  it("reads a lost network as failed", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new TypeError("offline");
      }),
    );
    expect(await requestSignInLink("mel@example.org")).toBe("failed");
  });
});

describe("verifySignIn", () => {
  it("returns the signed-in email", async () => {
    payload = { user: { email: "mel@example.org" } };
    expect(await verifySignIn("tok")).toBe("mel@example.org");
    expect(calls[0].body).toEqual({ token: "tok" });
  });

  it("returns null for a refused token", async () => {
    status = 400;
    payload = { error: "x" };
    expect(await verifySignIn("tok")).toBeNull();
  });
});

describe("currentUser and signOut", () => {
  it("reads the session", async () => {
    payload = { user: { email: "mel@example.org" } };
    expect(await currentUser()).toBe("mel@example.org");
    payload = { user: null };
    expect(await currentUser()).toBeNull();
  });

  it("posts the sign-out", async () => {
    await signOut();
    expect(calls[0]).toMatchObject({
      url: "/api/auth?action=logout",
      method: "POST",
    });
  });
});

describe("takeSignInToken", () => {
  it("returns the token and removes it from the address", () => {
    const replaceState = vi.fn();
    const token = takeSignInToken(
      new URL("https://tranquilo.art/?signin=abc_-1&lang=pt"),
      replaceState,
    );
    expect(token).toBe("abc_-1");
    expect(replaceState).toHaveBeenCalledWith(null, "", "/?lang=pt");
  });

  it("leaves an address without a token alone", () => {
    const replaceState = vi.fn();
    expect(
      takeSignInToken(new URL("https://tranquilo.art/v/x"), replaceState),
    ).toBeNull();
    expect(replaceState).not.toHaveBeenCalled();
  });
});
