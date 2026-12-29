import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const setup = readFileSync("setup.ts", "utf8");
const vercel = JSON.parse(readFileSync("vercel.json", "utf8")) as {
  crons: { path: string; schedule: string }[];
};

const secretsOf = Object.fromEntries(
  [...setup.matchAll(/const (\w+)Env = secretEnv\((\[[^\]]*\])\);/g)].map(
    ([, name, list]) => [
      name,
      [...list.matchAll(/"([^"]+)"/g)].map(([, secret]) => secret),
    ],
  ),
);

const registered = [
  ...setup.matchAll(
    /\.url\("(GET|POST)", "([^"]+)", "\.\/aws\/(\w+)\.ts"[^\n]*env: (\w+)Env \}\)/g,
  ),
].map(([, method, path, file, env]) => ({
  route: `${method} ${path}`,
  file,
  env,
}));

const routed = ["account", "forms", "images", "items", "pages", "track"];

// Names read outside a handler's own bindings, or set by the runtime.
const UNBOUND = new Set([
  "AWS_LAMBDA_FUNCTION_NAME",
  "BLOB_USAGE_SOFT_CAP_BYTES",
  "FIREWALL_BYPASS_TOKEN",
  "IMG_ADMIT_FASTPATH_REQUESTS",
  "IMG_ADMIT_FASTPATH_WINDOW_SECONDS",
  "NODE_ENV",
  "PRINT_REGION_DEV_COUNTRY",
  "VERCEL",
]);

function envReadBy(file: string, seen = new Set<string>()): Set<string> {
  const names = new Set<string>();
  if (seen.has(file)) return names;
  seen.add(file);
  const text = readFileSync(file, "utf8");
  for (const [, name] of text.matchAll(/process\.env\.([A-Z0-9_]+)/g))
    names.add(name);
  const runtime = text.replace(/^import type .*$/gm, "");
  for (const [, target] of runtime.matchAll(
    /(?:from\s+|import\(\s*)"(\.[^"]+\.ts)"/g,
  ))
    for (const name of envReadBy(path.join(path.dirname(file), target), seen))
      names.add(name);
  return names;
}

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
  it.each(routed)(
    "register exactly the routes aws/%s.ts serves",
    async (file) => {
      const { routes } = await import(`../aws/${file}.ts`);
      expect(
        registered
          .filter((r) => r.file === file)
          .map((r) => r.route)
          .sort(),
      ).toEqual(Object.keys(routes).sort());
    },
  );

  it("register each webhook on its own unsigned function", () => {
    const hooks = [
      ...setup.matchAll(
        /\.url\("POST", "(\/api\/webhooks\/[^"]+)", "([^"]+)", \{([^\n]*)\}\)/g,
      ),
    ];
    expect(hooks.map(([, hook, file]) => [hook, file]).sort()).toEqual([
      ["/api/webhooks/patreon", "./aws/patreonWebhook.ts"],
      ["/api/webhooks/resend", "./aws/resendWebhook.ts"],
    ]);
    for (const [, , , options] of hooks) {
      expect(options).toContain('authenticated: "none"');
    }
  });

  it("serve the API through a CDN without a certificate on the router", () => {
    expect(setup).toContain('authenticated: "iam"');
    expect(setup).toContain('new CDN("aws", cert, { webAcl: true, router,');
    expect(setup).not.toMatch(/new FunctionRouter\("aws", \{[^}]*cert:/);
  });

  it("bind the variables the handlers fall back on", () => {
    for (const name of [
      "CANONICAL_ORIGIN",
      "RESEND_FROM_EMAIL",
      "OPS_ALERT_EMAIL",
    ]) {
      expect(Object.values(secretsOf).flat()).toContain(name);
    }
  });

  it("bind each function its own file's secrets", () => {
    for (const { file, env } of registered) expect(env).toBe(file);
  });

  it.each([...routed, "patreonWebhook", "resendWebhook"])(
    "give aws/%s.ts no secret its code does not read",
    (file) => {
      const reads = envReadBy(`aws/${file}.ts`);
      const dynamic = file === "images" ? /^(S3_|IMG_CDN_)/ : /^$/;
      const unread = secretsOf[file].filter(
        (name) => !reads.has(name) && !dynamic.test(name),
      );
      expect(unread).toEqual([]);
    },
  );

  it.each([...routed, "patreonWebhook", "resendWebhook"])(
    "bind every variable aws/%s.ts reads, or list it as optional",
    (file) => {
      const [, list] = /optionalEnv: \[([^\]]*)\]/.exec(setup) ?? [];
      const missing = [...envReadBy(`aws/${file}.ts`)].filter(
        (name) =>
          !secretsOf[file].includes(name) &&
          !UNBOUND.has(name) &&
          !list.includes(`"${name}"`),
      );
      expect(missing).toEqual([]);
    },
  );

  const MAIL = ["RESEND_API_KEY", "RESEND_FROM_EMAIL"];
  const NOTIFY = [...MAIL, "SUBMIT_NOTIFY_EMAIL", "OPS_ALERT_EMAIL"];
  it.each([
    ["account", [...MAIL, "AUTH_SITE_ORIGIN"]],
    ["forms", NOTIFY],
    ["items", [...NOTIFY, "GELATO_KEY"]],
    [
      "images",
      ["BLOB_READ_WRITE_TOKEN", "IMG_CDN_BASE_URL", "S3_BUCKET", "S3_REGION"],
    ],
    ["resendWebhook", [...NOTIFY, "RESEND_WEBHOOK_SECRET"]],
    ["patreonWebhook", ["DATABASE_URL", "PATREON_WEBHOOK_SECRET"]],
  ])("bind aws/%s.ts the secrets it cannot work without", (file, needed) => {
    expect(secretsOf[file]).toEqual(expect.arrayContaining(needed));
  });

  it("keep provider keys on the function that calls the provider", () => {
    const holders = (name: string) =>
      Object.keys(secretsOf).filter((file) => secretsOf[file].includes(name));
    expect(holders("GELATO_KEY")).toEqual(["items"]);
    expect(holders("S3_SECRET_ACCESS_KEY")).toEqual([]);
    expect(holders("BLOB_READ_WRITE_TOKEN")).toEqual(["images"]);
    expect(holders("PATREON_WEBHOOK_SECRET")).toEqual(["patreonWebhook"]);
    expect(holders("RESEND_WEBHOOK_SECRET")).toEqual(["resendWebhook"]);
  });

  it("set the managed security headers on the API and image CDNs", () => {
    const api = setup.slice(setup.indexOf("const $api"));
    expect(
      api.match(
        /response_headers_policy: "67f7725c-6f97-4210-82d7-5512b31e9d03"/g,
      ),
    ).toHaveLength(2);
  });

  it("serve the site without an empty root object", () => {
    const site = setup.slice(0, setup.indexOf("const $api"));
    expect(site).not.toContain("default_root_object");
  });
});

describe("setup.ts storage", () => {
  it("give image functions a role instead of storage keys", () => {
    expect(setup).toContain('"env.S3_USE_ROLE": "1"');
    expect(setup.match(/policies: imageObjects/g)).toHaveLength(2);
    expect(setup).not.toContain("S3_SECRET_ACCESS_KEY");
  });
});
