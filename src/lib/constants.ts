import type { SearchAlias } from "@/lib/types";

export const BODY_REGIONS = [
  "颈部",
  "肩部",
  "胸部",
  "上背",
  "下背",
  "手臂",
  "前臂",
  "核心",
  "髋部",
  "臀部",
  "大腿前侧",
  "大腿后侧",
  "内收肌",
  "小腿",
  "脚踝",
  "足部",
  "全身",
] as const;

export const TRAINING_GOALS = [
  "力量",
  "稳定性",
  "灵活性",
  "活动度",
  "平衡",
  "爆发力",
  "耐力",
  "康复辅助",
  "姿势改善",
] as const;

export const SUGGESTED_QUERIES = [
  "强化脚踝",
  "改善圆肩",
  "增强核心稳定",
  "训练下背活动度",
  "提升单腿平衡",
];

export const SEARCH_ALIASES: SearchAlias[] = [
  {
    alias: "脚踝",
    normalizedQuery: "脚踝 稳定性 活动度 足部 小腿",
    bodyRegions: ["脚踝", "足部", "小腿"],
    trainingGoals: ["稳定性", "活动度", "平衡"],
    explanationTags: ["脚踝强化", "足踝控制", "稳定性优先"],
  },
  {
    alias: "踝关节",
    normalizedQuery: "脚踝 稳定性 活动度 足部 小腿",
    bodyRegions: ["脚踝", "足部", "小腿"],
    trainingGoals: ["稳定性", "活动度", "平衡"],
    explanationTags: ["踝关节稳定", "足踝灵活性"],
  },
  {
    alias: "核心稳",
    normalizedQuery: "核心 稳定性 平衡 姿势改善",
    bodyRegions: ["核心", "髋部"],
    trainingGoals: ["稳定性", "平衡", "姿势改善"],
    explanationTags: ["核心控制", "躯干稳定"],
  },
  {
    alias: "圆肩",
    normalizedQuery: "肩部 上背 姿势改善 灵活性",
    bodyRegions: ["肩部", "上背", "胸部"],
    trainingGoals: ["姿势改善", "灵活性", "活动度"],
    explanationTags: ["打开胸椎", "肩胛控制"],
  },
  {
    alias: "肩膀",
    normalizedQuery: "肩部 力量 稳定性 手臂",
    bodyRegions: ["肩部", "手臂"],
    trainingGoals: ["力量", "稳定性"],
    explanationTags: ["肩部力量", "肩带稳定"],
  },
  {
    alias: "lower back mobility",
    normalizedQuery: "下背 活动度 灵活性 核心",
    bodyRegions: ["下背", "核心", "髋部"],
    trainingGoals: ["活动度", "灵活性", "姿势改善"],
    explanationTags: ["lower back mobility", "lumbar friendly"],
  },
];
