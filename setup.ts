import { DNS } from "@cloudgear/dns";
import { SecretStore } from "@cloudgear/secrets";
import { cron, env } from "@cloudgear/core";
import { BlobStore } from "@cloudgear/blob";
import { Cert, CDN } from "@cloudgear/cdn";
import { FunctionRouter, VercelResponse } from "@cloudgear/functions";
import { Policy } from "@cloudgear/iam";

const domain = env`ENV_DOMAIN`;
const zone = env`ENV_ZONE`;
const region = env`AWS_REGION`;

// scripts/cloudgear.mts expands the domain after generate.
const imageObjects = new Policy("aws", {
  name: "image-objects",
  document: {
    Version: "2012-10-17",
    Statement: [
      {
        Effect: "Allow",
        Action: ["s3:GetObject", "s3:PutObject"],
        Resource: "arn:aws:s3:::cdn.prod.${ENV_DOMAIN}/*",
      },
    ],
  },
});

const $web = async () => {
  const dns = new DNS("gandi", `web.${domain}`, { zone });
  const cert = new Cert("aws", dns);
  const bucket = new BlobStore("aws", `s3://web.${domain}`);
  const cdn = new CDN(
    "aws",
    cert,
    { webAcl: true, bucket, options: {
      // AWS managed SecurityHeadersPolicy; cloudgear needs the literal.
      response_headers_policy: "67f7725c-6f97-4210-82d7-5512b31e9d03",
    } }
  );
  await cdn.url();

  return cdn;
};

