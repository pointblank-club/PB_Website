import type { ImageLoaderProps } from "next/image";
import cloudinaryLoader from "../components/ui/cloudinaryLoader";

// Production pods are too CPU-starved to resize images on request, so sizes for our own images
// are written at build time by scripts/image-variants.mjs and served as static files.
const STATIC_IMAGE = /^\/_next\/static\/media\/(.+)\.(?:webp|png|jpe?g|avif)$/;

export default function imageLoader(props: ImageLoaderProps): string {
  const { src, width, quality } = props;
  if (src.includes("res.cloudinary.com")) return cloudinaryLoader(props);
  if (process.env.NODE_ENV === "development") {
    return `/_next/image?url=${encodeURIComponent(src)}&w=${width}&q=${quality ?? 75}`;
  }
  const match = src.match(STATIC_IMAGE);
  return match ? `/_next/static/media/${match[1]}.w${width}.webp` : src;
}
