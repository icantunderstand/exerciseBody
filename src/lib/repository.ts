import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { BODY_REGIONS, SEARCH_ALIASES, TRAINING_GOALS } from "@/lib/constants";
import { buildPseudoEmbedding } from "@/lib/embedding";
import { getPool, hasDatabaseUrl } from "@/lib/db/client";
import { IMAGE_OVERRIDES } from "@/lib/image-overrides";
import { seedExercises } from "@/lib/seed-data";
import { slugify } from "@/lib/utils";
import type {
  ExerciseAdminUpdate,
  ExerciseDetail,
  ExerciseRecord,
  ExerciseTagUpdate,
  RecommendationItem,
  ReviewStatus,
} from "@/lib/types";

function primaryImage(record: ExerciseRecord) {
  const images = IMAGE_OVERRIDES[record.slug] ?? record.images;

  return images.find((image) => image.isPrimary && image.status === "allowed")
    ?? images.find((image) => image.status === "allowed");
}

export function toExerciseCard(record: ExerciseRecord) {
  const image = primaryImage(record);

  return {
    slug: record.slug,
    name: record.nameZh,
    summary: record.summaryZh,
    primaryImageUrl: image?.imageUrl,
    bodyRegions: record.bodyRegions,
    trainingGoals: record.trainingGoals,
    exerciseType: record.exerciseType,
    difficulty: record.difficulty,
  };
}

export function toExerciseDetail(record: ExerciseRecord, recommendations: RecommendationItem[]): ExerciseDetail {
  const image = primaryImage(record);

  return {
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
      imageLicense: image?.license ?? record.source.imageLicense,
      imageAuthor: image?.author ?? record.source.imageAuthor,
      sourceUrl: record.source.sourceUrl,
    },
  };
}

export async function listBodyRegions() {
  if (!hasDatabaseUrl()) {
    return [...BODY_REGIONS];
  }

  const pool = getPool();
  const { rows } = await pool.query<{ name_zh: string }>(
    "select name_zh from body_regions order by name_zh",
  );
  return rows.map((row) => row.name_zh);
}

export async function listTrainingGoals() {
  if (!hasDatabaseUrl()) {
    return [...TRAINING_GOALS];
  }

  const pool = getPool();
  const { rows } = await pool.query<{ name_zh: string }>(
    "select name_zh from training_goals order by name_zh",
  );
  return rows.map((row) => row.name_zh);
}

export async function listSearchAliases() {
  if (!hasDatabaseUrl()) {
    return SEARCH_ALIASES;
  }

  const pool = getPool();
  const { rows } = await pool.query<{
    alias: string;
    normalized_query: string;
    body_regions: string[];
    training_goals: string[];
    explanation_tags: string[];
  }>(
    "select alias, normalized_query, body_regions, training_goals, explanation_tags from search_aliases order by alias",
  );

  return rows.map((row) => ({
    alias: row.alias,
    normalizedQuery: row.normalized_query,
    bodyRegions: row.body_regions ?? [],
    trainingGoals: row.training_goals ?? [],
    explanationTags: row.explanation_tags ?? [],
  }));
}

function normalizeSeedRecord(record: ExerciseRecord): ExerciseRecord {
  return {
    ...record,
    images: IMAGE_OVERRIDES[record.slug] ?? record.images,
    reviewStatus: record.reviewStatus ?? "draft_translation",
  };
}

async function loadSeedFileIfPresent() {
  try {
    const raw = await readFile(resolve(process.cwd(), "data", "exercises.seed.json"), "utf8");
    return (JSON.parse(raw) as ExerciseRecord[]).map(normalizeSeedRecord);
  } catch {
    return seedExercises.map(normalizeSeedRecord);
  }
}

async function loadSnapshotFileIfPresent() {
  try {
    const raw = await readFile(resolve(process.cwd(), "data", "wger-snapshot.json"), "utf8");
    return (JSON.parse(raw) as ExerciseRecord[]).map(normalizeSeedRecord);
  } catch {
    return null;
  }
}

async function loadLocalRecords() {
  const preferredSource = process.env.LOCAL_EXERCISE_SOURCE;

  if (preferredSource === "seed" || process.env.NODE_ENV === "test") {
    return loadSeedFileIfPresent();
  }

  if (preferredSource === "snapshot") {
    return (await loadSnapshotFileIfPresent()) ?? loadSeedFileIfPresent();
  }

  return (await loadSnapshotFileIfPresent()) ?? loadSeedFileIfPresent();
}

