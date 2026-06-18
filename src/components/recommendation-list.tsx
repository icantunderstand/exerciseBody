import Link from "next/link";
import type { RecommendationItem } from "@/lib/types";

type RecommendationListProps = {
  recommendations: RecommendationItem[];
  title: string;
};

export function RecommendationList({ recommendations, title }: RecommendationListProps) {
  if (!recommendations.length) {
    return null;
  }

  return (
    <section className="panel">
      <div className="sectionHeading">
        <p className="eyebrow">推荐动作</p>
        <h2>{title}</h2>
      </div>
      <div className="recommendationList">
        {recommendations.map((item) => (
          <article key={`${item.slug}-${item.relationType}`} className="recommendationCard">
            <div className="pillRow">
              <span className="pill">{item.relationType}</span>
            </div>
            <h3>{item.name}</h3>
            <p>{item.reason}</p>
            <Link className="textLink" href={`/exercises/${item.slug}`}>
              查看动作
            </Link>
          </article>
        ))}
      </div>
    </section>
  );
}
