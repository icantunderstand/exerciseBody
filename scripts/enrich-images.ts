import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { hasDatabaseUrl } from "../src/lib/db/client";
import { seedDatabase } from "../src/lib/repository";
import type { ExerciseImage, ExerciseRecord } from "../src/lib/types";

type OpenverseResult = {
  title?: string;
  creator?: string;
  license?: string;
  source?: string;
  url?: string;
  thumbnail?: string;
};

type OpenversePayload = {
  results?: OpenverseResult[];
};

function buildQueries(record: ExerciseRecord) {
  return [
    record.nameEn,
    `${record.nameEn} exercise`,
    `${record.nameEn} workout`,
    `${record.primaryMuscles[0] ?? ""} ${record.exerciseType} exercise`.trim(),
  ].filter(Boolean);
}

async function searchOpenverse(query: string) {
  const url = `https://api.openverse.org/v1/images/?q=${encodeURIComponent(query)}&page_size=5`;
  const response = await fetch(url, {
    headers: {
      "User-Agent": "StrengthAtlasBot/1.0",
    },
  });

  if (!response.ok) {
    throw new Error(`Openverse request failed: ${response.status}`);
  }

  return response.json() as Promise<OpenversePayload>;
}

function mapResultToImage(result: OpenverseResult): ExerciseImage | null {
  const imageUrl = result.url || result.thumbnail;
  if (!imageUrl) {
    return null;
  }

  return {
    imageUrl,
    isPrimary: true,
    status: "pending_review",
    license: result.license ? `Openverse:${result.license}` : "Openverse:unknown",
    author: result.creator || result.source || "Openverse",
    isAiGenerated: false,
  };
}

async function enrichRecord(record: ExerciseRecord) {
  const hasUsableImage = record.images?.some((image) => image.imageUrl);
  if (hasUsableImage) {
    return record;
  }

  for (const query of buildQueries(record)) {
    try {
      const payload = await searchOpenverse(query);
      const candidate = payload.results?.map(mapResultToImage).find(Boolean) ?? null;

      if (candidate) {
        return {
          ...record,
          images: [candidate],
          source: {
            ...record.source,
            imageLicense: candidate.license,
            imageAuthor: candidate.author,
          },
        };
      }
    } catch {
      // Try the next query variant.
    }
  }

  return record;
}

async function main() {
  const filePath = resolve(process.cwd(), "data", "wger-snapshot.json");
  const records = JSON.parse(await readFile(filePath, "utf8")) as ExerciseRecord[];
  const limit = Number(process.env.IMAGE_ENRICH_LIMIT ?? "30");
  const enriched: ExerciseRecord[] = [];
  let processed = 0;

  for (const record of records) {
    if (processed >= limit) {
      enriched.push(record);
      continue;
    }

    const before = record.images?.some((image) => image.imageUrl);
    const next = await enrichRecord(record);
    const after = next.images?.some((image) => image.imageUrl);
    enriched.push(next);

    if (!before) {
      processed += 1;
      console.log(`[images:enrich] processed ${processed}/${limit}: ${record.nameEn}${after ? " +image" : " no-match"}`);
      if (processed % 5 === 0) {
        await writeFile(filePath, JSON.stringify(enriched.concat(records.slice(enriched.length)), null, 2), "utf8");
      }
    }
  }

  await writeFile(filePath, JSON.stringify(enriched, null, 2), "utf8");

  if (hasDatabaseUrl()) {
    await seedDatabase(enriched);
    console.log(`Enriched images for snapshot and synchronized ${enriched.length} records into Postgres.`);
    return;
  }

  const added = enriched.filter((item) => item.images?.some((image) => image.imageUrl)).length;
  console.log(`Image enrichment finished. Records with at least one image: ${added}/${enriched.length}.`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
