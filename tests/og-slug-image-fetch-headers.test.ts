// fetchImageDataUri() fetches item.img -- the raw origin URL, not the /img
// proxy URL -- every time a social platform unfurls a shared link. It goes
// through the proxy's own guarded fetch, so it carries the proxy's
// identifying headers (an unheaded request to a real Europeana thumbnail
// got a 403 from Cloudflare) and the proxy's SSRF and size guards.
import sharp from "sharp";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cardImageDataUri, fetchImageDataUri } from "../api/og/[slug].ts";
import { fetchStoredCopy, MAX_ORIGIN_BYTES } from "../lib/img-origin-fetch.ts";
import { imageFetchHeaders } from "../lib/source-identity.ts";

vi.mock("node:dns/promises", () => ({
  lookup: vi.fn(async () => [{ address: "93.184.216.34", family: 4 }]),
}));

const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46]);
const MET_URL = "https://images.metmuseum.org/a.jpg";

function imageResponse(contentType: string | null, body: Buffer = JPEG) {
  const headers = contentType ? { "content-type": contentType } : undefined;
  return new Response(new Uint8Array(body), { status: 200, headers });
}

describe("fetchImageDataUri", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("sends the same identifying headers as the main proxy fetch", async () => {
    let sentHeaders: any;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_url: any, init: any) => {
        sentHeaders = init?.headers;
        return imageResponse("image/jpeg");
      }),
    );
    await fetchImageDataUri(
      "https://api.europeana.eu/thumbnail/v2/x.jpg",
      "europeana",
    );
    expect(sentHeaders).toEqual(imageFetchHeaders("europeana"));
  });

  function stubImageResponse(contentType: string | null, body?: Buffer) {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => imageResponse(contentType, body)),
    );
  }

  async function sampleImage(format: "webp" | "tiff" | "avif") {
    return sharp({
      create: {
        width: 40,
        height: 30,
        channels: 3,
        background: { r: 200, g: 120, b: 40 },
      },
    })
      .toFormat(format)
      .toBuffer();
  }

  it.each([
    ["webp", "image/webp"],
    ["tiff", "image/tiff"],
    ["avif", "image/avif"],
    ["webp", "application/octet-stream"],
  ] as const)(
    "converts %s served as %s to a JPEG the card renderer can decode",
    async (format, type) => {
      stubImageResponse(type, await sampleImage(format));
      const uri = await fetchImageDataUri(MET_URL, "met");
      expect(uri.startsWith("data:image/jpeg;base64,")).toBe(true);
      const decoded = Buffer.from(uri.split(",")[1], "base64");
      expect((await sharp(decoded).metadata()).format).toBe("jpeg");
    },
  );

  it("rejects an unsupported type whose bytes cannot be decoded", async () => {
    stubImageResponse("image/webp", Buffer.from("not an image"));
    await expect(fetchImageDataUri(MET_URL, "met")).rejects.toThrow();
  });

  it("passes a supported type through untouched", async () => {
    stubImageResponse("Image/JPEG; charset=binary");
    const uri = await fetchImageDataUri(MET_URL, "met");
    expect(uri.startsWith("data:image/jpeg;base64,")).toBe(true);
  });

  it("reads the type from the bytes when the header is missing", async () => {
    stubImageResponse(null);
    const uri = await fetchImageDataUri(MET_URL, "met");
    expect(uri.startsWith("data:image/jpeg;base64,")).toBe(true);
  });

  it("refuses an SVG instead of handing it to the card renderer", async () => {
    stubImageResponse(
      "image/svg+xml",
      Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>'),
    );
    await expect(fetchImageDataUri(MET_URL, "met")).rejects.toThrow();
  });

  it("refuses a host that is not on the source's allowlist without fetching", async () => {
    const fetchMock = vi.fn(async () => imageResponse("image/jpeg"));
    vi.stubGlobal("fetch", fetchMock);
    await expect(
      fetchImageDataUri("https://169.254.169.254/latest/meta-data", "met"),
    ).rejects.toMatchObject({ refused: "redirect" });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("does not follow a redirect to a host off the allowlist", async () => {
    const fetchMock = vi.fn(
      async () =>
        new Response(null, {
          status: 302,
          headers: { location: "https://internal.example.com/secret" },
        }),
    );
    vi.stubGlobal("fetch", fetchMock);
    await expect(fetchImageDataUri(MET_URL, "met")).rejects.toMatchObject({
      refused: "redirect",
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("refuses a response larger than the proxy's size cap", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: true,
        status: 200,
        headers: new Headers({
          "content-length": String(MAX_ORIGIN_BYTES + 1),
        }),
        body: null,
      })),
    );
    await expect(fetchImageDataUri(MET_URL, "met")).rejects.toMatchObject({
      tooLarge: true,
    });
  });
});

