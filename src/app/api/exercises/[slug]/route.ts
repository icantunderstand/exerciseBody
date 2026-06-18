import { getExerciseDetail } from "@/lib/search";
import type { NextRequest } from "next/server";

export const dynamic = "force-dynamic";

export async function GET(_request: NextRequest, context: RouteContext<"/api/exercises/[slug]">) {
  const { slug } = await context.params;
  const detail = await getExerciseDetail(slug);

  if (!detail) {
    return Response.json({ message: "Exercise not found" }, { status: 404 });
  }

  return Response.json(detail);
}
