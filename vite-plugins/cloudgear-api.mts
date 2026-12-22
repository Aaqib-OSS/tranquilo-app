import path from "node:path";
import type { Plugin } from "vite";

const ID = "virtual:cloudgear-api";
const RESOLVED = `\0${ID}`;

export default function cloudgearApi(
  root: string,
  strategy: string | undefined,
): Plugin {
  const setup = path.join(root, "setup.ts").replaceAll("\\", "/");
  return {
    name: "cloudgear-api",
    resolveId: (id) => (id === ID ? RESOLVED : undefined),
    load: (id) =>
      id === RESOLVED
        ? strategy === "cloudgear"
          ? `export { $api } from ${JSON.stringify(setup)};`
          : "export const $api = undefined;"
        : undefined,
  };
}
