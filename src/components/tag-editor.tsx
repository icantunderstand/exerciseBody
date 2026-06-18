"use client";

import { useMemo, useState, useTransition } from "react";
import { BODY_REGIONS, TRAINING_GOALS } from "@/lib/constants";
import type { ExerciseImage, ExerciseRecord, RelationType, ReviewStatus } from "@/lib/types";

type TagEditorProps = {
  exercise: ExerciseRecord;
  allExerciseOptions: Array<{ slug: string; nameZh: string }>;
};

type RelationshipDraft = {
  targetSlug: string;
  relationType: RelationType;
  reason: string;
};

const RELATION_OPTIONS: RelationType[] = [
  "similar",
  "progression",
  "regression",
  "complementary",
  "stability_support",
];

export function TagEditor({ exercise, allExerciseOptions }: TagEditorProps) {
  const [nameZh, setNameZh] = useState(exercise.nameZh);
  const [summaryZh, setSummaryZh] = useState(exercise.summaryZh);
  const [instructionsZh, setInstructionsZh] = useState(exercise.instructionsZh.join("\n"));
  const [selectedRegions, setSelectedRegions] = useState<string[]>(exercise.bodyRegions);
  const [selectedGoals, setSelectedGoals] = useState<string[]>(exercise.trainingGoals);
  const [reviewStatus, setReviewStatus] = useState<ReviewStatus>(exercise.reviewStatus);
  const [images, setImages] = useState<ExerciseImage[]>(exercise.images.length ? exercise.images : [{
    imageUrl: "",
    isPrimary: true,
    status: "pending_review",
    license: "",
    author: "",
    isAiGenerated: false,
  }]);
  const [relationships, setRelationships] = useState<RelationshipDraft[]>(exercise.relationships);
  const [message, setMessage] = useState<string>("");
  const [isPending, startTransition] = useTransition();

  const availableTargets = useMemo(
    () => allExerciseOptions.filter((item) => item.slug !== exercise.slug),
    [allExerciseOptions, exercise.slug],
  );

  function toggleValue(values: string[], value: string) {
    return values.includes(value)
      ? values.filter((item) => item !== value)
      : [...values, value];
  }

  function updateImage(index: number, patch: Partial<ExerciseImage>) {
    setImages((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, ...patch } : item));
  }

  function updateRelationship(index: number, patch: Partial<RelationshipDraft>) {
    setRelationships((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, ...patch } : item));
  }

  function submit() {
    startTransition(async () => {
      setMessage("");

      const response = await fetch(`/api/admin/exercises/${exercise.slug}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          nameZh,
          summaryZh,
          instructionsZh: instructionsZh
            .split("\n")
            .map((line) => line.trim())
            .filter(Boolean),
          bodyRegions: selectedRegions,
          trainingGoals: selectedGoals,
          reviewStatus,
          images,
          relationships: relationships.filter((item) => item.targetSlug && item.reason.trim()),
        }),
      });

      if (!response.ok) {
        setMessage("保存失败，请检查数据库配置或表单内容。");
        return;
      }

      setMessage("内容已保存。");
    });
  }

  return (
    <article className="reviewCard reviewCardExpanded">
      <div>
        <h2>{exercise.nameZh}</h2>
        <p>{exercise.nameEn}</p>
      </div>

      <div className="filterBlock">
        <strong>中文名称</strong>
        <input className="filterSelect" onChange={(event) => setNameZh(event.target.value)} value={nameZh} />
      </div>

      <div className="filterBlock">
        <strong>中文摘要</strong>
        <textarea
          className="adminTextarea"
          onChange={(event) => setSummaryZh(event.target.value)}
          rows={3}
          value={summaryZh}
        />
      </div>

      <div className="filterBlock">
        <strong>中文步骤</strong>
        <textarea
          className="adminTextarea"
          onChange={(event) => setInstructionsZh(event.target.value)}
          rows={5}
          value={instructionsZh}
        />
      </div>

      <div className="filterBlock">
        <strong>训练部位</strong>
        <div className="optionList compact">
          {BODY_REGIONS.map((item) => (
            <label key={item} className="optionItem">
              <input
                checked={selectedRegions.includes(item)}
                onChange={() => setSelectedRegions((current) => toggleValue(current, item))}
                type="checkbox"
              />
              <span>{item}</span>
            </label>
          ))}
        </div>
      </div>

      <div className="filterBlock">
        <strong>训练目标</strong>
        <div className="optionList compact">
          {TRAINING_GOALS.map((item) => (
            <label key={item} className="optionItem">
              <input
                checked={selectedGoals.includes(item)}
                onChange={() => setSelectedGoals((current) => toggleValue(current, item))}
                type="checkbox"
              />
              <span>{item}</span>
            </label>
          ))}
        </div>
      </div>

      <div className="filterBlock">
        <strong>图片许可状态</strong>
        <div className="adminList">
          {images.map((image, index) => (
            <div key={`${exercise.slug}-image-${index}`} className="adminCard">
              <input
                className="filterSelect"
                onChange={(event) => updateImage(index, { imageUrl: event.target.value })}
                placeholder="图片 URL"
                value={image.imageUrl}
              />
              <select
                className="filterSelect"
                onChange={(event) => updateImage(index, { status: event.target.value as ExerciseImage["status"] })}
                value={image.status}
              >
                <option value="allowed">allowed</option>
                <option value="hidden">hidden</option>
                <option value="pending_review">pending_review</option>
              </select>
              <input
                className="filterSelect"
                onChange={(event) => updateImage(index, { license: event.target.value })}
                placeholder="license"
                value={image.license ?? ""}
              />
              <input
                className="filterSelect"
                onChange={(event) => updateImage(index, { author: event.target.value })}
                placeholder="author"
                value={image.author ?? ""}
              />
              <label className="optionItem">
                <input
                  checked={image.isPrimary}
                  onChange={(event) => updateImage(index, { isPrimary: event.target.checked })}
                  type="checkbox"
                />
                <span>主图</span>
              </label>
              <label className="optionItem">
                <input
                  checked={image.isAiGenerated}
                  onChange={(event) => updateImage(index, { isAiGenerated: event.target.checked })}
                  type="checkbox"
                />
                <span>AI 图片</span>
              </label>
            </div>
          ))}
        </div>
        <button
          className="ghostButton"
          onClick={() => setImages((current) => [...current, {
            imageUrl: "",
            isPrimary: false,
            status: "pending_review",
            license: "",
            author: "",
            isAiGenerated: false,
          }])}
          type="button"
        >
          添加图片记录
        </button>
      </div>

      <div className="filterBlock">
        <strong>推荐关系</strong>
        <div className="adminList">
          {relationships.map((relationship, index) => (
            <div key={`${exercise.slug}-relationship-${index}`} className="adminCard">
              <select
                className="filterSelect"
                onChange={(event) => updateRelationship(index, { targetSlug: event.target.value })}
                value={relationship.targetSlug}
              >
                <option value="">选择目标动作</option>
                {availableTargets.map((item) => (
                  <option key={item.slug} value={item.slug}>
                    {item.nameZh}
                  </option>
                ))}
              </select>
              <select
                className="filterSelect"
                onChange={(event) => updateRelationship(index, { relationType: event.target.value as RelationType })}
                value={relationship.relationType}
              >
                {RELATION_OPTIONS.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
              <textarea
                className="adminTextarea"
                onChange={(event) => updateRelationship(index, { reason: event.target.value })}
                rows={2}
                placeholder="推荐理由"
                value={relationship.reason}
              />
            </div>
          ))}
        </div>
        <button
          className="ghostButton"
          onClick={() => setRelationships((current) => [...current, {
            targetSlug: "",
            relationType: "complementary",
            reason: "",
          }])}
          type="button"
        >
          添加推荐关系
        </button>
      </div>

      <div className="filterBlock">
        <strong>审校状态</strong>
        <select
          className="filterSelect"
          onChange={(event) => setReviewStatus(event.target.value as ReviewStatus)}
          value={reviewStatus}
        >
          <option value="draft_translation">draft_translation</option>
          <option value="review_ready">review_ready</option>
          <option value="approved">approved</option>
        </select>
      </div>

      <div className="inlineActions">
        <button className="searchButton slim" disabled={isPending} onClick={submit} type="button">
          {isPending ? "保存中..." : "保存全部修改"}
        </button>
        {message ? <span className="statusText">{message}</span> : null}
      </div>
    </article>
  );
}