type AggregatedRow = {
  id: number;
  slug: string;
  name_zh: string;
  name_en: string;
  summary_zh: string;
  instructions_zh: string[];
  instructions_en: string[];
  exercise_type: ExerciseRecord["exerciseType"];
  difficulty: ExerciseRecord["difficulty"];
  is_active: boolean;
  review_status: ReviewStatus;
  body_regions: string[];
  training_goals: string[];
  primary_muscles: string[];
  secondary_muscles: string[];
  equipment: string[];
  source_system: "wger";
  source_id: number;
  source_url: string;
  content_license: string;
  content_license_url?: string;
  content_author?: string;
  image_license?: string;
  image_author?: string;
  is_ai_generated_image: boolean;
  images: Array<{
    imageUrl: string;
    isPrimary: boolean;
    status: ExerciseRecord["images"][number]["status"];
    license?: string;
    author?: string;
    isAiGenerated: boolean;
  }>;
  relationships: Array<{
    targetSlug: string;
    relationType: ExerciseRecord["relationships"][number]["relationType"];
    reason: string;
  }>;
  embedding_hints: string[];
};

function mapAggregatedRow(row: AggregatedRow): ExerciseRecord {
  return {
    id: row.id,
    slug: row.slug,
    nameZh: row.name_zh,
    nameEn: row.name_en,
    summaryZh: row.summary_zh,
    instructionsZh: row.instructions_zh ?? [],
    instructionsEn: row.instructions_en ?? [],
    exerciseType: row.exercise_type,
    difficulty: row.difficulty,
    isActive: row.is_active,
    bodyRegions: row.body_regions ?? [],
    trainingGoals: row.training_goals ?? [],
    primaryMuscles: row.primary_muscles ?? [],
    secondaryMuscles: row.secondary_muscles ?? [],
    equipment: row.equipment ?? [],
    source: {
      sourceSystem: row.source_system,
      sourceId: row.source_id,
      sourceUrl: row.source_url,
      contentLicense: row.content_license,
      contentLicenseUrl: row.content_license_url,
      contentAuthor: row.content_author,
      imageLicense: row.image_license,
      imageAuthor: row.image_author,
      isAiGeneratedImage: row.is_ai_generated_image,
    },
    images: IMAGE_OVERRIDES[row.slug] ?? row.images ?? [],
    relationships: row.relationships ?? [],
    embeddingHints: row.embedding_hints ?? [],
    reviewStatus: row.review_status,
  };
}

const SQL_LIST_EXERCISES = `
  select
    e.id,
    e.slug,
    e.name_zh,
    e.name_en,
    e.summary_zh,
    array(select jsonb_array_elements_text(e.instructions_zh)) as instructions_zh,
    array(select jsonb_array_elements_text(e.instructions_en)) as instructions_en,
    e.exercise_type,
    e.difficulty,
    e.is_active,
    e.review_status,
    coalesce((
      select array_agg(distinct br.name_zh order by br.name_zh)
      from exercise_body_regions ebr
      join body_regions br on br.id = ebr.body_region_id
      where ebr.exercise_id = e.id
    ), '{}') as body_regions,
    coalesce((
      select array_agg(distinct tg.name_zh order by tg.name_zh)
      from exercise_training_goals etg
      join training_goals tg on tg.id = etg.training_goal_id
      where etg.exercise_id = e.id
    ), '{}') as training_goals,
    coalesce((
      select array_agg(distinct m.name_zh order by m.name_zh)
      from exercise_primary_muscles epm
      join muscles m on m.id = epm.muscle_id
      where epm.exercise_id = e.id
    ), '{}') as primary_muscles,
    coalesce((
      select array_agg(distinct m.name_zh order by m.name_zh)
      from exercise_secondary_muscles esm
      join muscles m on m.id = esm.muscle_id
      where esm.exercise_id = e.id
    ), '{}') as secondary_muscles,
    coalesce((
      select array_agg(distinct ee.equipment_name order by ee.equipment_name)
      from exercise_equipment ee
      where ee.exercise_id = e.id
    ), '{}') as equipment,
    s.source_system,
    s.source_id,
    s.source_url,
    s.content_license,
    s.content_license_url,
    s.content_author,
    s.image_license,
    s.image_author,
    s.is_ai_generated_image,
    coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'imageUrl', ei.image_url,
          'isPrimary', ei.is_primary,
          'status', ei.status,
          'license', ei.license,
          'author', ei.author,
          'isAiGenerated', ei.is_ai_generated
        )
        order by ei.is_primary desc, ei.id asc
      )
      from exercise_images ei
      where ei.exercise_id = e.id
    ), '[]'::jsonb) as images,
    coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'targetSlug', target.slug,
          'relationType', er.relation_type,
          'reason', er.reason
        )
        order by er.id asc
      )
      from exercise_relationships er
      join exercises target on target.id = er.target_exercise_id
      where er.source_exercise_id = e.id
    ), '[]'::jsonb) as relationships,
    coalesce((
      select array_agg(distinct sa.alias order by sa.alias)
      from search_aliases sa
      where sa.normalized_query ilike '%' || e.name_zh || '%'
    ), '{}') as embedding_hints
  from exercises e
  join exercise_sources s on s.exercise_id = e.id
  where e.is_active = true
  order by e.id asc
`;

