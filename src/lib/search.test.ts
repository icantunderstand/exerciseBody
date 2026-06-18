import { describe, expect, it } from "vitest";
import { BODY_REGIONS } from "@/lib/constants";
import { findExerciseBySlug, listExercises } from "@/lib/repository";
import { searchExercises } from "@/lib/search";

describe("seed data coverage", () => {
  it("covers every planned body region with at least one exercise", async () => {
    const exercises = await listExercises();
    const regions = new Set(exercises.flatMap((exercise) => exercise.bodyRegions));

    BODY_REGIONS.forEach((region) => {
      expect(regions.has(region)).toBe(true);
    });
  });

  it("keeps attribution metadata on records", async () => {
    const exercise = await findExerciseBySlug("single-arm-dumbbell-press");
    expect(exercise?.source.contentLicense).toBe("CC BY-SA 4.0");
  });

  it("preserves editable admin fields on records", async () => {
    const exercise = await findExerciseBySlug("short-foot-hold");
    expect(exercise?.images[0]?.status).toBe("allowed");
    expect(exercise?.images[0]?.imageUrl).toContain("wger.de/media/exercise-images");
    expect(exercise?.relationships[0]?.targetSlug).toBeTruthy();
  });
});

describe("search behavior", () => {
  it("returns ankle actions and core support recommendations for 强化脚踝", async () => {
    const result = await searchExercises("如何强化脚踝");

    expect(result.matchedRegions).toContain("脚踝");
    expect(result.matchedExercises[0]?.bodyRegions).toContain("脚踝");
    expect(result.recommendedExercises.some((item) => item.slug === "dead-bug-breathing")).toBe(true);
  });

  it("prioritizes shoulder strength for 肩膀力量", async () => {
    const result = await searchExercises("肩膀力量");
    expect(result.matchedExercises[0]?.slug).toBe("single-arm-dumbbell-press");
  });

  it("matches english mobility queries through aliasing", async () => {
    const result = await searchExercises("lower back mobility");
    expect(result.matchedRegions).toContain("下背");
    expect(result.matchedExercises.some((item) => item.bodyRegions.includes("下背"))).toBe(true);
  });
});
