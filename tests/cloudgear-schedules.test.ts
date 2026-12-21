import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const setup = readFileSync("setup.ts", "utf8");
const vercel = JSON.parse(readFileSync("vercel.json", "utf8")) as {
  crons: { path: string; schedule: string }[];
};

function setupSchedules() {
  const pattern = /\{ cron: cron`([^`]+)`, query: (\{[^}]*\}) \}/g;
  return [...setup.matchAll(pattern)].map(([, cron, query]) => ({
    cron,
    query: Function(`return (${query})`)() as Record<string, string>,
  }));
}

describe("setup.ts schedules", () => {
  it("mirror the crons in vercel.json", () => {
    const expected = vercel.crons.map(({ path, schedule }) => ({
      cron: schedule,
      query: Object.fromEntries(
        new URL(path, "https://x.invalid").searchParams,
      ),
    }));
    expect(setupSchedules()).toEqual(expected);
  });
});

describe("setup.ts routes", () => {
  it("register exactly the routes the router serves", async () => {
    const { routes } = await import("../aws/router.ts");
    const registered = [
      ...setup.matchAll(
        /\.url\("(GET|POST)", "([^"]+)", "\.\/aws\/router\.ts"/g,
      ),
    ].map(([, method, path]) => `${method} ${path}`);
    expect(registered.sort()).toEqual([...routes.keys()].sort());
  });

  it("register the webhooks on their own unsigned function", () => {
    const hooks = [
      ...setup.matchAll(
        /\.url\("POST", "(\/api\/webhooks\/[^"]+)", "([^"]+)", \{([^\n]*)\}\)/g,
      ),
    ];
    expect(hooks.map(([, path]) => path).sort()).toEqual([
      "/api/webhooks/patreon",
      "/api/webhooks/resend",
    ]);
    for (const [, , file, options] of hooks) {
      expect(file).toBe("./aws/webhooks.ts");
      expect(options).toContain('authenticated: "none"');
    }
  });

  it("serve the API through a CDN without a certificate on the router", () => {
    expect(setup).toContain('authenticated: "iam"');
    expect(setup).toContain('new CDN("aws", cert, { webAcl: true, router })');
    expect(setup).not.toMatch(/new FunctionRouter\("aws", \{[^}]*cert:/);
  });

  it("bind the variables the handlers fall back on", () => {
    for (const name of [
      "CANONICAL_ORIGIN",
      "RESEND_FROM_EMAIL",
      "OPS_ALERT_EMAIL",
    ]) {
      expect(setup).toContain(`${name}: "${name}"`);
    }
  });

  it("serve the site without an empty root object", () => {
    const site = setup.slice(0, setup.indexOf("const $api"));
    expect(site).not.toContain("default_root_object");
  });
});
