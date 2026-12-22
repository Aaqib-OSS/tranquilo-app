import type { CloudgearApi } from "virtual:cloudgear-api";
import type { $api } from "../setup.ts";

type Real = Awaited<ReturnType<typeof $api>>;

export const matchesTheRealApi: (api: Real) => CloudgearApi = (api) => api;