export async function listExercises(): Promise<ExerciseRecord[]> {
  if (!hasDatabaseUrl()) {
    return loadLocalRecords();
  }

  const pool = getPool();
  const { rows } = await pool.query<AggregatedRow>(SQL_LIST_EXERCISES);
  return rows.map(mapAggregatedRow);
}

export async function findExerciseBySlug(slug: string) {
  const records = await listExercises();
  return records.find((item) => item.slug === slug) ?? null;
}

export async function getExerciseRecommendations(slug: string) {
  const records = await listExercises();
  const record = records.find((item) => item.slug === slug);

  if (!record) {
    return [];
  }

  return record.relationships
    .map((relationship) => {
      const target = records.find((item) => item.slug === relationship.targetSlug);

      if (!target) {
        return null;
      }

      return {
        slug: target.slug,
        name: target.nameZh,
        relationType: relationship.relationType,
        reason: relationship.reason,
      } satisfies RecommendationItem;
    })
    .filter((item): item is RecommendationItem => Boolean(item));
}

export function createSearchText(record: ExerciseRecord) {
  return [
    record.nameZh,
    record.nameEn,
    record.summaryZh,
    record.instructionsZh.join(" "),
    record.instructionsEn.join(" "),
    record.bodyRegions.join(" "),
    record.trainingGoals.join(" "),
    record.primaryMuscles.join(" "),
    record.secondaryMuscles.join(" "),
    record.embeddingHints.join(" "),
  ].join(" ");
}

export function getEmbeddingForRecord(record: ExerciseRecord) {
  return buildPseudoEmbedding(createSearchText(record));
}

async function ensureTaxonomy(pool = getPool()) {
  for (const region of BODY_REGIONS) {
    await pool.query(
      `
        insert into body_regions (slug, name_zh)
        values ($1, $2)
        on conflict (slug) do update set name_zh = excluded.name_zh
      `,
      [slugify(region), region],
    );
  }

  for (const goal of TRAINING_GOALS) {
    await pool.query(
      `
        insert into training_goals (slug, name_zh)
        values ($1, $2)
        on conflict (slug) do update set name_zh = excluded.name_zh
      `,
      [slugify(goal), goal],
    );
  }

  for (const alias of SEARCH_ALIASES) {
    await pool.query(
      `
        insert into search_aliases (alias, normalized_query, body_regions, training_goals, explanation_tags)
        values ($1, $2, $3::jsonb, $4::jsonb, $5::jsonb)
        on conflict (alias) do update set
          normalized_query = excluded.normalized_query,
          body_regions = excluded.body_regions,
          training_goals = excluded.training_goals,
          explanation_tags = excluded.explanation_tags
      `,
      [
        alias.alias,
        alias.normalizedQuery,
        JSON.stringify(alias.bodyRegions),
        JSON.stringify(alias.trainingGoals),
        JSON.stringify(alias.explanationTags),
      ],
    );
  }
}

async function upsertMuscle(pool: ReturnType<typeof getPool>, name: string) {
  const slug = slugify(name);
  const { rows } = await pool.query<{ id: number }>(
    `
      insert into muscles (slug, name_zh, name_en)
      values ($1, $2, $2)
      on conflict (slug) do update set name_zh = excluded.name_zh
      returning id
    `,
    [slug, name],
  );

  return rows[0].id;
}

