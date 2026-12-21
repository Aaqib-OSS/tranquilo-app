import { describe, expect, it } from "vitest";
import { REQUIRED_VARS, resolveCloudgearEnv } from "../scripts/cloudgear.mts";

const valid = {
  ENV_DOMAIN: "example.com",
  ENV_ZONE: "example.com",
  AWS_ACCOUNT_ID: "123456789012",
  AWS_PROFILE: "my-profile",
  AWS_REGION: "eu-west-1",
  ENV_SSM_PATH: "/cloudgear/example",
  GANDI_TOKEN: "token",
  ORIGIN_SECRET: "secret",
};

describe("resolveCloudgearEnv", () => {
  it("derives the state location from account and region", () => {
    const cfg = resolveCloudgearEnv(valid);
    expect(cfg.stateBucket).toBe("cloudgear-state-123456789012");
    expect(cfg.stateUrl).toBe(
      "s3://cloudgear-state-123456789012/tranquilo-app/?region=eu-west-1",
    );
  });

  it("honours an explicit state bucket", () => {
    const cfg = resolveCloudgearEnv({
      ...valid,
      CLOUDGEAR_STATE_BUCKET: "my-state",
    });
    expect(cfg.stateUrl).toContain("s3://my-state/");
  });

  it.each(REQUIRED_VARS)("rejects a missing %s", (name) => {
    expect(() => resolveCloudgearEnv({ ...valid, [name]: "" })).toThrow(name);
  });

  it("rejects a malformed account id", () => {
    expect(() =>
      resolveCloudgearEnv({ ...valid, AWS_ACCOUNT_ID: "12345" }),
    ).toThrow("12-digit");
  });
});
