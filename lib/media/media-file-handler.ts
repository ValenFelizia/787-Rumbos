import type { Plugin } from "payload";
import {
  buildVercelBlobBaseUrl,
  extractVercelBlobStoreId,
} from "./blob-url.mjs";

type MediaHandlerParams = {
  params: {
    filename: string;
  };
};

function isSafeFilename(filename: string): boolean {
  if (!filename || filename === "." || filename === "..") return false;
  if (filename.includes("/") || filename.includes("\\") || filename.includes("\0")) {
    return false;
  }
  return true;
}

function uncachedError(body: string, status: 400 | 503): Response {
  return new Response(body, {
    status,
    headers: {
      "Cache-Control": "no-store",
      "Content-Type": "text/plain; charset=utf-8",
    },
  });
}

/**
 * Runtime fallback if a `/api/media/file/:filename` request bypasses Next.js edge
 * redirects while Blob is active; without a token, yields to Payload's local disk handler.
 */
export function createBlobMediaFallbackHandler(
  getToken: () => string | undefined = () => process.env.BLOB_READ_WRITE_TOKEN,
) {
  return (_req: unknown, { params: { filename } }: MediaHandlerParams): Response | undefined => {
    const token = getToken();
    if (!token) {
      return undefined;
    }

    const storeId = extractVercelBlobStoreId(token);
    if (!storeId) {
      return uncachedError("Media storage misconfigured", 503);
    }

    if (!isSafeFilename(filename)) {
      return uncachedError("Invalid media filename", 400);
    }

    const location = `${buildVercelBlobBaseUrl(storeId)}/${encodeURIComponent(filename)}`;
    return new Response(null, {
      status: 307,
      headers: {
        Location: location,
        "Cache-Control": "no-store",
      },
    });
  };
}

/**
 * `@payloadcms/plugin-cloud-storage` forces `upload.skipSafeFetch = true` when
 * `disablePayloadAccessControl` is enabled, bypassing Payload's SSRF guard on
 * authenticated media edits. Restore `false` after the storage plugin runs.
 */
export const restoreMediaSafeFetch: Plugin = (incomingConfig) => ({
  ...incomingConfig,
  collections: (incomingConfig.collections ?? []).map((collection) => {
    if (collection.slug !== "media" || typeof collection.upload !== "object") {
      return collection;
    }
    return {
      ...collection,
      upload: {
        ...collection.upload,
        skipSafeFetch: false,
      },
    };
  }),
});
