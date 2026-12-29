import { describe, expect, it } from "vitest";
import {
  attachApiOrigin,
  envRef,
  expandPolicyDomain,
  SITE_API_PATTERNS,
} from "../scripts/attachedOrigins.mts";

const generated = `project: "t"
cdn {
  provider: "aws"
  domain: "web.\${ENV_DOMAIN}"
  bucket: "web.\${ENV_DOMAIN}"
  path: ""
}
`;

function behaviors(config: string) {
  return [
    ...config.matchAll(/path_pattern: (".*")\n {6}behavior: (".*")/g),
  ].map(([, pattern, body]) => ({
    pattern: JSON.parse(pattern) as string,
    body: JSON.parse(JSON.parse(body)) as Record<string, unknown>,
  }));
}

describe("attachApiOrigin", () => {
  const out = attachApiOrigin(generated, SITE_API_PATTERNS);

  it("adds one origin with a behavior per pattern inside the site CDN", () => {
    expect(out.indexOf("attached {")).toBeGreaterThan(out.indexOf("cdn {"));
    expect(out.trimEnd().endsWith("}")).toBe(true);
    expect(behaviors(out).map((b) => b.pattern)).toEqual([
      ...SITE_API_PATTERNS,
    ]);
  });

  it("keeps every host an env reference", () => {
    expect(out).toContain(`api.${envRef("ENV_DOMAIN")}`);
    expect(out).not.toMatch(/api\.[a-z0-9-]+\.(com|art|org|net)/);
  });

  it("matches what cloudgear decodes: ids, patterns and target agree", () => {
    for (const { pattern, body } of behaviors(out)) {
      expect(body.PathPattern).toBe(pattern);
      expect(body.TargetOriginId).toBe("api");
      expect(body.CachePolicyId).toBe("4135ea2d-6df8-44a3-9df3-4b5a84be39ad");
      expect(body.ResponseHeadersPolicyId).toBe(
        "67f7725c-6f97-4210-82d7-5512b31e9d03",
      );
    }
  });

  it("is idempotent", () => {
    expect(attachApiOrigin(out, SITE_API_PATTERNS)).toBe(out);
  });

  it("replaces its own block when the patterns change and keeps other origins", () => {
    const other = `  attached {\n    id: "media"\n    origin: "{}"\n  }\n`;
    const withOther = generated.replace("}\n", `${other}}\n`);
    const first = attachApiOrigin(withOther, ["/a/*"]);
    const second = attachApiOrigin(first, ["/b/*"]);
    expect(behaviors(second).map((b) => b.pattern)).toEqual(["/b/*"]);
    expect(second.match(/id: "api"/g)).toHaveLength(1);
    expect(second).toContain('id: "media"');
  });

  it("sends the origin secret as a reference, never a value", () => {
    expect(out).toContain("x-origin-secret");
    expect(out).toContain(envRef("ORIGIN_SECRET"));
  });

  it("refuses a config without the site CDN first", () => {
    expect(() => attachApiOrigin('project: "t"\n', [])).toThrow(/no cdn/);
    expect(() =>
      attachApiOrigin(generated.replace("web.", "cdn."), []),
    ).toThrow(/site CDN/);
  });
});

describe("SITE_API_PATTERNS", () => {
  it("cover every route the router serves", async () => {
    const groups = ["account", "forms", "images", "items", "pages", "track"];
    const modules = await Promise.all(
      groups.map((group) => import(`../aws/${group}.ts`)),
    );
    const routes = modules.flatMap((m) => Object.keys(m.routes));
    const matchers = SITE_API_PATTERNS.map(
      (pattern) =>
        new RegExp(
          `^${pattern.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*")}$`,
        ),
    );
    for (const key of routes) {
      const path = key.split(" ")[1].replace(/\{\w+\}/g, "x");
      expect(
        matchers.some((m) => m.test(path)),
        key,
      ).toBe(true);
    }
  });
});

describe("expandPolicyDomain", () => {
  it("expands the domain in the image bucket ARN only", () => {
    const arn = "arn:aws:s3:::cdn.prod.$${ENV_DOMAIN}/*";
    expect(expandPolicyDomain(`${arn} $\${HOME}`)).toBe(
      `arn:aws:s3:::cdn.prod.${envRef("ENV_DOMAIN")}/* $\${HOME}`,
    );
  });
});
