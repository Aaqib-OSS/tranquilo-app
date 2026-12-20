// lib/sentry.ts calls Sentry.init() at require time (a real network
// client, no test seam), so this is a source-text structural test. This
// project has no visitor accounts, so nothing captured should ever carry
// a name/email/session id/IP -- Sentry's Node SDK auto-instruments
// http/fetch once tracesSampleRate > 0, so these checks keep that
// instrumentation's output PII-free.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const src = readFileSync(
  join(import.meta.dirname, "..", "lib", "sentry.ts"),
  "utf8",
);

describe("lib/sentry.ts PII policy", () => {
  it("turns every dataCollection collector off rather than inheriting the SDK defaults", () => {
    const init = src.slice(src.indexOf("Sentry.init({"));
    for (const key of [
      "userInfo",
      "cookies",
      "httpHeaders",
      "urlQueryParams",
      "databaseQueryData",
      "queues",
      "stackFrameVariables",
    ]) {
      expect(init).toMatch(new RegExp(`${key}:\\s*false`));
    }
    expect(init).toMatch(/httpBodies:\s*\[\]/);
    for (const key of ["graphQL", "genAI", "mcp"]) {
      expect(init).toMatch(new RegExp(`${key}:\\s*\\{[^}]*\\}`));
    }
    expect(init).not.toMatch(/:\s*true/);
  });

  it("scrubs cookies, auth headers and any user object from every event and transaction", () => {
    const scrubber = src.slice(
      src.indexOf("function scrubEvent"),
      src.indexOf("Sentry.init({"),
    );
    expect(scrubber).toContain("delete event.request.cookies");
    expect(scrubber).toContain("delete event.request.headers.cookie");
    expect(scrubber).toContain("delete event.request.headers.authorization");
    expect(scrubber).toContain("delete event.user");

    expect(src).toMatch(/beforeSend:\s*scrubEvent/);
    expect(src).toMatch(/beforeSendTransaction:\s*scrubEvent/);
  });

  it("forwards an optional tags/extra context through to captureException", () => {
    // Without this, a caller's context (e.g. alertOnce's `extra`) has no
    // path into Sentry at all -- captureException doesn't walk arbitrary
    // properties on the passed-in Error.
    const reportErrorSrc = src.slice(src.indexOf("async function reportError"));
    expect(reportErrorSrc).toMatch(
      /Sentry\.captureException\(err,\s*context\)/,
    );
  });

  it("leaves tracing off by default, tunable only via env var", () => {
    // Number(undefined) || 0 === 0 -- tracing stays off unless the env
    // var is set, a sampling/cost decision rather than a code change.
    expect(src).toMatch(
      /tracesSampleRate:\s*Number\(process\.env\.SENTRY_TRACES_SAMPLE_RATE\)\s*\|\|\s*0/,
    );
  });
});
