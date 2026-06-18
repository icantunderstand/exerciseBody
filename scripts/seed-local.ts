import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { hasDatabaseUrl } from "../src/lib/db/client";
import { seedDatabase } from "../src/lib/repository";
import { seedExercises } from "../src/lib/seed-data";

async function main() {
  const outputDir = resolve(process.cwd(), "data");
  await mkdir(outputDir, { recursive: true });
  await writeFile(
    resolve(outputDir, "exercises.seed.json"),
    JSON.stringify(seedExercises, null, 2),
    "utf8",
  );

  if (hasDatabaseUrl()) {
    await seedDatabase(seedExercises);
    console.log("Seed data upserted into Postgres.");
  }

  console.log(`Seed data written to ${resolve(outputDir, "exercises.seed.json")}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
