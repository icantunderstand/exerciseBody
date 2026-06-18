import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { hasDatabaseUrl } from "../src/lib/db/client";
import { seedDatabase } from "../src/lib/repository";
import type { Difficulty, ExerciseRecord, ExerciseType, RelationType } from "../src/lib/types";
import { slugify } from "../src/lib/utils";

type WgerExercise = {
  id: number;
  category?: { name?: string };
  muscles: Array<{ name_en?: string; name?: string }>;
  muscles_secondary: Array<{ name_en?: string; name?: string }>;
  equipment: Array<{ name?: string }>;
  license?: {
    short_name?: string;
    url?: string;
  };
  license_author?: string;
  images: Array<{
    image: string;
    license_author?: string;
    is_ai_generated?: boolean;
  }>;
  translations: Array<{
    name?: string;
    description_source?: string;
  }>;
};

const REGION_KEYWORDS: Array<{ region: string; terms: string[] }> = [
  { region: "脚踝", terms: ["ankle", "balance", "single leg", "calf"] },
  { region: "足部", terms: ["foot", "arch", "toe", "ankle"] },
  { region: "小腿", terms: ["calf", "soleus", "gastrocnemius"] },
  { region: "核心", terms: ["core", "abs", "rotation", "stability"] },
  { region: "髋部", terms: ["hip", "glute", "single leg"] },
  { region: "臀部", terms: ["glute"] },
  { region: "肩部", terms: ["shoulder", "press", "scap", "deltoid"] },
  { region: "上背", terms: ["thoracic", "upper back", "scap", "lat"] },
  { region: "下背", terms: ["lumbar", "back extension", "bird dog"] },
  { region: "胸部", terms: ["chest", "push-up", "pec"] },
  { region: "手臂", terms: ["biceps", "triceps", "curl", "press"] },
  { region: "前臂", terms: ["grip", "forearm"] },
  { region: "大腿前侧", terms: ["quad", "squat", "lunge", "knee"] },
  { region: "大腿后侧", terms: ["hamstring", "hinge", "bridge"] },
  { region: "内收肌", terms: ["adductor", "sumo"] },
  { region: "颈部", terms: ["posture", "upper trap", "neck"] },
  { region: "全身", terms: ["cardio", "full body", "march"] },
];

const GOAL_KEYWORDS: Array<{ goal: string; terms: string[] }> = [
  { goal: "力量", terms: ["press", "raise", "pull", "squat", "strength"] },
  { goal: "稳定性", terms: ["stability", "balance", "control", "single leg"] },
  { goal: "灵活性", terms: ["mobility", "rotation", "open", "stretch"] },
  { goal: "活动度", terms: ["dorsiflexion", "mobility", "range"] },
  { goal: "平衡", terms: ["balance", "single leg"] },
  { goal: "爆发力", terms: ["jump", "high pull", "explosive"] },
  { goal: "耐力", terms: ["cardio", "march", "step"] },
  { goal: "康复辅助", terms: ["control", "mobility", "rehab", "ankle"] },
  { goal: "姿势改善", terms: ["posture", "thoracic", "scap", "core"] },
];

function inferExerciseType(category?: string, text = ""): ExerciseType {
  const name = `${category ?? ""} ${text}`.toLowerCase();

  if (name.includes("cardio")) return "cardio";
  if (name.includes("balance")) return "balance";
  if (name.includes("mobility") || name.includes("rotation") || name.includes("dorsiflexion")) return "mobility";
  if (name.includes("rehab") || name.includes("control") || name.includes("short foot")) return "rehab";
  if (name.includes("legs") || name.includes("arms") || name.includes("chest") || name.includes("back") || name.includes("shoulders") || name.includes("press")) {
    return "strength";
  }
  return "functional";
}

function inferDifficulty(text: string): Difficulty {
  const normalized = text.toLowerCase();
  if (normalized.includes("single arm") || normalized.includes("single-leg") || normalized.includes("explosive")) {
    return "intermediate";
  }
  if (normalized.includes("advanced")) {
    return "advanced";
  }
  return "beginner";
}

function inferRegions(text: string, muscles: string[]) {
  const normalized = `${text} ${muscles.join(" ")}`.toLowerCase();
  const matches = REGION_KEYWORDS
    .filter((item) => item.terms.some((term) => normalized.includes(term)))
    .map((item) => item.region);

  return [...new Set(matches.length ? matches : ["全身"])];
}

function inferGoals(text: string, type: ExerciseType) {
  const normalized = text.toLowerCase();
  const matches = GOAL_KEYWORDS
    .filter((item) => item.terms.some((term) => normalized.includes(term)))
    .map((item) => item.goal);

  if (!matches.length) {
    if (type === "strength") return ["力量"];
    if (type === "mobility") return ["活动度", "灵活性"];
    if (type === "balance") return ["稳定性", "平衡"];
    return ["稳定性"];
  }

  return [...new Set(matches)];
}

function translateName(name: string) {
  const dictionary: Record<string, string> = {
    "Single-arm dumbbell shoulder press": "单臂哑铃肩推",
    "1/2 Kneeling Thoracic Rotation": "半跪胸椎旋转",
    "Step Jack": "低冲击开合步",
    "Slow Squat": "慢速深蹲",
    "Wide Push-Up": "宽距俯卧撑",
    "Marching High Knees": "高抬腿踏步",
  };

  return dictionary[name] ?? `${name}（待审校）`;
}

function summarizeZh(english: string) {
  const firstSentence = english.split(/[.!?]/)[0]?.trim() ?? english.trim();
  return firstSentence ? `${firstSentence}（待中文审校）` : "待补充中文摘要";
}

