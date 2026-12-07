const BLOB_TOKEN_RE = /^vercel_blob_rw_([a-z\d]+)_[a-z\d]+$/i;
const PUBLIC_BLOB_HOST_RE = /^[a-z\d]+\.public\.blob\.vercel-storage\.com$/i;

/**
 * Matches `@payloadcms/storage-vercel-blob` token parsing so Next.js and Payload
 * derive the exact same store ID.
 * @param {string | null | undefined} token
 * @returns {string | undefined}
 */
export function extractVercelBlobStoreId(token) {
  if (typeof token !== "string" || token.length === 0) {
    return undefined;
  }
  return BLOB_TOKEN_RE.exec(token)?.[1]?.toLowerCase();
}

/**
 * @param {string} storeId
 * @returns {string}
 */
export function buildVercelBlobBaseUrl(storeId) {
  return `https://${storeId.toLowerCase()}.public.blob.vercel-storage.com`;
}

/**
 * @param {string | null | undefined} token
 * @returns {string | undefined}
 */
export function resolveVercelBlobBaseUrl(token) {
  if (token == null || token === "") {
    return undefined;
  }
  const storeId = extractVercelBlobStoreId(token);
  if (!storeId) {
    throw new Error(
      "Formato inválido de BLOB_READ_WRITE_TOKEN. Se esperaba vercel_blob_rw_<store_id>_<random>.",
    );
  }
  return buildVercelBlobBaseUrl(storeId);
}

/**
 * @param {string} hostname
 * @returns {boolean}
 */
export function isVercelPublicBlobHost(hostname) {
  return PUBLIC_BLOB_HOST_RE.test(hostname);
}

/**
 * Uses 307 (`permanent: false`) so browsers do not pin an irreversible redirect
 * if the Blob store changes or maintenance overwrites a file key.
 * @param {string | null | undefined} token
 * @returns {Array<{ source: string; destination: string; permanent: false }>}
 */
export function buildLegacyMediaRedirects(token) {
  const baseUrl = resolveVercelBlobBaseUrl(token);
  if (!baseUrl) {
    return [];
  }
  return [
    {
      source: "/api/media/file/:file",
      destination: `${baseUrl}/:file`,
      permanent: false,
    },
  ];
}
