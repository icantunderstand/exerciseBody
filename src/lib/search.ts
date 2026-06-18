import { BODY_REGIONS, SEARCH_ALIASES, TRAINING_GOALS } from "@/lib/constants";
import { buildPseudoEmbedding, cosineSimilarity } from "@/lib/embedding";
import {
  findExerciseBySlug,
  getEmbeddingForRecord,
  getExerciseRecommendations,
  listExercises,
  toExerciseCard,
} from "@/lib/repository";
import type { ExerciseCard, RecommendationItem, SearchResponse } from "@/lib/types";

type SearchContext = {
  normalizedQuery: string;
  matchedRegions: string[];
  matchedGoals: string[];
  explanationTags: string[];
};

function uniqueStrings(values: string[]) {
  return [...new Set(values)];
}

function normalizeQuery(query: string): SearchContext {
  const raw = query.trim().toLowerCase();
  const matchedAlias = SEARCH_ALIASES.filter((item) => raw.includes(item.alias.toLowerCase()));

  const aliasQuery = matchedAlias.map((item) => item.normalizedQuery).join(" ");
  const normalizedQuery = [query, aliasQuery].filter(Boolean).join(" ").trim();

  const matchedRegions = uniqueStrings([
    ...matchedAlias.flatMap((item) => item.bodyRegions),
    ...BODY_REGIONS.filter((region) => query.includes(region)),
  ]);

  const matchedGoals = uniqueStrings([
    ...matchedAlias.flatMap((item) => item.trainingGoals),
    ...TRAINING_GOALS.filter((goal) => query.includes(goal)),
  ]);

  const explanationTags = uniqueStrings(
    matchedAlias.flatMap((item) => item.explanationTags),
  );

  return {
    normalizedQuery,
    matchedRegions,
    matchedGoals,
    explanationTags,
  };
}

function scoreExercise(
  card: ExerciseCard,
  queryEmbedding: number[],
  normalizedQuery: string,
  matchedRegions: string[],
  matchedGoals: string[],
) {
  const haystack = [
    card.name,
    card.summary,
    card.bodyRegions.join(" "),
    card.trainingGoals.join(" "),
  ]
    .join(" ")
    .toLowerCase();

  let score = 0;

  matchedRegions.forEach((region) => {
    if (card.bodyRegions.includes(region)) {
      score += 18;
    }
  });

  matchedGoals.forEach((goal) => {
    if (card.trainingGoals.includes(goal)) {
      score += 12;
    }
  });

  normalizedQuery
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .forEach((token) => {
      if (haystack.includes(token)) {
        score += 4;
      }
    });

  const synthetic = buildPseudoEmbedding(haystack);
  score += cosineSimilarity(queryEmbedding, synthetic) * 20;

  return score;
}

export async function searchExercises(query: string): Promise<SearchResponse> {
  const records = await listExercises();
  const { normalizedQuery, matchedRegions, matchedGoals, explanationTags } = normalizeQuery(query);
  const queryEmbedding = buildPseudoEmbedding(normalizedQuery || query);

  const scored = records
    .map((record) => {
      const card = toExerciseCard(record);
      const embedding = getEmbeddingForRecord(record);
      const score = scoreExercise(card, queryEmbedding, normalizedQuery, matchedRegions, matchedGoals)
        + cosineSimilarity(queryEmbedding, embedding) * 8;

      return { record, card, score };
    })
    .filter((item) => item.score > 6)
    .sort((left, right) => right.score - left.score);

  const matchedExercises = scored
    .filter((item) => {
      const regionHit = matchedRegions.some((region) => item.card.bodyRegions.includes(region));
      const goalHit = matchedGoals.some((goal) => item.card.trainingGoals.includes(goal));
      return regionHit || goalHit || item.score > 12;
    })
    .slice(0, 8)
    .map((item) => item.card);

  const recommendedFromMatches = new Map<string, RecommendationItem>();

  for (const item of matchedExercises.slice(0, 4)) {
    const linked = await getExerciseRecommendations(item.slug);

    linked.forEach((recommendation) => {
      if (!matchedExercises.some((exercise) => exercise.slug === recommendation.slug)) {
        recommendedFromMatches.set(recommendation.slug, recommendation);
      }
    });
  }

  if (matchedRegions.includes("脚踝")) {
    ["dead-bug-breathing", "glute-bridge-march", "single-leg-balance-reach"].forEach((slug) => {
      if (!recommendedFromMatches.has(slug)) {
        const record = records.find((item) => item.slug === slug);

        if (record) {
          recommendedFromMatches.set(slug, {
            slug,
            name: record.nameZh,
            relationType: "stability_support",
            reason: "脚踝稳定需要核心控制与髋部协同支持。",
          });
        }
      }
    });
  }

  const recommendedExercises = [...recommendedFromMatches.values()].slice(0, 6);

  return {
    query,
    matchedRegions,
    matchedGoals,
    matchedExercises,
    recommendedExercises,
    explanationTags: uniqueStrings(explanationTags.length ? explanationTags : ["规则排序", "语义补全"]),
  };
}

export async function getExerciseDetail(slug: string) {
  const record = await findExerciseBySlug(slug);

  if (!record) {
    return null;
  }

  const recommendations = await getExerciseRecommendations(slug);
  const detail = {
    ...toExerciseCard(record),
    instructions: record.instructionsZh,
    primaryMuscles: record.primaryMuscles,
    secondaryMuscles: record.secondaryMuscles,
    equipment: record.equipment,
    recommendations,
    attribution: {
      contentLicense: record.source.contentLicense,
      contentLicenseUrl: record.source.contentLicenseUrl,
      contentAuthor: record.source.contentAuthor,
      imageLicense: record.source.imageLicense,
      imageAuthor: record.source.imageAuthor,
      sourceUrl: record.source.sourceUrl,
    },
  };

  return detail;
}
