import { TagEditor } from "@/components/tag-editor";
import { listExercises } from "@/lib/repository";

export default async function ReviewPage() {
  const exercises = await listExercises();
  const allExerciseOptions = exercises.map((item) => ({
    slug: item.slug,
    nameZh: item.nameZh,
  }));

  return (
    <main className="shell">
      <section className="pageHeader">
        <div>
          <p className="eyebrow">审核后台</p>
          <p className="lede">现在可以直接编辑训练部位、训练目标和审校状态。图片仍保持只读展示。</p>
        </div>
      </section>

      <section className="panel">
        <div className="reviewList">
          {exercises.map((item) => (
            <TagEditor
              key={item.slug}
              allExerciseOptions={allExerciseOptions}
              exercise={item}
            />
          ))}
        </div>
      </section>
    </main>
  );
}