export async function seedDatabase(records?: ExerciseRecord[]) {
  if (!hasDatabaseUrl()) {
    throw new Error("DATABASE_URL is required to seed the database.");
  }

  const pool = getPool();
  const sourceRecords = records ?? await loadLocalRecords();
  await ensureTaxonomy(pool);

  for (const record of sourceRecords) {
    const { rows } = await pool.query<{ id: number }>(
      `
        insert into exercises (
          slug, name_zh, name_en, summary_zh, instructions_zh, instructions_en,
          exercise_type, difficulty, is_active, review_status
        )
        values ($1, $2, $3, $4, $5::jsonb, $6::jsonb, $7, $8, $9, $10)
        on conflict (slug) do update set
          name_zh = excluded.name_zh,
          name_en = excluded.name_en,
          summary_zh = excluded.summary_zh,
          instructions_zh = excluded.instructions_zh,
          instructions_en = excluded.instructions_en,
          exercise_type = excluded.exercise_type,
          difficulty = excluded.difficulty,
          is_active = excluded.is_active,
          review_status = excluded.review_status,
          updated_at = now()
        returning id
      `,
      [
        record.slug,
        record.nameZh,
        record.nameEn,
        record.summaryZh,
        JSON.stringify(record.instructionsZh),
        JSON.stringify(record.instructionsEn),
        record.exerciseType,
        record.difficulty,
        record.isActive,
        record.reviewStatus,
      ],
    );

    const exerciseId = rows[0].id;

    await pool.query("delete from exercise_sources where exercise_id = $1", [exerciseId]);
    await pool.query(
      `
        insert into exercise_sources (
          exercise_id, source_system, source_id, source_url,
          content_license, content_license_url, content_author,
          image_license, image_author, is_ai_generated_image
        )
        values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
      `,
      [
        exerciseId,
        record.source.sourceSystem,
        record.source.sourceId,
        record.source.sourceUrl,
        record.source.contentLicense,
        record.source.contentLicenseUrl ?? null,
        record.source.contentAuthor ?? null,
        record.source.imageLicense ?? null,
        record.source.imageAuthor ?? null,
        record.source.isAiGeneratedImage,
      ],
    );

    await pool.query("delete from exercise_images where exercise_id = $1", [exerciseId]);
    for (const image of record.images) {
      await pool.query(
        `
          insert into exercise_images (
            exercise_id, image_url, is_primary, license, author, is_ai_generated, status
          )
          values ($1,$2,$3,$4,$5,$6,$7)
        `,
        [
          exerciseId,
          image.imageUrl,
          image.isPrimary,
          image.license ?? null,
          image.author ?? null,
          image.isAiGenerated,
          image.status,
        ],
      );
    }

    await pool.query("delete from exercise_body_regions where exercise_id = $1", [exerciseId]);
    for (const region of record.bodyRegions) {
      await pool.query(
        `
          insert into exercise_body_regions (exercise_id, body_region_id)
          select $1, id from body_regions where slug = $2
          on conflict do nothing
        `,
        [exerciseId, slugify(region)],
      );
    }

    await pool.query("delete from exercise_training_goals where exercise_id = $1", [exerciseId]);
    for (const goal of record.trainingGoals) {
      await pool.query(
        `
          insert into exercise_training_goals (exercise_id, training_goal_id)
          select $1, id from training_goals where slug = $2
          on conflict do nothing
        `,
        [exerciseId, slugify(goal)],
      );
    }

    await pool.query("delete from exercise_primary_muscles where exercise_id = $1", [exerciseId]);
    for (const muscle of record.primaryMuscles) {
      const muscleId = await upsertMuscle(pool, muscle);
      await pool.query(
        `
          insert into exercise_primary_muscles (exercise_id, muscle_id)
          values ($1, $2)
          on conflict do nothing
        `,
        [exerciseId, muscleId],
      );
    }

    await pool.query("delete from exercise_secondary_muscles where exercise_id = $1", [exerciseId]);
    for (const muscle of record.secondaryMuscles) {
      const muscleId = await upsertMuscle(pool, muscle);
      await pool.query(
        `
          insert into exercise_secondary_muscles (exercise_id, muscle_id)
          values ($1, $2)
          on conflict do nothing
        `,
        [exerciseId, muscleId],
      );
    }

    await pool.query("delete from exercise_equipment where exercise_id = $1", [exerciseId]);
    for (const equipmentName of record.equipment) {
      await pool.query(
        `
          insert into exercise_equipment (exercise_id, equipment_name)
          values ($1, $2)
          on conflict do nothing
        `,
        [exerciseId, equipmentName],
      );
    }

    await pool.query("delete from exercise_embeddings where exercise_id = $1", [exerciseId]);
    await pool.query(
      `
        insert into exercise_embeddings (exercise_id, embedding)
        values ($1, $2::vector)
      `,
      [exerciseId, `[${getEmbeddingForRecord(record).join(",")}]`],
    );
  }

  const refreshed = await listExercises();
  const slugToId = new Map(refreshed.map((item) => [item.slug, item.id]));

  await pool.query("delete from exercise_relationships");
  for (const record of sourceRecords) {
    const sourceId = slugToId.get(record.slug);
    if (!sourceId) continue;

    for (const relationship of record.relationships) {
      const targetId = slugToId.get(relationship.targetSlug);
      if (!targetId) continue;

      await pool.query(
        `
          insert into exercise_relationships (
            source_exercise_id, target_exercise_id, relation_type, reason
          )
          values ($1, $2, $3, $4)
        `,
        [sourceId, targetId, relationship.relationType, relationship.reason],
      );
    }
  }
}

