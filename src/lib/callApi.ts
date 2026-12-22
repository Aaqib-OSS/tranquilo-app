import type { CloudgearApi as Api } from "virtual:cloudgear-api";

let api: Promise<Api> | undefined;

const startCloudgear = async (): Promise<Api> => {
  const { $api } = await import("virtual:cloudgear-api");
  if (!$api) throw new Error("this build has no cloudgear API");
  return $api();
};

export function warmApi(): void {
  if (import.meta.env.PROVISIONING_STRATEGY !== "cloudgear") return;
  api ??= startCloudgear();
  const started = api;
  started.catch(() => {
    if (api === started) api = undefined;
  });
}

export async function callApi(
  pathWithQuery: string,
  init?: RequestInit,
): Promise<Response> {
  if (import.meta.env.PROVISIONING_STRATEGY !== "cloudgear") {
    return fetch(pathWithQuery, init);
  }
  api ??= startCloudgear();
  const pending = api;
  let client: Api;
  try {
    client = await pending;
  } catch (error) {
    if (api === pending) api = undefined;
    throw error;
  }
  const url = new URL(pathWithQuery, "https://placeholder.invalid");
  return client.fetch(
    client.resolver.urlFor({ path: url.pathname, query: url.searchParams }),
    init,
  );
}
