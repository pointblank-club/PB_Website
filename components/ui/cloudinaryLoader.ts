import type { ImageLoaderProps } from "next/image";

const UPLOAD = "/image/upload/";

/**
 * Asks Cloudinary for the resized image directly instead of sending it through
 * this server's `/_next/image`. Uploaded photos already live on Cloudinary's CDN,
 * so there is no reason for our server to fetch, resize and re-serve each one.
 */
export default function cloudinaryLoader({
  src,
  width,
  quality,
}: ImageLoaderProps): string {
  const at = src.indexOf(UPLOAD);
  if (!src.includes("res.cloudinary.com") || at === -1) return src;

  // c_limit never enlarges an image beyond its original size.
  const transform = `f_auto,q_${quality ?? "auto"},c_limit,w_${width}`;
  const start = at + UPLOAD.length;
  return `${src.slice(0, start)}${transform}/${src.slice(start)}`;
}
