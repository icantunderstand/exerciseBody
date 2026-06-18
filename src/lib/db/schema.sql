create extension if not exists vector;

create table if not exists exercises (
  id bigserial primary key,
  slug text not null unique,
  name_zh text not null,
  name_en text not null,
  summary_zh text not null,
  instructions_zh jsonb not null default '[]'::jsonb,
  instructions_en jsonb not null default '[]'::jsonb,
  exercise_type text not null check (exercise_type in ('functional', 'strength', 'mobility', 'cardio', 'balance', 'rehab')),
  difficulty text not null check (difficulty in ('beginner', 'intermediate', 'advanced')),
  is_active boolean not null default true,
  review_status text not null check (review_status in ('draft_translation', 'review_ready', 'approved')) default 'draft_translation',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists exercise_sources (
  id bigserial primary key,
  exercise_id bigint not null references exercises(id) on delete cascade,
  source_system text not null,
  source_id bigint not null,
  source_url text not null,
  content_license text not null,
  content_license_url text,
  content_author text,
  image_license text,
  image_author text,
  is_ai_generated_image boolean not null default false,
  unique (source_system, source_id)
);

create table if not exists exercise_images (
  id bigserial primary key,
  exercise_id bigint not null references exercises(id) on delete cascade,
  image_url text not null,
  is_primary boolean not null default false,
  license text,
  author text,
  is_ai_generated boolean not null default false,
  status text not null check (status in ('allowed', 'hidden', 'pending_review')) default 'pending_review'
);

create table if not exists muscles (
  id bigserial primary key,
  slug text not null unique,
  name_zh text not null,
  name_en text not null
);

create table if not exists exercise_primary_muscles (
  exercise_id bigint not null references exercises(id) on delete cascade,
  muscle_id bigint not null references muscles(id) on delete cascade,
  primary key (exercise_id, muscle_id)
);

create table if not exists exercise_secondary_muscles (
  exercise_id bigint not null references exercises(id) on delete cascade,
  muscle_id bigint not null references muscles(id) on delete cascade,
  primary key (exercise_id, muscle_id)
);

create table if not exists body_regions (
  id bigserial primary key,
  slug text not null unique,
  name_zh text not null
);

create table if not exists exercise_body_regions (
  exercise_id bigint not null references exercises(id) on delete cascade,
  body_region_id bigint not null references body_regions(id) on delete cascade,
  primary key (exercise_id, body_region_id)
);

create table if not exists training_goals (
  id bigserial primary key,
  slug text not null unique,
  name_zh text not null
);

create table if not exists exercise_training_goals (
  exercise_id bigint not null references exercises(id) on delete cascade,
  training_goal_id bigint not null references training_goals(id) on delete cascade,
  primary key (exercise_id, training_goal_id)
);

create table if not exists exercise_relationships (
  id bigserial primary key,
  source_exercise_id bigint not null references exercises(id) on delete cascade,
  target_exercise_id bigint not null references exercises(id) on delete cascade,
  relation_type text not null check (relation_type in ('similar', 'progression', 'regression', 'complementary', 'stability_support')),
  reason text not null
);

create table if not exists exercise_equipment (
  exercise_id bigint not null references exercises(id) on delete cascade,
  equipment_name text not null,
  primary key (exercise_id, equipment_name)
);

create table if not exists search_aliases (
  id bigserial primary key,
  alias text not null unique,
  normalized_query text not null,
  body_regions jsonb not null default '[]'::jsonb,
  training_goals jsonb not null default '[]'::jsonb,
  explanation_tags jsonb not null default '[]'::jsonb
);

create table if not exists exercise_embeddings (
  exercise_id bigint primary key references exercises(id) on delete cascade,
  embedding vector(8) not null
);

create index if not exists exercises_search_idx on exercises using gin (
  to_tsvector('simple', coalesce(name_zh, '') || ' ' || coalesce(name_en, '') || ' ' || coalesce(summary_zh, ''))
);
