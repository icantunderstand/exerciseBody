# Strength Atlas

中文优先的健身动作搜索与推荐网站 MVP，基于 `Next.js + Postgres` 设计，同时提供“项目内自带完整数据集”的跨平台本地运行方案。

## 功能范围

- 自然语言搜索，如 `强化脚踝`、`改善圆肩`、`lower back mobility`
- 动作详情页，展示训练标签、肌群、器械和来源许可
- 支持性动作推荐，优先返回核心、髋部、平衡类补充动作
- 审核页，查看中文翻译和图片许可状态

## 快速开始

```bash
npm install
npm run dev
```

打开 [http://localhost:3000](http://localhost:3000)。

默认情况下：

- 本地未配置 `DATABASE_URL` 时，会优先读取项目内的 [data/wger-snapshot.json](/Users/noodles123/Documents/healthApp/data/wger-snapshot.json:1)
- 这样在 Windows / macOS 上都不需要额外安装 Postgres，就能直接使用完整动作数据
- 只有在配置了 `DATABASE_URL` 时，应用才会切换到真实 Postgres

## 脚本

- `npm run dev`：启动本地开发
- `npm run build`：构建项目
- `npm run test`：运行单元测试
- `npm run db:init`：把 [schema.sql](/Users/noodles123/Documents/healthApp/src/lib/db/schema.sql:1) 应用到真实 Postgres
- `npm run db:seed`：导出当前本地种子数据到 `data/exercises.seed.json`
- `npm run db:seed`：如果配置了 `DATABASE_URL`，也会同步把种子数据 upsert 到 Postgres
- `npm run import:wger`：分页抓取 `wger`，清洗成站内结构，并在配置了 `DATABASE_URL` 时直接写入 Postgres
- `npm run images:enrich`：为缺图动作从开放图片源检索候选图片，写回快照，并在配置了 `DATABASE_URL` 时同步入库

## 环境变量

参考 `.env.example`：

- `DATABASE_URL`：可选。配置后切换为真实 Postgres 接入。
- `WGER_API_BASE`：可选。默认 `https://wger.de/api/v2`
- `WGER_LANGUAGE`：可选。默认 `2`，即英文源内容
- `LOCAL_EXERCISE_SOURCE`：可选。`snapshot | seed`，默认优先 `snapshot`

## 数据与版权

- 当前站内默认展示的是项目内快照数据 `data/wger-snapshot.json`，不依赖外部数据库服务。
- 首版对无明确许可图片保留隐藏或待审核状态，详情页会持续展示内容许可信息。

## 管理端

- `/admin/review` 现在支持直接编辑每个动作的训练部位、训练目标、中文文案、图片许可状态和推荐关系。
- `images:enrich` 补回来的图片会默认标记为 `pending_review`，建议在后台确认动作是否匹配后再公开展示。
- 当 `DATABASE_URL` 未配置时，管理端仍可查看数据，但保存标签会失败，这是预期行为。
