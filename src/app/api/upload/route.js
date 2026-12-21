import { jsonCreated, jsonError } from "@/lib/api/response";
import { requireAdminSession } from "@/lib/auth/session";
import { buildOptimizedImageUrl, getCloudinary } from "@/lib/cloudinary/client";
import {
  ALLOWED_IMAGE_MIME_TYPES,
  MAX_IMAGE_SIZE_BYTES,
} from "@/lib/constants/tyres";
import { getEnv } from "@/lib/env";

/**
 * Inspects file magic bytes to verify the actual image format rather than
 * trusting only the client-supplied MIME header.
 */
function detectImageMimeFromBytes(buffer) {
  if (buffer.length < 12) return null;
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "image/jpeg";
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return "image/png";
  }
  // WebP: RIFF....WEBP
  if (
    buffer[0] === 0x52 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x46 &&
    buffer[8] === 0x57 &&
    buffer[9] === 0x45 &&
    buffer[10] === 0x42 &&
    buffer[11] === 0x50
  ) {
    return "image/webp";
  }
  return null;
}

export async function POST(request) {
  const { response: authError } = await requireAdminSession();
  if (authError) return authError;

  let formData;
  try {
    formData = await request.formData();
  } catch {
    return jsonError("Expected multipart/form-data with an image file.", 400);
  }

  const file = formData.get("file");
  if (!file || typeof file.arrayBuffer !== "function") {
    return jsonError("Image file is required under field name 'file'.", 400);
  }

  if (file.size === 0) {
    return jsonError("Uploaded image file is empty.", 400);
  }

  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    return jsonError("Image must be 5 MB or smaller.", 413, {
      code: "PAYLOAD_TOO_LARGE",
    });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const detectedMime = detectImageMimeFromBytes(buffer);
  if (!detectedMime || !ALLOWED_IMAGE_MIME_TYPES.includes(detectedMime)) {
    return jsonError("Only JPEG, PNG, and WebP images are supported.", 415, {
      code: "UNSUPPORTED_MEDIA_TYPE",
    });
  }

  try {
    const cloudinary = getCloudinary();
    const folder = getEnv("CLOUDINARY_UPLOAD_FOLDER", "saharatyre/tyres");

    const uploadResult = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder,
          resource_type: "image",
          allowed_formats: ["jpg", "jpeg", "png", "webp"],
          // Incoming optimization: cap dimensions at 1200px, auto-quality WebP
          transformation: [
            { width: 1200, height: 1200, crop: "limit" },
            { quality: "auto:good", fetch_format: "webp" },
          ],
        },
        (error, result) => {
          if (error) reject(error);
          else resolve(result);
        },
      );
      stream.end(buffer);
    });

    // Auto-optimized delivery URLs (f_auto, q_auto) for Expo app & admin UI
    const imageUrl = buildOptimizedImageUrl(uploadResult.public_id, {
      width: 800,
      crop: "limit",
    });
    const thumbnailUrl = buildOptimizedImageUrl(uploadResult.public_id, {
      width: 216,
      height: 216,
      crop: "fill",
      gravity: "auto",
    });

    return jsonCreated({
      imageUrl,
      thumbnailUrl,
      originalUrl: uploadResult.secure_url,
      publicId: uploadResult.public_id,
      width: uploadResult.width,
      height: uploadResult.height,
    });
  } catch (err) {
    console.error("[POST /api/upload] Cloudinary upload failed:", err);
    return jsonError("Failed to upload image to storage.", 500);
  }
}
