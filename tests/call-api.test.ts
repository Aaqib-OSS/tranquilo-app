import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const seen: { url: string; init?: RequestInit }[] = [];
const state = { failures: 0, calls: 0 };

vi.mock("virtual:cloudgear-api", () => ({
  $api: async () => {
    state.calls += 1;
    if (state.failures > 0) {
      state.failures -= 1;
      throw new Error("setup failed");
    }
    return {
      resolver: {
        urlFor: ({ path, query }: { path: string; query: URLSearchParams }) =>
          `${path}?${query.toString()}`,
      },
      fetch: async (url: string, init?: RequestInit) => {
        seen.push({ url, init });
        return new Response("ok");
      },
    };
  },
}));

import { callApi } from "../src/lib/callApi";

describe("callApi with the cloudgear strategy", () => {
  beforeEach(() => {
    vi.stubEnv("PROVISIONING_STRATEGY", "cloudgear");
  });

  afterEach(() => {
    state.failures = 0;
    vi.unstubAllEnvs();
  });

  it("retries setup after a failure instead of caching it", async () => {
    state.failures = 1;
    await expect(callApi("/api/items")).rejects.toThrow("setup failed");
    await expect(callApi("/api/items")).resolves.toBeInstanceOf(Response);
  });

  it("keeps the path and every repeated query value", async () => {
    seen.length = 0;
    await callApi("/api/items?a=1&a=2&q=x%2Fy", { method: "POST" });
    expect(seen[0].url).toBe("/api/items?a=1&a=2&q=x%2Fy");
    expect(seen[0].init?.method).toBe("POST");
  });

  it("shares one client between warmApi and the first call", async () => {
    vi.resetModules();
    state.failures = 0;
    state.calls = 0;
    const fresh = await import("../src/lib/callApi");
    fresh.warmApi();
    await fresh.callApi("/api/items");
    expect(state.calls).toBe(1);
  });

  it("drops a failed warm-up before any call is made", async () => {
    vi.resetModules();
    state.failures = 1;
    state.calls = 0;
    const fresh = await import("../src/lib/callApi");
    fresh.warmApi();
    await new Promise((resolve) => setTimeout(resolve));
    await expect(fresh.callApi("/api/items")).resolves.toBeInstanceOf(Response);
    expect(state.calls).toBe(2);
  });
});

describe("callApi with the manual strategy", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it.each(["manual", ""])(
    "fetches the path directly when set to %j",
    async (value) => {
      vi.stubEnv("PROVISIONING_STRATEGY", value);
      const direct = vi.fn(async () => new Response("ok"));
      vi.stubGlobal("fetch", direct);
      vi.resetModules();
      state.calls = 0;
      const fresh = await import("../src/lib/callApi");
      fresh.warmApi();
      await fresh.callApi("/api/items?a=1", { method: "POST" });
      expect(direct).toHaveBeenCalledWith("/api/items?a=1", { method: "POST" });
      expect(state.calls).toBe(0);
    },
  );
});
