// The account UI also shows in a browser holding this key, so the flow can
// be tried before launch. /api/auth still answers 404 until auth.enabled.
import { TRANQUILO_CONFIG } from "../data/config.generated";

export const ACCOUNTS_PREVIEW_KEY = "tranquilo:accounts-preview";

export function accountsEnabled(): boolean {
  if (TRANQUILO_CONFIG.auth.enabled) return true;
  try {
    return localStorage.getItem(ACCOUNTS_PREVIEW_KEY) === "1";
  } catch (_e) {
    return false;
  }
}