function stepsZh(english: string) {
  return english
    .split(/\n+/)
    .map((line) => line.replace(/^[-*\d.\s]+/, "").trim())
    .filter(Boolean)
    .map((line) => `${line}（待中文审校）`);
}

function buildRelationships(record: Pick<ExerciseRecord, "slug" | "bodyRegions" | "trainingGoals">): ExerciseRecord["relationships"] {
  const relationships: Array<{ targetSlug: string; relationType: RelationType; reason: string }> = [];

  if (record.bodyRegions.includes("脚踝")) {
    relationships.push({
      targetSlug: "dead-bug-breathing",
      relationType: "stability_support",
      reason: "脚踝训练常需要核心稳定作为支撑。",
    });
    relationships.push({
      targetSlug: "glute-bridge-march",
      relationType: "stability_support",
      reason: "髋部稳定能帮助单腿与落地控制。",
    });
  }

  if (record.bodyRegions.includes("肩部")) {
    relationships.push({
      targetSlug: "wall-slide-lift-off",
      relationType: "regression",
      reason: "肩部力量动作前可先改善肩胛控制。",
    });
  }

  return relationships;
}

function mapWgerExercise(item: WgerExercise, fallbackId: number): ExerciseRecord | null {
  const translation = item.translations[0];
  const nameEn = translation?.name?.trim();
  const description = translation?.description_source?.trim();

  if (!nameEn || !description) {
    return null;
  }

  if (!item.license?.short_name?.includes("CC")) {
    return null;
  }

  const combinedText = `${nameEn}\n${description}`;
  const primaryMuscles = item.muscles.map((muscle) => muscle.name_en || muscle.name).filter(Boolean) as string[];
  const secondaryMuscles = item.muscles_secondary.map((muscle) => muscle.name_en || muscle.name).filter(Boolean) as string[];
  const type = inferExerciseType(item.category?.name, combinedText);
  const regions = inferRegions(combinedText, [...primaryMuscles, ...secondaryMuscles]);
  const goals = inferGoals(combinedText, type);

  const record: ExerciseRecord = {
    id: fallbackId,
    slug: slugify(nameEn || `wger-${item.id}`),
    nameZh: translateName(nameEn),
    nameEn,
    summaryZh: summarizeZh(description),
    instructionsZh: stepsZh(description),
    instructionsEn: description
      .split(/\n+/)
      .map((line) => line.replace(/^[-*\d.\s]+/, "").trim())
      .filter(Boolean),
    exerciseType: type,
    difficulty: inferDifficulty(combinedText),
    isActive: true,
    bodyRegions: regions,
    trainingGoals: goals,
    primaryMuscles,
    secondaryMuscles,
    equipment: item.equipment.map((equipment) => equipment.name).filter(Boolean) as string[],
    source: {
      sourceSystem: "wger",
      sourceId: item.id,
      sourceUrl: `https://wger.de/api/v2/exerciseinfo/${item.id}/`,
      contentLicense: item.license?.short_name ?? "",
      contentLicenseUrl: item.license?.url ?? "",
      contentAuthor: item.license_author ?? "",
      imageLicense: item.license?.short_name ?? "",
      imageAuthor: item.images[0]?.license_author ?? "",
      isAiGeneratedImage: Boolean(item.images[0]?.is_ai_generated),
    },
    images: item.images.map((image, index) => ({
      imageUrl: image.image,
      isPrimary: index === 0,
      status: image.image ? "allowed" : "hidden",
      license: item.license?.short_name ?? "",
      author: image.license_author ?? "",
      isAiGenerated: Boolean(image.is_ai_generated),
    })),
    relationships: [],
    embeddingHints: [
      item.category?.name ?? "",
      ...regions,
      ...goals,
      ...primaryMuscles,
    ].filter(Boolean),
    reviewStatus: "draft_translation",
  };

  record.relationships = buildRelationships(record);
  return record;
}

async function fetchAllWgerExercises(base: string, language: string, limit: number) {
  const records: WgerExercise[] = [];
  let offset = 0;

  while (true) {
    const response = await fetch(`${base}/exerciseinfo/?language=${language}&limit=${limit}&offset=${offset}`);

    if (!response.ok) {
      throw new Error(`Failed to fetch wger data: ${response.status}`);
    }

    const payload = await response.json() as { next: string | null; results: WgerExercise[] };
    records.push(...payload.results);

    if (!payload.next) {
      break;
    }

    offset += limit;
  }

  return records;
}

async function main() {
  const base = process.env.WGER_API_BASE ?? "https://wger.de/api/v2";
  const language = process.env.WGER_LANGUAGE ?? "2";
  const limit = Number(process.env.WGER_IMPORT_LIMIT ?? "40");
  const sourceItems = await fetchAllWgerExercises(base, language, limit);

  const cleaned = sourceItems
    .map((item, index) => mapWgerExercise(item, 5000 + index))
    .filter((item): item is ExerciseRecord => Boolean(item));

  const outputDir = resolve(process.cwd(), "data");
  await mkdir(outputDir, { recursive: true });
  await writeFile(
    resolve(outputDir, "wger-snapshot.json"),
    JSON.stringify(cleaned, null, 2),
    "utf8",
  );

  if (hasDatabaseUrl()) {
    await seedDatabase(cleaned);
    console.log(`Imported ${cleaned.length} cleaned exercises from wger and upserted them into Postgres.`);
    return;
  }

  console.log(`Imported ${cleaned.length} cleaned exercises from wger into data/wger-snapshot.json`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
