import Image from "next/image";
import Link from "next/link";
import type { ExerciseCard as ExerciseCardType } from "@/lib/types";

type ExerciseCardProps = {
  exercise: ExerciseCardType;
};

export function ExerciseCard({ exercise }: ExerciseCardProps) {
  return (
    <article className="exerciseCard">
      {exercise.primaryImageUrl ? (
        <div className="exerciseThumbFrame">
          <Image
            alt={exercise.name}
            className="exerciseThumb"
            fill
            sizes="(max-width: 960px) 100vw, 30vw"
            src={exercise.primaryImageUrl}
          />
        </div>
      ) : null}
      <div className="exerciseCardBody">
        <div className="pillRow">
          <span className="pill">{exercise.exerciseType}</span>
          {exercise.difficulty ? <span className="pill subtle">{exercise.difficulty}</span> : null}
        </div>
        <h3>{exercise.name}</h3>
        <p>{exercise.summary}</p>
        <div className="chipGroup">
          {exercise.bodyRegions.map((region) => (
            <span key={region} className="chip">
              {region}
            </span>
          ))}
        </div>
        <div className="chipGroup muted">
          {exercise.trainingGoals.map((goal) => (
            <span key={goal} className="chip muted">
              {goal}
            </span>
          ))}
        </div>
      </div>
      <Link className="textLink" href={`/exercises/${exercise.slug}`}>
        查看动作详情
      </Link>
    </article>
  );
}
