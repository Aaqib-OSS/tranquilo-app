// When the account UI shows: for everyone once public_ui is on; before
// then, only in a browser that opened an invite or a sign-in link.
import { describe, expect, it } from "vitest";
import { ACCOUNTS_PREVIEW_KEY, accountsUiOn } from "../src/app/accountsFlag";

function memoryStorage(initial: Record<string, string> = {}) {
  const data = { ...initial };
  return {
    data,
    getItem: (k: string) => (k in data ? data[k] : null),
    setItem: (k: string, v: string) => {
      data[k] = v;
    },
  };
}

const url = (s: string) => new URL(`https://tranquilo.art${s}`);

describe("accountsUiOn", () => {
  it("is on for everyone once the UI is public", () => {
    expect(accountsUiOn(url("/"), memoryStorage(), true)).toBe(true);
  });

  it("is off for a visitor who was never invited", () => {
    expect(accountsUiOn(url("/"), memoryStorage(), false)).toBe(false);
  });

  it.each(["/?accounts=1", "/?signin=abc"])(
    "turns on and stays on after %s",
    (path) => {
      const storage = memoryStorage();
      expect(accountsUiOn(url(path), storage, false)).toBe(true);
      expect(accountsUiOn(url("/"), storage, false)).toBe(true);
    },
  );

  it("stays on in a browser that already opened an invite", () => {
    const storage = memoryStorage({ [ACCOUNTS_PREVIEW_KEY]: "1" });
    expect(accountsUiOn(url("/"), storage, false)).toBe(true);
  });

  it("still turns on for a sign-in link when storage is blocked", () => {
    const blocked = {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("blocked");
      },
    };
    expect(accountsUiOn(url("/?signin=abc"), blocked, false)).toBe(true);
    expect(accountsUiOn(url("/"), blocked, false)).toBe(false);
  });
});