export async function updateExerciseTags(input: ExerciseTagUpdate) {
  if (!hasDatabaseUrl()) {
    throw new Error("Editable tags require DATABASE_URL.");
  }

  const pool = getPool();
  const { rows } = await pool.query<{ id: number }>(
    "select id from exercises where slug = $1",
    [input.slug],
  );

  const exerciseId = rows[0]?.id;

  if (!exerciseId) {
    throw new Error(`Exercise not found: ${input.slug}`);
  }

  await ensureTaxonomy(pool);
  await pool.query("update exercises set review_status = $2, updated_at = now() where slug = $1", [
    input.slug,
    input.reviewStatus,
  ]);

  await pool.query("delete from exercise_body_regions where exercise_id = $1", [exerciseId]);
  for (const region of input.bodyRegions) {
    await pool.query(
      `
        insert into exercise_body_regions (exercise_id, body_region_id)
        select $1, id from body_regions where slug = $2
      `,
      [exerciseId, slugify(region)],
    );
  }

  await pool.query("delete from exercise_training_goals where exercise_id = $1", [exerciseId]);
  for (const goal of input.trainingGoals) {
    await pool.query(
      `
        insert into exercise_training_goals (exercise_id, training_goal_id)
        select $1, id from training_goals where slug = $2
      `,
      [exerciseId, slugify(goal)],
    );
  }
}

export async function updateExerciseAdmin(input: ExerciseAdminUpdate) {
  if (!hasDatabaseUrl()) {
    throw new Error("Editable admin actions require DATABASE_URL.");
  }

  const pool = getPool();
  const { rows } = await pool.query<{ id: number }>(
    "select id from exercises where slug = $1",
    [input.slug],
  );
  const exerciseId = rows[0]?.id;

  if (!exerciseId) {
    throw new Error(`Exercise not found: ${input.slug}`);
  }

  await ensureTaxonomy(pool);

  await pool.query(
    `
      update exercises
      set
        name_zh = $2,
        summary_zh = $3,
        instructions_zh = $4::jsonb,
        review_status = $5,
        updated_at = now()
      where slug = $1
    `,
    [
      input.slug,
      input.nameZh,
      input.summaryZh,
      JSON.stringify(input.instructionsZh),
      input.reviewStatus,
    ],
  );

  await pool.query("delete from exercise_body_regions where exercise_id = $1", [exerciseId]);
  for (const region of input.bodyRegions) {
    await pool.query(
      `
        insert into exercise_body_regions (exercise_id, body_region_id)
        select $1, id from body_regions where slug = $2
      `,
      [exerciseId, slugify(region)],
    );
  }

  await pool.query("delete from exercise_training_goals where exercise_id = $1", [exerciseId]);
  for (const goal of input.trainingGoals) {
    await pool.query(
      `
        insert into exercise_training_goals (exercise_id, training_goal_id)
        select $1, id from training_goals where slug = $2
      `,
      [exerciseId, slugify(goal)],
    );
  }

  await pool.query("delete from exercise_images where exercise_id = $1", [exerciseId]);
  for (const image of input.images) {
    if (!image.imageUrl.trim()) continue;

    await pool.query(
      `
        insert into exercise_images (
          exercise_id, image_url, is_primary, license, author, is_ai_generated, status
        )
        values ($1,$2,$3,$4,$5,$6,$7)
      `,
      [
        exerciseId,
        image.imageUrl,
        image.isPrimary,
        image.license ?? null,
        image.author ?? null,
        image.isAiGenerated,
        image.status,
      ],
    );
  }

  const { rows: slugRows } = await pool.query<{ id: number; slug: string }>(
    "select id, slug from exercises",
  );
  const slugToId = new Map(slugRows.map((item) => [item.slug, item.id]));

  await pool.query("delete from exercise_relationships where source_exercise_id = $1", [exerciseId]);
  for (const relationship of input.relationships) {
    const targetId = slugToId.get(relationship.targetSlug);
    if (!targetId || relationship.targetSlug === input.slug) continue;

    await pool.query(
      `
        insert into exercise_relationships (
          source_exercise_id, target_exercise_id, relation_type, reason
        )
        values ($1,$2,$3,$4)
      `,
      [exerciseId, targetId, relationship.relationType, relationship.reason],
    );
  }
}
