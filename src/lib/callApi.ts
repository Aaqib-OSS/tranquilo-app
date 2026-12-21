import { $api } from "../../setup.ts";

type Api = Awaited<ReturnType<typeof $api>>;

let api: Promise<Api> | undefined;

export function warmApi(): void {
  api ??= $api();
  const started = api;
  started.catch(() => {
    if (api === started) api = undefined;
  });
}

export async function callApi(
  pathWithQuery: string,
  init?: RequestInit,
): Promise<Response> {
  api ??= $api();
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
