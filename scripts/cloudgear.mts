// Runs the cloudgear CLI with the environment this deployment needs.
//
//   bun --env-file=.env.cloudgear scripts/cloudgear.mts plan
//   bun --env-file=.env.cloudgear scripts/cloudgear.mts state-bootstrap
//   bun --env-file=.env.cloudgear scripts/cloudgear.mts site-deploy

import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import {
  attachApiOrigin,
  expandPolicyDomain,
  SITE_API_PATTERNS,
} from "./attachedOrigins.mts";
import { headersPolicyConfig, useHeadersPolicy } from "./responseHeaders.mts";

export const REQUIRED_VARS = [
  "ENV_DOMAIN",
  "ENV_ZONE",
  "AWS_ACCOUNT_ID",
  "AWS_PROFILE",
  "AWS_REGION",
  "ENV_SSM_PATH",
  "GANDI_TOKEN",
  "ORIGIN_SECRET",
] as const;

export interface CloudgearEnv {
  domain: string;
  zone: string;
  accountId: string;
  profile: string;
  region: string;
  stateBucket: string;
  stateUrl: string;
}

function value(env: Record<string, string | undefined>, name: string): string {
  return env[name]?.trim() ?? "";
}

export function resolveCloudgearEnv(
  env: Record<string, string | undefined>,
): CloudgearEnv {
  const missing = REQUIRED_VARS.filter((name) => !env[name]?.trim());
  if (missing.length > 0) {
    throw new Error(
      `Missing ${missing.join(", ")}; copy .env.cloudgear.example to .env.cloudgear and fill it in`,
    );
  }
  const accountId = value(env, "AWS_ACCOUNT_ID");
  if (!/^\d{12}$/.test(accountId)) {
    throw new Error("AWS_ACCOUNT_ID must be the 12-digit AWS account id");
  }
  const region = value(env, "AWS_REGION");
  const stateBucket =
    value(env, "CLOUDGEAR_STATE_BUCKET") || `cloudgear-state-${accountId}`;
  return {
    domain: value(env, "ENV_DOMAIN"),
    zone: value(env, "ENV_ZONE"),
    accountId,
    profile: value(env, "AWS_PROFILE"),
    region,
    stateBucket,
    stateUrl: `s3://${stateBucket}/tranquilo-app/?region=${region}`,
  };
}

function aws(cfg: CloudgearEnv, args: string[], allowFailure = false): string {
  const result = spawnSync(
    "aws",
    ["--profile", cfg.profile, "--region", cfg.region, ...args],
    { encoding: "utf8" },
  );
  if (result.status !== 0 && !allowFailure) {
    throw new Error(`aws ${args.join(" ")} failed: ${result.stderr.trim()}`);
  }
  return result.status === 0 ? result.stdout.trim() : "";
}

export function assertAccount(cfg: CloudgearEnv): void {
  const actual = aws(cfg, [
    "sts",
    "get-caller-identity",
    "--query",
    "Account",
    "--output",
    "text",
  ]);
  if (actual !== cfg.accountId) {
    throw new Error(
      `Profile ${cfg.profile} is account ${actual}, not AWS_ACCOUNT_ID ${cfg.accountId}`,
    );
  }
}

function ownedBucket(cfg: CloudgearEnv, bucket: string): boolean {
  const result = spawnSync(
    "aws",
    [
      "--profile",
      cfg.profile,
      "--region",
      cfg.region,
      "s3api",
      "head-bucket",
      "--bucket",
      bucket,
      "--expected-bucket-owner",
      cfg.accountId,
    ],
    { encoding: "utf8" },
  );
  return result.status === 0;
}

export function assertOwnedBucket(cfg: CloudgearEnv, bucket: string): void {
  if (!ownedBucket(cfg, bucket)) {
    throw new Error(
      `Bucket ${bucket} is missing or not owned by account ${cfg.accountId}`,
    );
  }
}

export function bootstrapState(cfg: CloudgearEnv): void {
  const bucket = cfg.stateBucket;
  if (ownedBucket(cfg, bucket)) {
    console.log(`State bucket ${bucket} already exists`);
    return;
  }
  const location =
    cfg.region === "us-east-1"
      ? []
      : ["--create-bucket-configuration", `LocationConstraint=${cfg.region}`];
  aws(cfg, ["s3api", "create-bucket", "--bucket", bucket, ...location]);
  const owned = ["--bucket", bucket, "--expected-bucket-owner", cfg.accountId];
  aws(cfg, [
    "s3api",
    "put-bucket-versioning",
    ...owned,
    "--versioning-configuration",
    "Status=Enabled",
  ]);
  aws(cfg, [
    "s3api",
    "put-bucket-encryption",
    ...owned,
    "--server-side-encryption-configuration",
    JSON.stringify({
      Rules: [
        { ApplyServerSideEncryptionByDefault: { SSEAlgorithm: "AES256" } },
      ],
    }),
  ]);
  aws(cfg, [
    "s3api",
    "put-public-access-block",
    ...owned,
    "--public-access-block-configuration",
    "BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true",
  ]);
  console.log(`Created state bucket ${bucket} (${cfg.stateUrl})`);
}

