import { CONFIG } from "@/config/config";
import { handleCorsPreflight, withCors } from "@/lib/api/cors";
import { checkRateLimit } from "@/lib/api/rate-limit";
import { jsonError, jsonOk } from "@/lib/api/response";
import {
  ALLOWED_VOICE_MIME_TYPES,
  MAX_VOICE_SIZE_BYTES,
} from "@/lib/constants/tyres";
import { normalizeVoiceTranscript } from "@/lib/search/voice-normalize";

const ALLOWED_LOCALES = new Set(["gu-IN", "hi-IN", "en-IN", "auto"]);
const PUBLIC_CORS = { methods: ["POST", "OPTIONS"] };

export function OPTIONS(request) {
  return handleCorsPreflight(request, PUBLIC_CORS);
}

export async function POST(request) {
  return withCors(await handleVoiceSearch(request), request, PUBLIC_CORS);
}

async function handleVoiceSearch(request) {
  const limited = checkRateLimit(request, {
    bucket: "search:voice",
    limit: 15,
    windowMs: 60_000,
  });
  if (limited) return limited;

  let formData;
  try {
    formData = await request.formData();
  } catch {
    return jsonError("Expected multipart/form-data with an 'audio' file.", 400);
  }

  const audio = formData.get("audio");
  const rawLocale = String(formData.get("localeHint") ?? "auto").trim();
  const localeHint = ALLOWED_LOCALES.has(rawLocale) ? rawLocale : "auto";

  if (!audio || typeof audio.arrayBuffer !== "function") {
    return jsonError("Missing required 'audio' file field.", 400, {
      code: "VALIDATION_ERROR",
    });
  }

  if (audio.size === 0) {
    return jsonError(
      "Could not hear a tyre size or brand. Please try again.",
      400,
      {
        code: "SPEECH_NOT_DETECTED",
      },
    );
  }

  if (audio.size > MAX_VOICE_SIZE_BYTES) {
    return jsonError("Audio file exceeds the 2 MB maximum limit.", 413, {
      code: "PAYLOAD_TOO_LARGE",
    });
  }

  const mimeType = String(audio.type || "")
    .toLowerCase()
    .split(";")[0]
    .trim();
  if (mimeType && !ALLOWED_VOICE_MIME_TYPES.includes(mimeType)) {
    return jsonError(
      "Unsupported audio format. Use m4a, wav, mp3, webm, or ogg.",
      400,
      { code: "UNSUPPORTED_MEDIA_TYPE" },
    );
  }

  const sttApiKey = CONFIG.OPENAI_API_KEY;
  if (!sttApiKey) {
    return jsonError(
      "Voice search transcription service is not configured on the server.",
      502,
      { code: "STT_UNAVAILABLE" },
    );
  }

  try {
    const upstreamForm = new FormData();
    upstreamForm.append("file", audio, audio.name || "voice.m4a");
    upstreamForm.append("model", CONFIG.VOICE_STT_MODEL);
    if (localeHint !== "auto") {
      upstreamForm.append("language", localeHint.split("-")[0]);
    }
    upstreamForm.append("response_format", "verbose_json");

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);

    let upstreamRes;
    try {
      upstreamRes = await fetch(
        "https://api.openai.com/v1/audio/transcriptions",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${sttApiKey}`,
          },
          body: upstreamForm,
          signal: controller.signal,
        },
      );
    } finally {
      clearTimeout(timeout);
    }

    if (!upstreamRes.ok) {
      return jsonError("Upstream speech-to-text service failed.", 502, {
        code: "STT_UPSTREAM_ERROR",
      });
    }

    const sttData = await upstreamRes.json();
    const transcript = String(sttData?.text ?? "").trim();

    if (!transcript) {
      return jsonError(
        "Could not hear a tyre size or brand. Please try again.",
        400,
        { code: "SPEECH_NOT_DETECTED" },
      );
    }

    const { normalizedQuery, suggestedVehicleType } =
      normalizeVoiceTranscript(transcript);

    const detectedLanguage =
      localeHint !== "auto"
        ? localeHint
        : sttData?.language === "gujarati"
          ? "gu-IN"
          : sttData?.language === "hindi"
            ? "hi-IN"
            : "en-IN";

    return jsonOk(
      {
        transcript,
        detectedLanguage,
        normalizedQuery,
        suggestedVehicleType,
        confidence: 0.9,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (err) {
    console.error("[POST /api/search/voice] STT error:", err);
    return jsonError(
      "Upstream speech-to-text service timed out or failed.",
      502,
      {
        code: "STT_UPSTREAM_ERROR",
      },
    );
  }
}
