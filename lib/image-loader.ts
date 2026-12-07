import type { ImageLoaderProps } from "next/image";
import { isVercelPublicBlobHost } from "./media/blob-url.mjs";
import {
  VARIANT_WIDTHS,
  resolvePublicImageVariant,
  selectVariantWidth,
} from "./public-image-variants.mjs";

const MEDIA_FILE_RE = /^\/api\/media\/file\/([^/?#]+)\.(?:jpe?g|png|webp|avif)$/i;
const BLOB_ROOT_FILE_RE = /^\/([^/?#]+)\.(?:jpe?g|png|webp|avif)$/i;
const VARIANT_SUFFIX_RE = new RegExp(`-w(?:${VARIANT_WIDTHS.join("|")})$`, "i");

function isAlreadySizedWebp(basename: string, pathname: string): boolean {
  return pathname.toLowerCase().endsWith(".webp") && VARIANT_SUFFIX_RE.test(basename);
}

/**
 * Serves pre-generated WebP variants (`-w640`, `-w1280`, `-w1920`) for Payload
 * CMS media (both direct Vercel Blob URLs and local `/api/media/file/...` paths)
 * and static `public/` rasters without going through Vercel's `/_next/image`.
 */
export default function imageLoader({ src, width }: ImageLoaderProps): string {
  const publicVariant = resolvePublicImageVariant(src, width);
  if (publicVariant) return publicVariant;

  if (src.startsWith("/")) {
    const match = MEDIA_FILE_RE.exec(src);
    if (!match || isAlreadySizedWebp(match[1], src)) return src;
    return `/api/media/file/${match[1]}-w${selectVariantWidth(width)}.webp`;
  }

  if (/^https?:\/\//i.test(src)) {
    let url: URL;
    try {
      url = new URL(src);
    } catch {
      return src;
    }
    if (url.search || url.hash) return src;

    const apiMatch = MEDIA_FILE_RE.exec(url.pathname);
    if (apiMatch) {
      if (isAlreadySizedWebp(apiMatch[1], url.pathname)) return url.pathname;
      return `/api/media/file/${apiMatch[1]}-w${selectVariantWidth(width)}.webp`;
    }

    if (url.protocol === "https:" && isVercelPublicBlobHost(url.hostname)) {
      const blobMatch = BLOB_ROOT_FILE_RE.exec(url.pathname);
      if (!blobMatch || isAlreadySizedWebp(blobMatch[1], url.pathname)) return src;
      return `${url.origin}/${blobMatch[1]}-w${selectVariantWidth(width)}.webp`;
    }
  }

  return src;
}
