// Where a stored licence slug is published, for the keyed tier's credit line.
// A slug with no single published text (an unversioned CC BY, a bare
// public-domain statement) has no entry and serves null rather than a guess.

const LICENSE_URLS: Record<string, string> = {
  cc0: "https://creativecommons.org/publicdomain/zero/1.0/",
  "public-domain-mark": "https://creativecommons.org/publicdomain/mark/1.0/",
  "cc-by-2.0": "https://creativecommons.org/licenses/by/2.0/",
  "cc-by-2.5": "https://creativecommons.org/licenses/by/2.5/",
  "cc-by-3.0": "https://creativecommons.org/licenses/by/3.0/",
  "cc-by-3.0-br": "https://creativecommons.org/licenses/by/3.0/br/",
  "cc-by-4.0": "https://creativecommons.org/licenses/by/4.0/",
  "open-government-data-license-1.0": "https://data.gov.tw/license",
  "no-known-copyright-restrictions":
    "https://www.tepapa.govt.nz/about-collections-online",
};

export function licenseUrl(license: unknown): string | null {
  if (typeof license !== "string") return null;
  const slug = license.trim().toLowerCase().replace(/\s+/g, "-");
  return Object.hasOwn(LICENSE_URLS, slug) ? LICENSE_URLS[slug] : null;
}
