// Email sign-in, dispatched on ?action=:
//   POST request-link {email}  emails a one-time sign-in link
//   POST verify {token}        uses the link's token, sets the session cookie
//   POST logout                ends the session and clears the cookie
//   GET  session               { user: { email } | null }
//
// The emailed link opens the site, which posts the token here after a click.
// A link that worked on GET would be spent by mail scanners.
// Answers 404 while [auth].enabled is false; while [auth].invite_only is
// on, only addresses in account_invites are emailed. See lib/auth.ts.
//
// Required env vars: DATABASE_URL, RESEND_API_KEY, ITEMS_CURSOR_SECRET.

import type { VercelRequest, VercelResponse } from "@vercel/node";
import {
  authBudgetOrRespond,
  authEnabled,
  canSignIn,
  claimEmailCooldown,
  clearedSessionCookie,
  consumeLoginLink,
  createLoginLink,
  discardLoginLink,
  endSession,
  inviteOnly,
  normalizeEmail,
  releaseEmailCooldown,
  requestMinMs,
  resolveSession,
  sendSignInEmail,
  sessionCookie,
  sessionTokenFromCookie,
  signInUrl,
  startSession,
} from "./auth.ts";
import { getSql } from "./db.ts";
import type { QuerySql } from "./img-store.ts";
import { isValidEmail } from "./is-valid-email.ts";
import { reportError, reportProblem } from "./sentry.ts";

const METHODS = new Map<string, string>([
  ["request-link", "POST"],
  ["verify", "POST"],
  ["logout", "POST"],
  ["session", "GET"],
]);

function isJson(req: VercelRequest): boolean {
  const type = req.headers?.["content-type"] ?? "";
  return /^application\/json\s*(;|$)/i.test(type);
}

function fail(res: VercelResponse, status: number, error: string) {
  res.statusCode = status;
  res.json({ error });
}

// False when an email was due and could not be sent.
async function emailSignInLink(
  sql: QuerySql,
  apiKey: string,
  email: string,
): Promise<boolean> {
  if (!(await canSignIn(sql, email))) return true;
  // authBudgetOrRespond has already required the secret.
  const secret = process.env.ITEMS_CURSOR_SECRET as string;
  if (!(await claimEmailCooldown(sql, email, secret))) return true;
  const token = await createLoginLink(sql, email);
  const outcome = await sendSignInEmail(apiKey, email, signInUrl(token));
  if (outcome === "sent") return true;
  if (outcome === "refused") {
    await discardLoginLink(sql, token);
    await releaseEmailCooldown(sql, email, secret);
  }
  await reportProblem(
    "auth.email_failed",
    "auth: Resend did not accept a sign-in email",
  );
  return false;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader("Cache-Control", "no-store");
  if (!authEnabled()) return fail(res, 404, "Not found");

  const action = String(req.query?.action ?? "");
  const method = METHODS.get(action);
  if (!method) return fail(res, 400, "Unknown action");
  if (req.method !== method) {
    res.setHeader("Allow", method);
    return fail(res, 405, "Method not allowed");
  }
  // Cross-site forms cannot send JSON without a CORS preflight.
  if (method === "POST" && !isJson(req))
    return fail(res, 415, "Content-Type must be application/json");

  const sql = getSql();
  if (!sql) return fail(res, 503, "Sign-in is unavailable");
  const body = req.body || {};
  const cookieToken = sessionTokenFromCookie(req.headers?.cookie);

  try {
    if (action === "session") {
      const user = await resolveSession(sql, cookieToken);
      res.statusCode = 200;
      res.json({ user: user ? { email: user.email } : null });
      return;
    }

    if (action === "logout") {
      if (cookieToken) await endSession(sql, cookieToken);
      res.setHeader("Set-Cookie", clearedSessionCookie());
      res.statusCode = 200;
      res.json({ ok: true });
      return;
    }

    if (action === "verify") {
      const user = await consumeLoginLink(sql, body.token);
      if (!user)
        return fail(res, 400, "This sign-in link is invalid or expired");
      const token = await startSession(sql, user.userId);
      res.setHeader("Set-Cookie", sessionCookie(token));
      res.statusCode = 200;
      res.json({ user: { email: user.email } });
      return;
    }

    if (!isValidEmail(body.email)) return fail(res, 400, "Invalid email");
    const email = normalizeEmail(body.email);
    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      await reportProblem(
        "auth.not_configured",
        "auth: RESEND_API_KEY is not set",
      );
      return fail(res, 503, "Sign-in is unavailable");
    }
    if (await authBudgetOrRespond(sql, req, email, res)) return;
    const answerAt = Date.now() + requestMinMs();
    let sent = false;
    try {
      sent = await emailSignInLink(sql, apiKey, email);
    } catch (err) {
      if (!inviteOnly()) throw err;
      console.error("auth: unexpected error", err);
      await reportError(err);
    }
    await new Promise((done) => setTimeout(done, answerAt - Date.now()));
    // Invite-only answers stay uniform.
    if (!sent && !inviteOnly())
      return fail(res, 502, "Couldn't send the email right now");
    res.statusCode = 200;
    res.json({ ok: true });
  } catch (err) {
    console.error("auth: unexpected error", err);
    await reportError(err);
    fail(res, 500, "Unexpected server error");
  }
}
