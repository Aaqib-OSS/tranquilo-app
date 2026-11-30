-- Addresses allowed to sign in while [auth].invite_only is on. Added and
-- removed by hand; removing a row also ends that address's sessions,
-- since lib/auth.ts checks it on every session lookup. Idempotent.

CREATE TABLE IF NOT EXISTS account_invites (
  email       TEXT        PRIMARY KEY CHECK (email = lower(btrim(email))),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
