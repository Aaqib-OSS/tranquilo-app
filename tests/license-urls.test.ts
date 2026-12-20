import { describe, expect, it } from "vitest";
import { licenseUrl } from "../lib/license-urls.ts";

describe("licenseUrl", () => {
  it.each([
    ["cc0", "https://creativecommons.org/publicdomain/zero/1.0/"],
    [
      "public-domain-mark",
      "https://creativecommons.org/publicdomain/mark/1.0/",
    ],
    ["cc-by-2.0", "https://creativecommons.org/licenses/by/2.0/"],
    ["cc-by-2.5", "https://creativecommons.org/licenses/by/2.5/"],
    ["cc-by-3.0", "https://creativecommons.org/licenses/by/3.0/"],
    ["cc-by-3.0-br", "https://creativecommons.org/licenses/by/3.0/br/"],
    ["cc-by-4.0", "https://creativecommons.org/licenses/by/4.0/"],
    ["open-government-data-license-1.0", "https://data.gov.tw/license"],
    [
      "no-known-copyright-restrictions",
      "https://www.tepapa.govt.nz/about-collections-online",
    ],
  ])("links %s to its licence text", (slug, url) => {
    expect(licenseUrl(slug)).toBe(url);
  });

  it("reads a spelled-out value as its slug", () => {
    expect(licenseUrl("CC BY 2.0")).toBe(
      "https://creativecommons.org/licenses/by/2.0/",
    );
  });

  it.each([
    ["an unversioned CC BY, which has no single text", "cc-by"],
    ["a bare public-domain statement", "public-domain"],
    ["an Ibram statement", "public-domain-ibram"],
    ["a value nobody listed", "something-new"],
    ["an empty value", ""],
  ])("has no link for %s", (_label, slug) => {
    expect(licenseUrl(slug)).toBeNull();
  });

  it("has no link when the licence is missing or not a string", () => {
    expect(licenseUrl(null)).toBeNull();
    expect(licenseUrl(undefined)).toBeNull();
    expect(licenseUrl(7)).toBeNull();
  });
});
