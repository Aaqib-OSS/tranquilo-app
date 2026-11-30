// Before public_ui, the account UI shows only in a browser that opened an
// invite (/?accounts=1) or a sign-in link, and is remembered there.
// Hiding it is not access control: lib/auth.ts's invite list is.
import { TRANQUILO_CONFIG } from "../data/config.generated";

export const ACCOUNTS_PREVIEW_KEY = "tranquilo:accounts-preview";

type PreviewStorage = Pick<Storage, "getItem" | "setItem">;

export function accountsUiOn(
  url: URL,
  storage: PreviewStorage,
  publicUi: boolean,
): boolean {
  if (publicUi) return true;
  const invited =
    url.searchParams.has("accounts") || url.searchParams.has("signin");
  try {
    if (invited) storage.setItem(ACCOUNTS_PREVIEW_KEY, "1");
    return invited || storage.getItem(ACCOUNTS_PREVIEW_KEY) === "1";
  } catch (_e) {
    return invited;
  }
}

let cached: boolean | null = null;

export function accountsEnabled(): boolean {
  if (cached === null) {
    const { enabled, public_ui } = TRANQUILO_CONFIG.auth;
    try {
      cached = accountsUiOn(
        new URL(location.href),
        localStorage,
        enabled && public_ui,
      );
    } catch (_e) {
      cached = false;
    }
  }
  return cached;
}
