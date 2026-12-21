// Signed-in saves: the server board behind the same synchronous interface
// the save button already uses, and the one-time move of browser saves.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AccountCollection, signInSaves } from "../src/app/AccountCollection";
import { CollectionStore } from "../src/app/CollectionStore";

vi.mock("../src/lib/callApi", () => ({
  callApi: (...args: Parameters<typeof fetch>) => fetch(...args),
}));

const KEY = "tranquilo:collection";
let store: Record<string, string>;
let calls: { url: string; body: unknown }[];
let respond: (url: string, body: unknown) => Response;

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status });
}

beforeEach(() => {
  store = {};
  calls = [];
  respond = () => json({ ok: true });
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => (k in store ? store[k] : null),
    setItem: (k: string, v: string) => {
      store[k] = v;
    },
    removeItem: (k: string) => {
      delete store[k];
    },
  });
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      const body = init?.body ? JSON.parse(String(init.body)) : undefined;
      calls.push({ url, body });
      return respond(url, body);
    }),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function localStore(): CollectionStore {
  return new CollectionStore(KEY, ["met", "commons"], {
    resolveItemsByIds: () => Promise.resolve(),
    getItemSource: () => undefined,
  });
}

const flush = () => new Promise((r) => setTimeout(r, 0));

describe("AccountCollection", () => {
  it("answers from the board without a request", () => {
    const saves = new AccountCollection(7, ["met:1", "met:2"]);
    expect(saves.isCollected({ source: "met", id: "1" })).toBe(true);
    expect(saves.isCollected({ source: "met", id: "3" })).toBe(false);
    expect(saves.count()).toBe(2);
    expect(saves.getAll()).toEqual(["met:1", "met:2"]);
    expect(calls).toEqual([]);
  });

  it("saves and unsaves at once and tells the server", async () => {
    const saves = new AccountCollection(7, []);
    expect(saves.toggle({ source: "met", id: "1" })).toBe(true);
    expect(saves.count()).toBe(1);
    expect(saves.toggle({ source: "met", id: "1" })).toBe(false);
    expect(saves.count()).toBe(0);
    await flush();
    expect(calls).toEqual([
      {
        url: "/api/boards?action=add",
        body: { boardId: 7, itemId: "met:1" },
      },
      {
        url: "/api/boards?action=remove",
        body: { boardId: 7, itemId: "met:1" },
      },
    ]);
  });

  it("undoes a save the server refused and reports why", async () => {
    respond = () => json({ error: "board_full" }, 409);
    const onRejected = vi.fn();
    const saves = new AccountCollection(7, [], onRejected);
    saves.toggle({ source: "met", id: "1" });
    await flush();
    expect(saves.count()).toBe(0);
    expect(onRejected).toHaveBeenCalledWith("full");
  });

  it("undoes an unsave the network lost", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new TypeError("offline");
      }),
    );
    const onRejected = vi.fn();
    const saves = new AccountCollection(7, ["met:1"], onRejected);
    saves.toggle({ source: "met", id: "1" });
    await flush();
    expect(saves.isCollected({ source: "met", id: "1" })).toBe(true);
    expect(onRejected).toHaveBeenCalledWith("failed");
  });
});

describe("signInSaves", () => {
  const board = { id: 7, name: "Saved", itemIds: ["met:1", "met:2"] };

  it("moves browser saves to the account and keeps what it could not", async () => {
    store[KEY] = JSON.stringify(["met:1", "met:2", "12345"]);
    respond = (url) =>
      url.includes("import")
        ? json({ added: 2, skipped: ["12345"] })
        : json({ boards: [board] });
    const saves = await signInSaves(localStore());
    expect(calls[0]).toEqual({
      url: "/api/boards?action=import",
      body: { itemIds: ["met:1", "met:2", "12345"] },
    });
    expect(JSON.parse(store[KEY])).toEqual(["12345"]);
    expect(saves?.getAll()).toEqual(["met:1", "met:2"]);
  });

  it("leaves browser saves alone when the import fails", async () => {
    store[KEY] = JSON.stringify(["met:1"]);
    respond = (url) =>
      url.includes("import")
        ? json({ error: "x" }, 500)
        : json({ boards: [board] });
    await signInSaves(localStore());
    expect(JSON.parse(store[KEY])).toEqual(["met:1"]);
  });

  it("skips the import when the browser has no saves", async () => {
    respond = () => json({ boards: [board] });
    await signInSaves(localStore());
    expect(calls.map((c) => c.url)).toEqual(["/api/boards?action=list"]);
  });

  it("gives no account saves when the boards cannot be read", async () => {
    respond = () => json({ error: "x" }, 500);
    expect(await signInSaves(localStore())).toBeNull();
  });
});