const $api = async () => {
  const secrets = new SecretStore("aws", { service: "ssm" });
  const secretEnv = secrets.path(env`ENV_SSM_PATH`);
  const dns = new DNS("gandi", `api.${domain}`, { zone });
  const cert = new Cert("aws", dns);

  // One function per file in aws/, each with only the secrets it reads.
  const accountEnv = secretEnv([
    "AUTH_SITE_ORIGIN",
    "DATABASE_URL",
    "ITEMS_CURSOR_SECRET",
    "ORIGIN_SECRET",
    "RESEND_API_KEY",
    "RESEND_FROM_EMAIL",
    "SENTRY_DSN",
    "SENTRY_TRACES_SAMPLE_RATE",
    "VERCEL_ENV",
  ]);
  const itemsEnv = secretEnv([
    "DATABASE_READ_URL",
    "DATABASE_URL",
    "GELATO_KEY",
    "ITEMS_CURSOR_SECRET",
    "OPS_ALERT_EMAIL",
    "ORIGIN_SECRET",
    "RESEND_API_KEY",
    "RESEND_FROM_EMAIL",
    "SENTRY_DSN",
    "SENTRY_TRACES_SAMPLE_RATE",
    "SUBMIT_NOTIFY_EMAIL",
    "VERCEL_ENV",
  ]);
  const formsEnv = secretEnv([
    "CANONICAL_ORIGIN",
    "DATABASE_URL",
    "ITEMS_CURSOR_SECRET",
    "OPS_ALERT_EMAIL",
    "ORIGIN_SECRET",
    "RESEND_API_KEY",
    "RESEND_FROM_EMAIL",
    "SENTRY_DSN",
    "SENTRY_TRACES_SAMPLE_RATE",
    "SUBMIT_NOTIFY_EMAIL",
    "VERCEL_ENV",
  ]);
  const trackEnv = secretEnv([
    "DATABASE_URL",
    "ITEMS_CURSOR_SECRET",
    "ORIGIN_SECRET",
    "SENTRY_DSN",
    "SENTRY_TRACES_SAMPLE_RATE",
    "VERCEL_ENV",
  ]);
  const imagesEnv = secretEnv([
    "BLOB_READ_WRITE_TOKEN",
    "DATABASE_READ_URL",
    "DATABASE_URL",
    "IMG_CDN_BASE_URL",
    "ITEMS_CURSOR_SECRET",
    "ORIGIN_SECRET",
    "S3_BUCKET",
    "S3_REGION",
    "SENTRY_DSN",
    "SENTRY_TRACES_SAMPLE_RATE",
    "VERCEL_ENV",
  ]);
  const pagesEnv = secretEnv([
    "CANONICAL_ORIGIN",
    "DATABASE_READ_URL",
    "DATABASE_URL",
    "ITEMS_CURSOR_SECRET",
    "ORIGIN_SECRET",
    "SENTRY_DSN",
    "SENTRY_TRACES_SAMPLE_RATE",
    "VERCEL_ENV",
  ]);
  const resendWebhookEnv = secretEnv([
    "OPS_ALERT_EMAIL",
    "RESEND_API_KEY",
    "RESEND_FROM_EMAIL",
    "RESEND_WEBHOOK_SECRET",
    "SENTRY_DSN",
    "SENTRY_TRACES_SAMPLE_RATE",
    "SUBMIT_NOTIFY_EMAIL",
    "VERCEL_ENV",
  ]);
  const patreonWebhookEnv = secretEnv([
    "DATABASE_URL",
    "PATREON_WEBHOOK_SECRET",
    "SENTRY_DSN",
    "SENTRY_TRACES_SAMPLE_RATE",
    "VERCEL_ENV",
  ]);

  const router = new FunctionRouter("aws", {
    authenticated: "iam",
    mode: "remote",
    region,
    functionOptions: { "env.S3_USE_ROLE": "1" },
    optionalEnv: [
      "BLOB_USAGE_SOFT_CAP_BYTES",
      "FIREWALL_BYPASS_TOKEN",
      "IMG_ADMIT_FASTPATH_REQUESTS",
      "IMG_ADMIT_FASTPATH_WINDOW_SECONDS",
      "PRINT_REGION_DEV_COUNTRY",
      "VERCEL_TEAM_ID",
      // The shared rate limiter names these; only some functions send mail.
      "OPS_ALERT_EMAIL",
      "RESEND_API_KEY",
      "RESEND_FROM_EMAIL",
      "SENTRY_DSN",
      "SUBMIT_NOTIFY_EMAIL",
    ],
  })
    .url("GET", "/api/auth", "./aws/account.ts", { name: "get-api-auth", include: ["./dist/index.html"], request: true, response: VercelResponse, env: accountEnv })
    .url("POST", "/api/auth", "./aws/account.ts", { name: "post-api-auth", include: ["./dist/index.html"], request: true, response: VercelResponse, env: accountEnv })
    .url("GET", "/api/boards", "./aws/account.ts", { name: "get-api-boards", include: ["./dist/index.html"], request: true, response: VercelResponse, env: accountEnv })
    .url("POST", "/api/boards", "./aws/account.ts", { name: "post-api-boards", include: ["./dist/index.html"], request: true, response: VercelResponse, env: accountEnv })
    .url("GET", "/api/items", "./aws/items.ts", { name: "get-api-items", include: ["./dist/index.html"], request: true, response: VercelResponse, env: itemsEnv })
    .url("GET", "/v1/items", "./aws/items.ts", { name: "get-v1-items", include: ["./dist/index.html"], request: true, response: VercelResponse, env: itemsEnv })
    .url("POST", "/api/submit-collection", "./aws/forms.ts", { name: "post-api-submit-collection", include: ["./dist/index.html"], request: true, response: VercelResponse, env: formsEnv })
    .url("POST", "/api/subscribe", "./aws/forms.ts", { name: "post-api-subscribe", include: ["./dist/index.html"], request: true, response: VercelResponse, env: formsEnv })
    .url("POST", "/api/track", "./aws/track.ts", { name: "post-api-track", include: ["./dist/index.html"], request: true, response: VercelResponse, env: trackEnv })
    .url("POST", "/api/webhooks/resend", "./aws/resendWebhook.ts", { name: "post-api-webhooks-resend", authenticated: "none", request: true, response: VercelResponse, env: resendWebhookEnv })
    .url("POST", "/api/webhooks/patreon", "./aws/patreonWebhook.ts", { name: "post-api-webhooks-patreon", authenticated: "none", request: true, response: VercelResponse, env: patreonWebhookEnv })
    .url("GET", "/sitemap.xml", "./aws/pages.ts", { name: "get-sitemap-xml", include: ["./dist/index.html"], request: true, response: VercelResponse, env: pagesEnv })
    .url("GET", "/v/{slug}", "./aws/pages.ts", { name: "get-v-slug", include: ["./dist/index.html"], request: true, response: VercelResponse, env: pagesEnv })
    .url("GET", "/s/{id}", "./aws/pages.ts", { name: "get-s-id", include: ["./dist/index.html"], request: true, response: VercelResponse, env: pagesEnv })
    .url("GET", "/discover", "./aws/pages.ts", { name: "get-discover", include: ["./dist/index.html"], request: true, response: VercelResponse, env: pagesEnv })
    .url("GET", "/category/{slug}", "./aws/pages.ts", { name: "get-category-slug", include: ["./dist/index.html"], request: true, response: VercelResponse, env: pagesEnv })
    .url("GET", "/shelf/{id}", "./aws/pages.ts", { name: "get-shelf-id", include: ["./dist/index.html"], request: true, response: VercelResponse, env: pagesEnv })
    .url("GET", "/img/{source}/{id}/{tier}", "./aws/images.ts", { name: "get-img-source-id-tier", policies: imageObjects, include: ["./dist/index.html"], request: true, response: VercelResponse, env: imagesEnv })
    .url("GET", "/og/{slug}", "./aws/images.ts", { name: "get-og-slug", include: ["./dist/index.html"], request: true, response: VercelResponse, env: imagesEnv })
    .url("GET", "/pages/volunteer", "./aws/pages.ts", { name: "get-pages-volunteer", include: ["./dist/index.html"], request: true, response: VercelResponse, env: pagesEnv })
    .url("GET", "/pages/volunteer.html", "./aws/pages.ts", { name: "get-pages-volunteer-html", include: ["./dist/index.html"], request: true, response: VercelResponse, env: pagesEnv })
    // cron jobs
    .url("GET", "/api/cron", "./api/cron/index.ts", {
      request: true,
      response: VercelResponse,
      policies: imageObjects,
      env: secretEnv({
        BLOB_READ_WRITE_TOKEN: "BLOB_READ_WRITE_TOKEN",
        CRON_SECRET: "CRON_SECRET",
        DATABASE_URL: "DATABASE_URL",
        GITHUB_BACKUP_TOKEN: "GITHUB_BACKUP_TOKEN",
        IMG_CDN_BASE_URL: "IMG_CDN_BASE_URL",
        ITEMS_CURSOR_SECRET: "ITEMS_CURSOR_SECRET",
        OPS_ALERT_EMAIL: "OPS_ALERT_EMAIL",
        ORIGIN_SECRET: "ORIGIN_SECRET",
        RESEND_API_KEY: "RESEND_API_KEY",
        RESEND_FROM_EMAIL: "RESEND_FROM_EMAIL",
        S3_BUCKET: "S3_BUCKET",
        S3_REGION: "S3_REGION",
        SENTRY_DSN: "SENTRY_DSN",
        SENTRY_TRACES_SAMPLE_RATE: "SENTRY_TRACES_SAMPLE_RATE",
        SUBMIT_NOTIFY_EMAIL: "SUBMIT_NOTIFY_EMAIL",
        VERCEL_API_TOKEN: "VERCEL_API_TOKEN",
        VERCEL_ENV: "VERCEL_ENV",
        VERCEL_ORG_ID: "VERCEL_ORG_ID",
        VERCEL_PROJECT_ID: "VERCEL_PROJECT_ID",
      }),
      schedule: [
        { cron: cron`11 9 1 1,4,7,10 *`, query: { job: "restore-drill-reminder" } },
        { cron: cron`27 7 1 * *`, query: { job: "db-backup" } },
        { cron: cron`41 3 * * *`, query: { job: "db-backup", task: "reshuffle" } },
        { cron: cron`13 8 * * *`, query: { job: "health-check" } },
        { cron: cron`37 4 * * *`, query: { job: "prune-visitor-data" } },
        { cron: cron`19 4 * * *`, query: { job: "vercel-deployment-cleanup", commit: "1" } },
      ],
    })
  ;

  const cdn = new CDN("aws", cert, { webAcl: true, router, options: {
    // AWS managed SecurityHeadersPolicy; cloudgear needs the literal.
    response_headers_policy: "67f7725c-6f97-4210-82d7-5512b31e9d03",
  } });
  await cdn.url();

  return cdn;
};

const $cdn = async () => {
  const dns = new DNS("gandi", `cdn.prod.${domain}`, { zone });
  const cert = new Cert("aws", dns);
  const bucket = new BlobStore("aws", `s3://cdn.prod.${domain}`);
  const cdn = new CDN(
    "aws",
    cert,
    { webAcl: true, bucket, options: {
      default_root_object: "",
      // AWS managed SecurityHeadersPolicy; cloudgear needs the literal.
      response_headers_policy: "67f7725c-6f97-4210-82d7-5512b31e9d03",
    } }
  );
  await cdn.url();

  return cdn;
}

export {
  /**
   * import { $cdn } from "./setup.ts";
   *
   * const cdn = await $cdn();
   * const response = await cdn.fetch("xyz");
   */
  $cdn,

  /**
   * import { $api } from "./setup.ts";
   *
   * const api = await $api();
   * await api.fetch(api.resolver.urlFor({ path: "/api/items" }));
   */
  $api,

  $web,
}
