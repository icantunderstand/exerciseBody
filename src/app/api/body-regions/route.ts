import { listBodyRegions } from "@/lib/repository";

export const dynamic = "force-dynamic";

export async function GET() {
  const bodyRegions = await listBodyRegions();
  return Response.json(bodyRegions);
}
