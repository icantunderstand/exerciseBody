import { listTrainingGoals } from "@/lib/repository";

export const dynamic = "force-dynamic";

export async function GET() {
  const trainingGoals = await listTrainingGoals();
  return Response.json(trainingGoals);
}
