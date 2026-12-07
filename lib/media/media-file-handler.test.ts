import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { vercelBlobStorage } from "@payloadcms/storage-vercel-blob";
import type { Config, Field, FieldHook } from "payload";
import { Media } from "../../payload/collections/Media";
import {
  createBlobMediaFallbackHandler,
  restoreMediaSafeFetch,
} from "./media-file-handler";

const FAKE_VALID_TOKEN = "vercel_blob_rw_TestStore42_FakeRandom999";

describe("createBlobMediaFallbackHandler", () => {
  it("returns undefined without a Blob token so Payload serves local disk files", () => {
    const handler = createBlobMediaFallbackHandler(() => undefined);
    const res = handler({}, { params: { filename: "bayahibe-w640.webp" } });
    assert.equal(res, undefined);
  });

  it("redirects with 307 to the public Blob URL and never returns 204", () => {
    const handler = createBlobMediaFallbackHandler(() => FAKE_VALID_TOKEN);
    const res = handler({}, { params: { filename: "bayahibe-w640.webp" } });
    assert.ok(res instanceof Response);
    assert.equal(res.status, 307);
    assert.equal(
      res.headers.get("location"),
      "https://teststore42.public.blob.vercel-storage.com/bayahibe-w640.webp",
    );
    assert.equal(res.headers.get("cache-control"), "no-store");
  });

  it("encodes filenames safely in the Location header", () => {
    const handler = createBlobMediaFallbackHandler(() => FAKE_VALID_TOKEN);
    const res = handler({}, { params: { filename: "puerto madryn.webp" } });
    assert.ok(res instanceof Response);
    assert.equal(res.status, 307);
    assert.equal(
      res.headers.get("location"),
      "https://teststore42.public.blob.vercel-storage.com/puerto%20madryn.webp",
    );
  });

  it("fails loudly with uncached 503 when token is malformed", () => {
    const handler = createBlobMediaFallbackHandler(() => "malformed-token");
    const res = handler({}, { params: { filename: "bayahibe.webp" } });
    assert.ok(res instanceof Response);
    assert.equal(res.status, 503);
    assert.equal(res.headers.get("cache-control"), "no-store");
  });

  it("rejects empty or path-traversal filenames with uncached 400", () => {
    const handler = createBlobMediaFallbackHandler(() => FAKE_VALID_TOKEN);
    for (const bad of ["", ".", "..", "../secret.webp", "nested/file.webp", "a\\b.webp"]) {
      const res = handler({}, { params: { filename: bad } });
      assert.ok(res instanceof Response);
      assert.equal(res.status, 400);
      assert.equal(res.headers.get("cache-control"), "no-store");
    }
  });
});

describe("vercelBlobStorage with disablePayloadAccessControl", () => {
  it("generates direct public Blob URLs for doc.url and sizes.*.url without mounting staticHandler", async () => {
    const plugin = vercelBlobStorage({
      enabled: true,
      alwaysInsertFields: true,
      collections: {
        media: {
          disablePayloadAccessControl: true,
        },
      },
      token: FAKE_VALID_TOKEN,
    });

    const baseConfig = { collections: [Media] } as unknown as Config;
    const withBlob = await plugin(baseConfig);
    const result = await restoreMediaSafeFetch(withBlob);
    const mediaCollection = result.collections?.find((c) => c.slug === "media");
    assert.ok(mediaCollection);

    const upload = mediaCollection.upload;
    assert.ok(upload && typeof upload === "object");
    assert.equal(upload.disableLocalStorage, true);
    assert.equal(upload.skipSafeFetch, false);
    assert.equal(upload.handlers?.length, 1);

    type FieldWithHooks = { name?: string; hooks?: { afterRead?: FieldHook[] } };
    type FieldWithChildren = { name?: string; fields?: Field[] };

    const findField = (fields: Field[], name: string): Field | undefined =>
      fields.find((item) => "name" in item && item.name === name);

    const urlField = findField(mediaCollection.fields, "url") as FieldWithHooks | undefined;
    assert.ok(urlField?.hooks?.afterRead?.length);

    const docData = {
      filename: "bayahibe.webp",
      sizes: {
        w640: { filename: "bayahibe-w640.webp" },
        w1280: { filename: "bayahibe-w1280.webp" },
        w1920: { filename: "bayahibe-w1920.webp" },
      },
    };

    const resolvedUrl = await urlField.hooks.afterRead[0]({
      data: docData,
      value: "/api/media/file/bayahibe.webp",
    } as unknown as Parameters<FieldHook>[0]);
    assert.equal(
      resolvedUrl,
      "https://teststore42.public.blob.vercel-storage.com/bayahibe.webp",
    );

    const sizesField = findField(mediaCollection.fields, "sizes") as
      | FieldWithChildren
      | undefined;
    assert.ok(sizesField?.fields?.length);

    for (const width of [640, 1280, 1920] as const) {
      const sizeGroup = findField(sizesField.fields, `w${width}`) as
        | FieldWithChildren
        | undefined;
      assert.ok(sizeGroup?.fields?.length);
      const sizeUrlField = findField(sizeGroup.fields, "url") as FieldWithHooks | undefined;
      assert.ok(sizeUrlField?.hooks?.afterRead?.length);
      const resolvedSizeUrl = await sizeUrlField.hooks.afterRead[0]({
        data: docData,
        value: `/api/media/file/bayahibe-w${width}.webp`,
      } as unknown as Parameters<FieldHook>[0]);
      assert.equal(
        resolvedSizeUrl,
        `https://teststore42.public.blob.vercel-storage.com/bayahibe-w${width}.webp`,
      );
    }
  });
});
