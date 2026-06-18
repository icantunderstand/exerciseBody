import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { RecommendationList } from "@/components/recommendation-list";
import { getExerciseDetail } from "@/lib/search";

export default async function ExerciseDetailPage(props: PageProps<"/exercises/[slug]">) {
  const { slug } = await props.params;
  const exercise = await getExerciseDetail(slug);

  if (!exercise) {
    notFound();
  }

  return (
    <main className="shell">
      <section className="detailHero panel">
        <div className="detailHeroCopy">
          <Link className="backLink" href="/search?q=脚踝">
            返回搜索
          </Link>
          <p className="eyebrow">动作详情</p>
          <h1>{exercise.name}</h1>
          <p className="lede">{exercise.summary}</p>
          <div className="detailCompactMeta">
            <div className="pillRow">
              <span className="pill">{exercise.exerciseType}</span>
              {exercise.difficulty ? <span className="pill subtle">{exercise.difficulty}</span> : null}
            </div>
            <div className="detailTagRows">
              <div className="detailTagRow">
                <span className="detailTagLabel">训练部位</span>
                <div className="chipGroup">
                  {exercise.bodyRegions.map((item) => (
                    <span key={item} className="chip">{item}</span>
                  ))}
                </div>
              </div>
              <div className="detailTagRow">
                <span className="detailTagLabel">训练目标</span>
                <div className="chipGroup muted">
                  {exercise.trainingGoals.map((item) => (
                    <span key={item} className="chip muted">{item}</span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="detailHeroVisual">
          <div className="detailVisual">
            {exercise.primaryImageUrl ? (
              <div className="detailImageFrame">
                <Image
                  alt={exercise.name}
                  className="detailImage"
                  fill
                  sizes="(max-width: 960px) 100vw, 40vw"
                  src={exercise.primaryImageUrl}
                />
              </div>
            ) : (
              <div className="detailImagePlaceholder">
                <span>当前没有可公开展示的动作图片</span>
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="detailLayout">
        <div className="detailMain panel">
          <div className="detailBlock">
            <h2>动作步骤</h2>
            <ol className="instructionList">
              {exercise.instructions.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          </div>

          <div className="detailBlock splitFacts">
            <div>
              <h3>主要肌群</h3>
              <p>{exercise.primaryMuscles.join(" / ")}</p>
            </div>
            <div>
              <h3>次要肌群</h3>
              <p>{exercise.secondaryMuscles.join(" / ")}</p>
            </div>
            <div>
              <h3>器械</h3>
              <p>{exercise.equipment.join(" / ")}</p>
            </div>
          </div>
        </div>
      </section>

      <RecommendationList
        recommendations={exercise.recommendations}
        title="相关或支持动作"
      />
    </main>
  );
}
