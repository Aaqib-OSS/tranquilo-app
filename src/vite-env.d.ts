/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly PROVISIONING_STRATEGY?: "manual" | "cloudgear";
}

declare module "virtual:cloudgear-api" {
  export interface CloudgearApi {
    resolver: {
      urlFor(options: {
        path: string;
        query?: URLSearchParams | Record<string, string | number> | string;
      }): string;
    };
    fetch(path: string, init?: RequestInit): Promise<Response>;
  }
  export const $api: (() => Promise<CloudgearApi>) | undefined;
}
