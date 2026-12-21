import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { inquiries } from "@/db/schema";
import { jsonError, jsonOk, zodErrorResponse } from "@/lib/api/response";
import { requireAdminSession } from "@/lib/auth/session";
import { updateInquiryStatusSchema } from "@/validations/inquiry";

export async function PATCH(request, { params }) {
  const { response: authError } = await requireAdminSession();
  if (authError) return authError;

  const { id } = await params;
  if (!id || id.length > 128) {
    return jsonError("Valid inquiry ID is required.", 400);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid JSON request body.", 400);
  }

  const parsed = updateInquiryStatusSchema.safeParse(body);
  if (!parsed.success) {
    return zodErrorResponse(parsed.error);
  }

  try {
    const db = getDb();
    const [updated] = await db
      .update(inquiries)
      .set({ status: parsed.data.status })
      .where(eq(inquiries.id, id))
      .returning();

    if (!updated) {
      return jsonError("Inquiry not found.", 404);
    }

    return jsonOk({
      ...updated,
      createdAt:
        updated.createdAt instanceof Date
          ? updated.createdAt.toISOString()
          : new Date(updated.createdAt).toISOString(),
    });
  } catch (err) {
    console.error("[PATCH /api/inquiries/[id]] Database error:", err);
    return jsonError("Failed to update inquiry status.", 500);
  }
}
