import { v2 as cloudinary } from "cloudinary";
import { CONFIG } from "@/config/config";

let isConfigured = false;

export function getCloudinary() {
  if (!isConfigured) {
    const cloudinaryUrl = CONFIG.CLOUDINARY_URL;
    if (!cloudinaryUrl) {
      throw new Error(
        "CLOUDINARY_URL environment variable is not configured on the server.",
      );
    }

    // Ensure process.env.CLOUDINARY_URL has no surrounding quotes before
    // Cloudinary v2 SDK parses it.
    if (process.env.CLOUDINARY_URL !== cloudinaryUrl) {
      process.env.CLOUDINARY_URL = cloudinaryUrl;
    }

    // Reset and parse CLOUDINARY_URL from process.env, then enforce HTTPS URLs
    cloudinary.config(true);
    cloudinary.config({ secure: true });
    isConfigured = true;
  }

  return cloudinary;
}

/**
 * Generates an auto-optimized Cloudinary delivery URL (`f_auto`, `q_auto`)
 * for a given `publicId`.
 */
export function buildOptimizedImageUrl(
  publicId,
  { width = 800, height, crop = "limit", gravity } = {},
) {
  const client = getCloudinary();
  const transformation = [
    {
      width,
      ...(height ? { height } : {}),
      crop,
      ...(gravity ? { gravity } : {}),
    },
    {
      fetch_format: "auto",
      quality: "auto",
    },
  ];

  return client.url(publicId, {
    secure: true,
    resource_type: "image",
    transformation,
  });
}

/**
 * Injects `f_auto,q_auto` delivery optimization into an existing Cloudinary URL
 * if it does not already contain transformations. Non-Cloudinary URLs are
 * returned unchanged.
 */
export function optimizeCloudinaryUrl(
  url,
  transform = "f_auto,q_auto,w_800,c_limit",
) {
  if (!url || typeof url !== "string") return url;
  const marker = "/image/upload/";
  if (!url.includes("res.cloudinary.com") || !url.includes(marker)) {
    return url;
  }
  const [prefix, rest] = url.split(marker);
  if (!rest || rest.startsWith("f_auto") || rest.startsWith("q_auto")) {
    return url;
  }
  return `${prefix}${marker}${transform}/${rest}`;
}
