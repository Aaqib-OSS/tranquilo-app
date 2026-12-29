import { MANAGED_HEADERS_POLICY } from "./responseHeaders.mts";

const ALL_METHODS = [
  "GET",
  "HEAD",
  "OPTIONS",
  "PUT",
  "POST",
  "PATCH",
  "DELETE",
];
const CACHING_DISABLED = "4135ea2d-6df8-44a3-9df3-4b5a84be39ad";
const ALL_VIEWER_EXCEPT_HOST = "b689b0a8-53d0-40ab-baf2-68738e2966ac";

export const API_ORIGIN_ID = "api";

export const SITE_API_PATTERNS = [
  "/api/*",
  "/v1/*",
  "/v/*",
  "/s/*",
  "/og/*",
  "/img/*",
  "/category/*",
  "/shelf/*",
  "/discover",
  "/sitemap.xml",
  "/pages/volunteer*",
];

const quote = (text: string) => JSON.stringify(text);

/** Cloudgear env reference, replaced from the shell on deploy. */
export const envRef = (name: string) => `\${${name}}`;
const DOMAIN = envRef("ENV_DOMAIN");

export function attachedApiOrigin(patterns: readonly string[]): string {
  const origin = {
    Id: API_ORIGIN_ID,
    DomainName: `api.${DOMAIN}`,
    OriginPath: "",
    CustomHeaders: {
      Quantity: 1,
      Items: [
        { HeaderName: "x-origin-secret", HeaderValue: envRef("ORIGIN_SECRET") },
      ],
    },
    CustomOriginConfig: {
      HTTPPort: 80,
      HTTPSPort: 443,
      OriginProtocolPolicy: "https-only",
      OriginSslProtocols: { Quantity: 1, Items: ["TLSv1.2"] },
      OriginReadTimeout: 30,
      OriginKeepaliveTimeout: 5,
    },
  };
  const behaviors = patterns.map((pattern) => {
    const behavior = {
      PathPattern: pattern,
      TargetOriginId: API_ORIGIN_ID,
      ViewerProtocolPolicy: "redirect-to-https",
      AllowedMethods: {
        Quantity: ALL_METHODS.length,
        Items: ALL_METHODS,
        CachedMethods: { Quantity: 2, Items: ["GET", "HEAD"] },
      },
      CachePolicyId: CACHING_DISABLED,
      OriginRequestPolicyId: ALL_VIEWER_EXCEPT_HOST,
      ResponseHeadersPolicyId: MANAGED_HEADERS_POLICY,
      Compress: true,
    };
    return `    behavior {\n      path_pattern: ${quote(pattern)}\n      behavior: ${quote(JSON.stringify(behavior))}\n    }\n`;
  });
  return `  attached {\n    id: ${quote(API_ORIGIN_ID)}\n    origin: ${quote(JSON.stringify(origin))}\n${behaviors.join("")}  }\n`;
}

/** Adds the api origin to the site CDN block of a generated config; a second call changes nothing. */
export function attachApiOrigin(
  config: string,
  patterns: readonly string[],
): string {
  const lines = config.split("\n");
  const start = lines.indexOf("cdn {");
  if (start < 0) throw new Error("no cdn block in the generated config");
  let end = start + 1;
  while (end < lines.length && lines[end] !== "}") end++;
  const block = lines.slice(start, end);
  if (!block.includes(`  domain: "web.${DOMAIN}"`)) {
    throw new Error(`the first cdn block is not the site CDN (web.${DOMAIN})`);
  }
  let from = end;
  let to = end;
  for (let at = start + 1; at < end; at++) {
    if (lines[at] !== "  attached {") continue;
    let close = at + 1;
    while (lines[close] !== "  }") close++;
    if (lines[at + 1] === `    id: ${quote(API_ORIGIN_ID)}`) {
      from = at;
      to = close + 1;
      break;
    }
    at = close;
  }
  const insert = attachedApiOrigin(patterns).trimEnd().split("\n");
  return [...lines.slice(0, from), ...insert, ...lines.slice(to)].join("\n");
}

// generate escapes "${" in literals; apply expands the single-$ form.
export function expandPolicyDomain(config: string): string {
  const prefix = "arn:aws:s3:::cdn.prod.";
  const ref = envRef("ENV_DOMAIN");
  return config.replaceAll(`${prefix}$${ref}/`, () => `${prefix}${ref}/`);
}
