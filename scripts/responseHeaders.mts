// CloudFront response headers policy built from vercel.json.

export const MANAGED_HEADERS_POLICY = "67f7725c-6f97-4210-82d7-5512b31e9d03";

export interface Header {
  key: string;
  value: string;
}

export function headersPolicyConfig(name: string, headers: Header[]) {
  const security: Record<string, unknown> = {
    StrictTransportSecurity: {
      Override: true,
      AccessControlMaxAgeSec: 31536000,
    },
    FrameOptions: { Override: true, FrameOption: "DENY" },
  };
  const custom: { Header: string; Value: string; Override: boolean }[] = [];
  for (const { key, value } of headers) {
    switch (key.toLowerCase()) {
      case "content-security-policy":
        security.ContentSecurityPolicy = {
          Override: true,
          ContentSecurityPolicy: value,
        };
        break;
      case "x-content-type-options":
        security.ContentTypeOptions = { Override: true };
        break;
      case "referrer-policy":
        security.ReferrerPolicy = { Override: true, ReferrerPolicy: value };
        break;
      default:
        custom.push({ Header: key, Value: value, Override: true });
    }
  }
  return {
    Name: name,
    Comment: "Mirrors the headers in vercel.json",
    SecurityHeadersConfig: security,
    CustomHeadersConfig: { Quantity: custom.length, Items: custom },
  };
}

export function useHeadersPolicy(config: string, id: string): string {
  if (!id) return config;
  if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(id)) {
    throw new Error("RESPONSE_HEADERS_POLICY_ID is not a policy id");
  }
  return config.replaceAll(MANAGED_HEADERS_POLICY, id);
}
