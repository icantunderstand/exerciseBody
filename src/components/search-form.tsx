type SearchFormProps = {
  defaultValue?: string;
  compact?: boolean;
};

export function SearchForm({ defaultValue = "", compact = false }: SearchFormProps) {
  return (
    <form action="/search" method="get" className={compact ? "searchFormCompact" : "searchForm"}>
      <input
        aria-label="搜索训练目标或部位"
        className="searchInput"
        defaultValue={defaultValue}
        name="q"
        placeholder="例如：强化脚踝、改善圆肩、lower back mobility"
      />
      <button className="searchButton" type="submit">
        开始搜索
      </button>
    </form>
  );
}
