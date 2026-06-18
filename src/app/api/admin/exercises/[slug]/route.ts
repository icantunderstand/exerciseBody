import { updateExerciseAdmin } from "@/lib/repository";
import { z } from "zod";

const imageSchema = z.object({
  imageUrl: z.string(),
  isPrimary: z.boolean(),
  status: z.enum(["allowed", "hidden", "pending_review"]),
  license: z.string().optional(),
  author: z.string().optional(),
  isAiGenerated: z.boolean(),
});

const relationshipSchema = z.object({
  targetSlug: z.string(),
  relationType: z.enum(["similar", "progression", "regression", "complementary", "stability_support"]),
  reason: z.string(),
});

const payloadSchema = z.object({
  nameZh: z.string().min(1),
  summaryZh: z.string().min(1),
  instructionsZh: z.array(z.string().min(1)).min(1),
  bodyRegions: z.array(z.string()).min(1),
  trainingGoals: z.array(z.string()).min(1),
  reviewStatus: z.enum(["draft_translation", "review_ready", "approved"]),
  images: z.array(imageSchema),
  relationships: z.array(relationshipSchema),
});

export const dynamic = "force-dynamic";

export async function PATCH(request: Request, context: RouteContext<"/api/admin/exercises/[slug]">) {
  const { slug } = await context.params;
  const payload = payloadSchema.parse(await request.json());

  await updateExerciseAdmin({
    slug,
    nameZh: payload.nameZh,
    summaryZh: payload.summaryZh,
    instructionsZh: payload.instructionsZh,
    bodyRegions: payload.bodyRegions,
    trainingGoals: payload.trainingGoals,
    reviewStatus: payload.reviewStatus,
    images: payload.images,
    relationships: payload.relationships,
  });

  return Response.json({ ok: true });
}
