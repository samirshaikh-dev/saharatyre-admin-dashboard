import { getEnv } from "../lib/env.js";

/**
 * Centralized server-only environment configuration.
 * All values are normalized via `getEnv` so both quoted (`"..."` / `'...'`)
 * and unquoted environment variables work identically.
 *
 * NEVER import this module into client components.
 */
export const CONFIG = {
  NODE_ENV: getEnv("NODE_ENV", "development"),
  SITE_URL: getEnv("SITE_URL", "http://localhost:3000"),
  ADMIN_EMAIL: getEnv("ADMIN_EMAIL"),
  ADMIN_PASSWORD: getEnv("ADMIN_PASSWORD"),
  ADMIN_SESSION_SECRET: getEnv("ADMIN_SESSION_SECRET"),
  DATABASE_URL: getEnv("DATABASE_URL"),
  CLOUDINARY_URL: getEnv("CLOUDINARY_URL"),
  CLOUDINARY_UPLOAD_FOLDER: getEnv(
    "CLOUDINARY_UPLOAD_FOLDER",
    "saharatyre/tyres",
  ),
  OPENAI_API_KEY: getEnv("OPENAI_API_KEY"),
  VOICE_STT_MODEL: getEnv("VOICE_STT_MODEL", "whisper-1"),
  CORS_ALLOWED_ORIGINS: getEnv("CORS_ALLOWED_ORIGINS"),
};

export default CONFIG;
