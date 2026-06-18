import Link from "next/link";
import { ExerciseCard } from "@/components/exercise-card";
import { RecommendationList } from "@/components/recommendation-list";
import { SearchForm } from "@/components/search-form";
import { BODY_REGIONS, TRAINING_GOALS } from "@/lib/constants";
import { searchExercises } from "@/lib/search";

function normalizeArray(value: string | string[] | undefined) {
  if (!value) {
    return [];
  }

  return Array.isArray(value) ? value : [value];
}

export default async function SearchPage(props: PageProps<"/search">) {
  const searchParams = await props.searchParams;
  const query = typeof searchParams.q === "string" ? searchParams.q : "";
  const activeRegions = normalizeArray(searchParams.region);
  const activeGoals = normalizeArray(searchParams.goal);
  const activeDifficulty = typeof searchParams.difficulty === "string" ? searchParams.difficulty : "";
  const data = await searchExercises(query);

  const filteredExercises = data.matchedExercises.filter((exercise) => {
    const regionPass = !activeRegions.length || activeRegions.every((region) => exercise.bodyRegions.includes(region));
    const goalPass = !activeGoals.length || activeGoals.every((goal) => exercise.trainingGoals.includes(goal));
    const difficultyPass = !activeDifficulty || exercise.difficulty === activeDifficulty;
    return regionPass && goalPass && difficultyPass;
  });

  return (
    <main className="shell">
      <section className="pageHeader">
        <div>
          <p className="eyebrow">搜索结果</p>
          <h1>{query ? `“${query}” 的训练动作` : "先输入一个训练问题"}</h1>
        </div>
        <SearchForm compact defaultValue={query} />
      </section>

      <section className="filtersLayout">
        <aside className="panel filtersPanel">
          <div className="sectionHeading">
            <p className="eyebrow">筛选</p>
            <h2>当前命中的标签</h2>
          </div>
          <form className="filterForm" action="/search" method="get">
            <input name="q" type="hidden" value={query} />
            <div className="filterBlock">
              <strong>按部位追加过滤</strong>
              <div className="optionList">
                {BODY_REGIONS.map((item) => (
                  <label key={item} className="optionItem">
                    <input
                      defaultChecked={activeRegions.includes(item)}
                      name="region"
                      type="checkbox"
                      value={item}
                    />
                    <span>{item}</span>
                  </label>
                ))}
              </div>
            </div>
            <div className="filterBlock">
              <strong>按目标追加过滤</strong>
              <div className="optionList">
                {TRAINING_GOALS.map((item) => (
                  <label key={item} className="optionItem">
                    <input
                      defaultChecked={activeGoals.includes(item)}
                      name="goal"
                      type="checkbox"
                      value={item}
                    />
                    <span>{item}</span>
                  </label>
                ))}
              </div>
            </div>
            <div className="filterBlock">
              <strong>难度</strong>
              <select className="filterSelect" defaultValue={activeDifficulty} name="difficulty">
                <option value="">全部</option>
                <option value="beginner">beginner</option>
                <option value="intermediate">intermediate</option>
                <option value="advanced">advanced</option>
              </select>
            </div>
            <button className="searchButton filterButton" type="submit">
              应用筛选
            </button>
          </form>
          <div className="filterBlock">
            <strong>训练部位</strong>
            <div className="chipGroup">
              {data.matchedRegions.length ? data.matchedRegions.map((item) => (
                <span key={item} className="chip">{item}</span>
              )) : <span className="emptyText">暂无明确部位标签</span>}
            </div>
          </div>
          <div className="filterBlock">
            <strong>训练目标</strong>
            <div className="chipGroup muted">
              {data.matchedGoals.length ? data.matchedGoals.map((item) => (
                <span key={item} className="chip muted">{item}</span>
              )) : <span className="emptyText">暂无明确目标标签</span>}
            </div>
          </div>
          <div className="filterBlock">
            <strong>解释标签</strong>
            <div className="chipGroup">
              {data.explanationTags.map((item) => (
                <span key={item} className="chip">{item}</span>
              ))}
            </div>
          </div>
          <Link className="textLink" href={query ? `/search?q=${encodeURIComponent(query)}` : "/search"}>
            清空附加筛选
          </Link>
        </aside>

        <div className="resultsColumn">
          <section className="panel">
            <div className="sectionHeading">
              <p className="eyebrow">主结果</p>
              <h2>优先动作</h2>
            </div>
            <div className="resultsGrid">
              {filteredExercises.length ? filteredExercises.map((exercise) => (
                <ExerciseCard key={exercise.slug} exercise={exercise} />
              )) : <p className="emptyText">当前筛选下没有结果，可以换一个更宽泛的问题。</p>}
            </div>
          </section>

          <RecommendationList
            recommendations={data.recommendedExercises}
            title="相关支持动作"
          />
        </div>
      </section>
    </main>
  );
}