describe("cardImageDataUri", () => {
  const ORIGIN = MET_URL;
  const CDN = "https://cdn.example.net";
  const row = { source: "met", native_id: "459334", img: ORIGIN };

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  function stubFetch(
    responses: Record<string, "jpeg" | "html" | "fail" | "redirect">,
  ) {
    const calls: string[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        calls.push(url);
        const kind = responses[url] ?? "fail";
        if (kind === "fail") return new Response(null, { status: 404 });
        if (kind === "redirect") {
          return new Response(null, {
            status: 302,
            headers: { location: "https://elsewhere.example.com/x.jpg" },
          });
        }
        if (kind === "html") {
          return new Response("<html>challenge</html>", {
            headers: { "content-type": "text/html" },
          });
        }
        return imageResponse("image/jpeg");
      }),
    );
    return calls;
  }

  function clientWithKey(key: string | null) {
    const query = vi.fn(async (_text: string, _params?: unknown[]) =>
      key ? [{ object_key: key }] : [],
    );
    return {
      query,
      client: { query } as unknown as Parameters<typeof cardImageDataUri>[0],
    };
  }

  it("reads our stored copy and never contacts the origin", async () => {
    vi.stubEnv("IMG_CDN_BASE_URL", CDN);
    const calls = stubFetch({ [`${CDN}/img-cache/k.webp`]: "jpeg" });
    const uri = await cardImageDataUri(
      clientWithKey("img-cache/k.webp").client,
      row,
    );
    expect(uri?.startsWith("data:image/jpeg;base64,")).toBe(true);
    expect(calls).toEqual([`${CDN}/img-cache/k.webp`]);
  });

  it("looks the copy up by the display tier's cache key", async () => {
    vi.stubEnv("IMG_CDN_BASE_URL", CDN);
    stubFetch({});
    const { client, query } = clientWithKey("img-cache/k.webp");
    await cardImageDataUri(client, row);
    expect(query.mock.calls[0][1]).toEqual(["met:459334:display"]);
  });

  it("falls back to the origin when no copy is stored", async () => {
    vi.stubEnv("IMG_CDN_BASE_URL", CDN);
    const calls = stubFetch({ [ORIGIN]: "jpeg" });
    const uri = await cardImageDataUri(clientWithKey(null).client, row);
    expect(uri).not.toBeNull();
    expect(calls).toEqual([ORIGIN]);
  });

  it("falls back to the origin when the stored copy cannot be fetched", async () => {
    vi.stubEnv("IMG_CDN_BASE_URL", CDN);
    const calls = stubFetch({ [ORIGIN]: "jpeg" });
    const uri = await cardImageDataUri(
      clientWithKey("img-cache/k.webp").client,
      row,
    );
    expect(uri).not.toBeNull();
    expect(calls).toEqual([`${CDN}/img-cache/k.webp`, ORIGIN]);
  });

  it("does not follow a redirect from the stored copy", async () => {
    vi.stubEnv("IMG_CDN_BASE_URL", CDN);
    const calls = stubFetch({
      [`${CDN}/img-cache/k.webp`]: "redirect",
      [ORIGIN]: "jpeg",
    });
    const uri = await cardImageDataUri(
      clientWithKey("img-cache/k.webp").client,
      row,
    );
    expect(uri).not.toBeNull();
    expect(calls).toEqual([`${CDN}/img-cache/k.webp`, ORIGIN]);
  });

  it("uses the origin when no CDN is configured", async () => {
    vi.stubEnv("IMG_CDN_BASE_URL", "");
    const calls = stubFetch({ [ORIGIN]: "jpeg" });
    const { client, query } = clientWithKey("img-cache/k.webp");
    await cardImageDataUri(client, row);
    expect(calls).toEqual([ORIGIN]);
    expect(query).not.toHaveBeenCalled();
  });

  it("returns null when a bot-challenge page is all the origin offers", async () => {
    vi.stubEnv("IMG_CDN_BASE_URL", CDN);
    stubFetch({ [ORIGIN]: "html" });
    expect(await cardImageDataUri(clientWithKey(null).client, row)).toBeNull();
  });

  it("returns null without fetching when item.img is off the allowlist", async () => {
    vi.stubEnv("IMG_CDN_BASE_URL", "");
    const calls = stubFetch({});
    expect(
      await cardImageDataUri(clientWithKey(null).client, {
        ...row,
        img: "http://169.254.169.254/latest/meta-data",
      }),
    ).toBeNull();
    expect(calls).toEqual([]);
  });

  it.each([
    "https://elsewhere.example.com/img-cache/k.webp",
    "http://cdn.example.net/img-cache/k.webp",
  ])("refuses a stored-copy URL off our CDN: %s", async (url) => {
    const calls = stubFetch({ [url]: "jpeg" });
    await expect(fetchStoredCopy(url, CDN)).rejects.toMatchObject({
      refused: "redirect",
    });
    expect(calls).toEqual([]);
  });

  it("returns null for a row without an image", async () => {
    stubFetch({});
    expect(
      await cardImageDataUri(clientWithKey(null).client, { ...row, img: null }),
    ).toBeNull();
  });
});
