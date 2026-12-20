# AI 格局雷达 · 前端展示层（页面私有）

本目录承载 AI 格局雷达在导航站新侧的展示资产，**属于页面私有层**，不放进
`src/components`、`src/data`、`src/styles` 等全站共享目录。

## 文件

| 路径 | 作用 |
| --- | --- |
| `lib/radar-data.mjs` | 数据加载：读取 `data/report.json` / `data/metrics.json`；缺失或非法 JSON 返回 null |
| `lib/radar-data.test.mjs` | `node --test` 单测（临时目录夹具，不依赖真实数据） |
| `lib/report-model.mjs` | 纯渲染模型：把报告/指标投影成页面视图数据；无 DOM、无网络 |
| `lib/report-model.test.mjs` | `node --test` 单测（最小夹具 + 缺失字段防御） |
| `components/HomeRadarSummary.astro` | 首页摘要模块（更新时间/结论/五问/三观察/速览） |
| `components/ReportSection.astro` | 报告章节（s1 去重、s2 稳态观察、其余 claims） |
| `components/ClaimCard.astro` | 单条 claim：结论 + 三态标签 + 五段式明细 + 溯源 |
| `components/DataNote.astro` | 图表数据说明（曲线含义/统计口径/数据来源） |
| `components/EmptyState.astro` | 诚实的空状态（为什么空、缺什么） |
| `components/WindowReadiness.astro` | 7/30/90 天历史窗口就绪度（原生 progress） |
| `components/charts/*.astro` | 构建期静态 SVG：厂商能力、性能-成本散点、价格带、能力增量 |
| `styles/ai-radar.css` | 仅本展示层使用的样式（复用 base-v2 令牌） |

## 数据契约

- 上游产物是 `ai-radar/export/report.json` 与 `ai-radar/export/metrics.json`
  （私有层，被仓库根 `.gitignore` 的 `/ai-radar/` 排除）。**本仓库不保存数据副本**：
  `data/report.json` 与 `data/metrics.json` 也被 `.gitignore` 排除。
- 刷新方式：从上游私有层的导出目录（或上游 worktree）原样复制两个文件到
  `src/ai-radar/data/`，重新跑 `npm run build && npm run check:dist`。
- 数据缺失时构建照常通过：首页摘要与洞察页显示「本期暂无数据」空状态，
  不补占位假数据。
- 展示层只读 JSON，不读原始 API、快照目录或 SQLite，不写任何数据。
- 缺失字段一律显示「无法判断 / 未核验」，不补 0、不外推；本期无变化时保留
  `has_real_change=false` 的诚实语气，不包装成「本期五大变化」。

## 页面

- `/`：在工具网格之上加一个紧凑的「本期 AI 行业洞察」摘要模块。
- `/ai-insights/report/`：行业洞察完整页（五问速答、图表与数据说明、八部分报告、口径与来源）。

## 门禁

- `npm run build`：Astro 静态构建。
- `npm run check:dist`：零内联、零外链、JS 无网络、核心 gzip ≤ 200KB。
- `npm test`：包含 `lib/*.test.mjs` 在内的全部单测。

严格 CSP：无内联 `<style>` / `style=` / `on*`，无外链字体或 CDN；图表为静态 SVG，
洞察页不含任何客户端脚本。
