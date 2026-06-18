import { searchExercises } from "@/lib/search";
import { firstString } from "@/lib/utils";
import type { NextRequest } from "next/server";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const query = firstString(request.nextUrl.searchParams.getAll("q")) ?? "";
  const payload = await searchExercises(query);
  return Response.json(payload);
}
