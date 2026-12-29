// Browser calls to /api/auth. The emailed link opens the site with
// ?signin=<token>; the page POSTs the token after a click, so a mail scanner
// that prefetches the link never spends it.

import { callApi } from "../lib/callApi.ts";

export type LinkOutcome = "sent" | "invalid" | "limited" | "failed";

async function post(action: string, body: unknown = {}): Promise<Response> {
  return callApi(`/api/auth?action=${action}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

async function userEmail(res: Response): Promise<string | null> {
  if (!res.ok) return null;
  const data = (await res.json()) as { user?: { email?: string } | null };
  return data.user?.email ?? null;
}

export async function requestSignInLink(email: string): Promise<LinkOutcome> {
  try {
    const res = await post("request-link", { email });
    if (res.ok) return "sent";
    if (res.status === 400) return "invalid";
    if (res.status === 429) return "limited";
    return "failed";
  } catch (_e) {
    return "failed";
  }
}

export async function verifySignIn(token: string): Promise<string | null> {
  try {
    return await userEmail(await post("verify", { token }));
  } catch (_e) {
    return null;
  }
}

export async function currentUser(): Promise<string | null> {
  try {
    return await userEmail(await fetch("/api/auth?action=session"));
  } catch (_e) {
    return null;
  }
}

export async function signOut(): Promise<void> {
  try {
    await post("logout");
  } catch (_e) {
    // The cookie expires on its own; the page still signs out locally.
  }
}

// Removed from the address bar before anything else runs, so the token
// never lands in history, a shared link, or analytics.
export function takeSignInToken(
  url: URL,
  replaceState: (data: null, unused: string, url: string) => void,
): string | null {
  const token = url.searchParams.get("signin");
  if (token === null) return null;
  url.searchParams.delete("signin");
  replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
  return token;
}
