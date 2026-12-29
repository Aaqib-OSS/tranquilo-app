import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { attachedApiOrigin } from "../scripts/attachedOrigins.mts";
import {
  headersPolicyConfig,
  MANAGED_HEADERS_POLICY,
  useHeadersPolicy,
} from "../scripts/responseHeaders.mts";

const { headers } = JSON.parse(readFileSync("vercel.json", "utf8")).headers[0];

describe("headersPolicyConfig", () => {
  it("carries every vercel.json header value", () => {
    const text = JSON.stringify(headersPolicyConfig("p", headers));
    for (const { key, value } of headers) {
      if (key === "X-Content-Type-Options") {
        expect(text).toContain("ContentTypeOptions");
      } else {
        expect(text).toContain(JSON.stringify(value));
      }
    }
  });
});

describe("useHeadersPolicy", () => {
  const id = "0f8fad5b-d9cb-469f-a165-70867728950e";
  const config = `${attachedApiOrigin(["/a", "/b"])}"${MANAGED_HEADERS_POLICY}"`;

  it("replaces the managed policy everywhere", () => {
    const out = useHeadersPolicy(config, id);
    expect(out).not.toContain(MANAGED_HEADERS_POLICY);
    expect(out.split(id)).toHaveLength(4);
  });

  it("keeps the managed policy without an id", () => {
    expect(useHeadersPolicy(config, "")).toBe(config);
  });

  it("rejects a malformed id", () => {
    expect(() => useHeadersPolicy(config, "nope")).toThrow();
  });

  it("matches the policy setup.ts names", () => {
    expect(readFileSync("setup.ts", "utf8")).toContain(MANAGED_HEADERS_POLICY);
  });
});
