import Link from "next/link";
import { SearchForm } from "@/components/search-form";
import { BODY_REGIONS, SUGGESTED_QUERIES } from "@/lib/constants";

export default function HomePage() {
  return (
    <main className="shell">
      <section className="hero">
        <div className="heroCopy">
          <p className="eyebrow">Strength Atlas</p>
          <h1>用训练部位、功能标签和自然语言，快速找到真正适合的动作。</h1>
          <p className="lede">
            首版聚焦中文用户常见搜索场景，例如“强化脚踝”“改善圆肩”“增强核心稳定”，并把核心与髋部支持动作一并推荐出来。
          </p>
          <SearchForm />
          <div className="suggestionRow">
            {SUGGESTED_QUERIES.map((item) => (
              <Link key={item} className="suggestionPill" href={`/search?q=${encodeURIComponent(item)}`}>
                {item}
              </Link>
            ))}
          </div>
        </div>
        <div className="heroAside panel">
          <p className="eyebrow">MVP Focus</p>
          <ul className="featureList">
            <li>中文优先搜索体验</li>
            <li>全身训练部位标签覆盖</li>
            <li>脚踝与核心的关联推荐</li>
            <li>动作来源与版权追溯</li>
          </ul>
        </div>
      </section>

      <section className="panel">
        <div className="sectionHeading">
          <p className="eyebrow">按训练部位浏览</p>
          <h2>全身训练部位入口</h2>
        </div>
        <div className="regionGrid">
          {BODY_REGIONS.map((region) => (
            <Link
              key={region}
              className="regionCard"
              href={`/search?q=${encodeURIComponent(region)}`}
            >
              <span>{region}</span>
              <small>查看相关动作</small>
            </Link>
          ))}
        </div>
      </section>

      <section className="twoColumn">
        <div className="panel">
          <div className="sectionHeading">
            <p className="eyebrow">搜索逻辑</p>
            <h2>规则优先，语义补全</h2>
          </div>
          <p className="bodyText">
            查询先归一化到部位、目标和别名，再结合语义相似度和关系规则排序。像“强化脚踝”这样的需求，会优先返回足踝动作，再补充核心与髋稳定支持动作。
          </p>
        </div>

        <div className="panel">
          <div className="sectionHeading">
            <p className="eyebrow">审核后台</p>
            <h2>预留人工审校流程</h2>
          </div>
          <p className="bodyText">
            首版保留中文初译与图片许可的审核状态，避免未经确认的文案和图片直接作为最终内容对外展示。
          </p>
          <Link className="textLink" href="/admin/review">
            查看审核队列
          </Link>
        </div>
      </section>
    </main>
  );
}
