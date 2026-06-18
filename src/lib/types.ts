export type ExerciseType =
  | "functional"
  | "strength"
  | "mobility"
  | "cardio"
  | "balance"
  | "rehab";

export type Difficulty = "beginner" | "intermediate" | "advanced";

export type RelationType =
  | "similar"
  | "progression"
  | "regression"
  | "complementary"
  | "stability_support";

export type ImageStatus = "allowed" | "hidden" | "pending_review";
export type ReviewStatus = "draft_translation" | "review_ready" | "approved";

export type ExerciseCard = {
  slug: string;
  name: string;
  summary: string;
  primaryImageUrl?: string;
  bodyRegions: string[];
  trainingGoals: string[];
  exerciseType: ExerciseType;
  difficulty?: Difficulty;
};

export type RecommendationItem = {
  slug: string;
  name: string;
  relationType: RelationType;
  reason: string;
};

export type ExerciseDetail = ExerciseCard & {
  instructions: string[];
  primaryMuscles: string[];
  secondaryMuscles: string[];
  equipment: string[];
  recommendations: RecommendationItem[];
  attribution: {
    contentLicense: string;
    contentLicenseUrl?: string;
    contentAuthor?: string;
    imageLicense?: string;
    imageAuthor?: string;
    sourceUrl?: string;
  };
};

export type SearchResponse = {
  query: string;
  matchedRegions: string[];
  matchedGoals: string[];
  matchedExercises: ExerciseCard[];
  recommendedExercises: RecommendationItem[];
  explanationTags: string[];
};

export type SearchAlias = {
  alias: string;
  normalizedQuery: string;
  bodyRegions: string[];
  trainingGoals: string[];
  explanationTags: string[];
};

export type ExerciseSource = {
  sourceSystem: "wger";
  sourceId: number;
  sourceUrl: string;
  contentLicense: string;
  contentLicenseUrl?: string;
  contentAuthor?: string;
  imageLicense?: string;
  imageAuthor?: string;
  isAiGeneratedImage: boolean;
};

export type ExerciseImage = {
  imageUrl: string;
  isPrimary: boolean;
  status: ImageStatus;
  license?: string;
  author?: string;
  isAiGenerated: boolean;
};

export type ExerciseRecord = {
  id: number;
  slug: string;
  nameZh: string;
  nameEn: string;
  summaryZh: string;
  instructionsZh: string[];
  instructionsEn: string[];
  exerciseType: ExerciseType;
  difficulty: Difficulty;
  isActive: boolean;
  bodyRegions: string[];
  trainingGoals: string[];
  primaryMuscles: string[];
  secondaryMuscles: string[];
  equipment: string[];
  source: ExerciseSource;
  images: ExerciseImage[];
  relationships: Array<{
    targetSlug: string;
    relationType: RelationType;
    reason: string;
  }>;
  embeddingHints: string[];
  reviewStatus: ReviewStatus;
};

export type ExerciseTagUpdate = {
  slug: string;
  bodyRegions: string[];
  trainingGoals: string[];
  reviewStatus: ReviewStatus;
};

export type ExerciseAdminUpdate = ExerciseTagUpdate & {
  nameZh: string;
  summaryZh: string;
  instructionsZh: string[];
  images: ExerciseImage[];
  relationships: Array<{
    targetSlug: string;
    relationType: RelationType;
    reason: string;
  }>;
};
