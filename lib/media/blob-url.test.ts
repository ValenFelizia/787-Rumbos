import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildLegacyMediaRedirects,
  buildVercelBlobBaseUrl,
  extractVercelBlobStoreId,
  isVercelPublicBlobHost,
  resolveVercelBlobBaseUrl,
} from "./blob-url.mjs";
import { buildMediaRedirects } from "../../next.config.mjs";

const FAKE_VALID_TOKEN = "vercel_blob_rw_StoreId123ABC_FakeRandomToken987654";

describe("blob-url", () => {
  it("extracts lowercase storeId from a valid Vercel Blob token", () => {
    assert.equal(extractVercelBlobStoreId(FAKE_VALID_TOKEN), "storeid123abc");
    assert.equal(
      buildVercelBlobBaseUrl("StoreId123ABC"),
      "https://storeid123abc.public.blob.vercel-storage.com",
    );
    assert.equal(
      resolveVercelBlobBaseUrl(FAKE_VALID_TOKEN),
      "https://storeid123abc.public.blob.vercel-storage.com",
    );
  });

  it("returns undefined when token is absent", () => {
    assert.equal(extractVercelBlobStoreId(undefined), undefined);
    assert.equal(extractVercelBlobStoreId(null), undefined);
    assert.equal(extractVercelBlobStoreId(""), undefined);
    assert.equal(resolveVercelBlobBaseUrl(undefined), undefined);
    assert.equal(resolveVercelBlobBaseUrl(""), undefined);
  });

  it("rejects malformed tokens clearly without leaking the token", () => {
    const badTokens = [
      "not-a-token",
      "vercel_blob_ro_abc123_xyz789",
      "vercel_blob_rw__xyz789",
      "vercel_blob_rw_abc123_",
      " vercel_blob_rw_abc123_xyz789 ",
      "vercel_blob_rw_abc-123_xyz789",
    ];
    for (const token of badTokens) {
      assert.equal(extractVercelBlobStoreId(token), undefined);
      assert.throws(
        () => resolveVercelBlobBaseUrl(token),
        (err: unknown) => {
          assert.ok(err instanceof Error);
          assert.match(err.message, /BLOB_READ_WRITE_TOKEN/);
          assert.ok(!err.message.includes(token.trim()));
          return true;
        },
      );
    }
  });

  it("validates public Vercel Blob hostnames strictly", () => {
    assert.equal(isVercelPublicBlobHost("abc123.public.blob.vercel-storage.com"), true);
    assert.equal(isVercelPublicBlobHost("Store99.public.blob.vercel-storage.com"), true);
    assert.equal(isVercelPublicBlobHost("public.blob.vercel-storage.com"), false);
    assert.equal(isVercelPublicBlobHost("a.b.public.blob.vercel-storage.com"), false);
    assert.equal(isVercelPublicBlobHost("abc123.private.blob.vercel-storage.com"), false);
    assert.equal(
      isVercelPublicBlobHost("abc123.public.blob.vercel-storage.com.evil.example"),
      false,
    );
  });

  it("builds a temporary 307 redirect from /api/media/file/:file only when token is set", () => {
    assert.deepEqual(buildLegacyMediaRedirects(undefined), []);
    assert.deepEqual(buildLegacyMediaRedirects(""), []);
    assert.deepEqual(buildMediaRedirects(undefined), []);
    assert.deepEqual(buildMediaRedirects(""), []);

    const expected = [
      {
        source: "/api/media/file/:file",
        destination: "https://storeid123abc.public.blob.vercel-storage.com/:file",
        permanent: false,
      },
    ];
    assert.deepEqual(buildLegacyMediaRedirects(FAKE_VALID_TOKEN), expected);
    assert.deepEqual(buildMediaRedirects(FAKE_VALID_TOKEN), expected);

    assert.throws(() => buildMediaRedirects("invalid-token"));
  });
});
