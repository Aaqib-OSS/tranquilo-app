// Runs during module evaluation, before either analytics beacon loads and
// reads the address.
import { takeSignInToken } from "./accountAuth";
import { accountsEnabled } from "./accountsFlag";

export const signInToken: string | null = accountsEnabled()
  ? takeSignInToken(new URL(location.href), (data, unused, url) =>
      history.replaceState(data, unused, url),
    )
  : null;