export function deploySite(cfg: CloudgearEnv): void {
  assertOwnedBucket(cfg, `web.${cfg.domain}`);
  const target = `s3://web.${cfg.domain}`;
  const immutable = "public, max-age=31536000, immutable";
  aws(cfg, [
    "s3",
    "sync",
    "dist/assets",
    `${target}/assets/`,
    "--cache-control",
    immutable,
  ]);
  aws(cfg, [
    "s3",
    "sync",
    "dist",
    `${target}/`,
    "--exclude",
    "assets/*",
    "--delete",
    "--cache-control",
    "no-cache",
  ]);
  console.log(`Uploaded dist/ to ${target}`);
}

export function putHeadersPolicy(cfg: CloudgearEnv): string {
  const name = `site-headers-${cfg.domain.replaceAll(".", "-")}`;
  const vercel = JSON.parse(readFileSync("vercel.json", "utf8"));
  const config = JSON.stringify(
    headersPolicyConfig(name, vercel.headers[0].headers),
  );
  const text = ["--output", "text"];
  const id = aws(cfg, [
    "cloudfront",
    "list-response-headers-policies",
    "--type",
    "custom",
    "--query",
    `ResponseHeadersPolicyList.Items[?ResponseHeadersPolicy.ResponseHeadersPolicyConfig.Name=='${name}'].ResponseHeadersPolicy.Id | [0]`,
    ...text,
  ]);
  const flag = "--response-headers-policy-config";
  if (!id || id === "None") {
    return aws(cfg, [
      "cloudfront",
      "create-response-headers-policy",
      flag,
      config,
      "--query",
      "ResponseHeadersPolicy.Id",
      ...text,
    ]);
  }
  const etag = aws(cfg, [
    "cloudfront",
    "get-response-headers-policy",
    "--id",
    id,
    "--query",
    "ETag",
    ...text,
  ]);
  aws(cfg, [
    "cloudfront",
    "update-response-headers-policy",
    "--id",
    id,
    "--if-match",
    etag,
    flag,
    config,
  ]);
  return id;
}

function main(argv: string[]): number {
  const [command] = argv;
  if (!command) {
    console.error(
      "usage: cloudgear.mts <state-bootstrap | site-deploy | headers-policy | cloudgear args…>",
    );
    return 2;
  }
  let cfg: CloudgearEnv;
  try {
    cfg = resolveCloudgearEnv(process.env);
    if (command !== "generate") assertAccount(cfg);
    if (command === "state-bootstrap") {
      bootstrapState(cfg);
      return 0;
    }
    if (command === "headers-policy") {
      console.log(`RESPONSE_HEADERS_POLICY_ID=${putHeadersPolicy(cfg)}`);
      return 0;
    }
    if (command === "site-deploy") {
      deploySite(cfg);
      return (
        spawnSync(
          "bunx",
          [
            "--no-install",
            "cloudgear",
            "invalidate",
            "--domain",
            `web.${cfg.domain}`,
          ],
          {
            stdio: "inherit",
            env: { ...process.env, CLOUDGEAR_STATE: cfg.stateUrl },
          },
        ).status ?? 1
      );
    }
  } catch (error) {
    console.error((error as Error).message);
    return 1;
  }
  if (command !== "generate") {
    try {
      assertOwnedBucket(cfg, cfg.stateBucket);
    } catch (error) {
      console.error(
        `${(error as Error).message}; run cloudgear:state:bootstrap first`,
      );
      return 1;
    }
  }
  const child = spawnSync("bunx", ["--no-install", "cloudgear", ...argv], {
    stdio: "inherit",
    env: { ...process.env, CLOUDGEAR_STATE: cfg.stateUrl },
  });
  if (command === "generate" && child.status === 0) {
    try {
      const flag = argv.indexOf("--config");
      const file = flag >= 0 ? argv[flag + 1] : "cloudgear.prototxt";
      writeFileSync(
        file,
        useHeadersPolicy(
          expandPolicyDomain(
            attachApiOrigin(readFileSync(file, "utf8"), SITE_API_PATTERNS),
          ),
          value(process.env, "RESPONSE_HEADERS_POLICY_ID"),
        ),
      );
    } catch (error) {
      console.error((error as Error).message);
      return 1;
    }
  }
  return child.status ?? 1;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  process.exit(main(process.argv.slice(2)));
}
