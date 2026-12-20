# 子页清单与写集冲突检查记录 — t_671c12d9

检查时间：2026-12-20 ｜ 数据源：`~/<KANBAN>`（只读查询）+ <HOST> 权威源 + 线上 curl/browser 实测。

## 1. 开工前并行卡扫描结果

按写集关键词（`SiteFooter.astro` / `BaseLayout.astro` / `src/data/tools.ts` / `src/pages/index.astro` / `scripts/check-dist.mjs` / CSS）扫描看板 304 张卡，命中如下：

| 卡 | 负责人/状态 | 声明写集/重叠点 | 判定 |
|---|---|---|---|
| `t_41846515` 实现统一页脚组件与配置回写 | frontend / **todo** | 本链实现卡（我的下游）；拟写 `SiteFooter.astro`、footer.css、footer-config.json | 唯一预期写主，但被以下卡阻塞 |
| `t_88eb0bf1` ③ 前端实现·子页「更新时间+负责人」统一规范 | frontend / **triage** | 与 t_41846515 **同一功能、同一写集**，未声明具体路径 | **重复实现卡 → 写集冲突** |
| `t_e866fa4b` ② 视觉设计(强制)·子页「更新时间+负责人」统一规范 | designer / **triage** | 与本单（t_671c12d9）设计职责重复 | **重复设计卡 → 需总协调撤销或并入** |
| `t_236e2f79` 密码生成器·界面布局修复 | default / **todo** | 明确声明 `src/data/tools.ts`、`src/pages/index.astro` | 与页脚实现可能触碰的首页/href 列表重叠 |
| `t_b40e21a9` 生日提醒·列表页重构 | default / **todo** | 同上 | 同上 |
| `t_bba5b08c` 演唱会行程·修复书 | default / **todo** | 同上 | 同上 |
| `t_b8116ed3` AI 雷达·斩杀线修复书 | default / **todo** | 同上 | 同上 |
| `t_29e6403b` BOT 上下文·资源总览修复书 | default / **todo** | 同上 | 同上 |
| `t_24e014ff` 首页补回 BOT 上下文入口 | frontend / **done** | 已改 `src/data/tools.ts`、`dist/index.html` | 已完成但**线上 6 href vs 源 5 href 漂移**：后续从源重建会回退 |
| `t_4ea9e740` 实施最小 CSS 布局修复 | frontend / done | CSS 相关，可能触 base-v2.css | 已完成；提醒 frontend 避免在新 footer.css 之外改共享令牌 |
| `t_fdfd0bc6` 修复演唱会数据同步链路 | github / running | 数据链路，非页脚写集 | 无直接冲突，但「最后更新」数据源可能相关，需对齐 |

## 2. 权威源 vs 线上漂移（实测）

```
线上 curl hrefs（6）: /ai-radar/ /birthday/ /bot-context/ /concert-tracker/ /go-quota/ /password-generator/
<DEPLOY_ROOT> hrefs（6）: 同上
<HOST> tools.ts 计数: 5     <HOST> src/data/tools.ts 计数: 5
scripts/check-dist.mjs: EXPECTED_TOOLS = 5（硬编码）
```
⇒ **写集冲突（数据层）**：若从 <HOST> 源重建首页，会丢 `/bot-context/`。立项已把 `tools.ts`/`check-dist.mjs` 列为只读，需总协调决定 5→6 归一后再动。

## 3. N4 门禁判定

`t_d6702890`（交付即上线总卡）父卡 11 张：`t_0b452286, t_236e2f79, t_29e6403b, t_41846515, t_671c12d9, t_ab38b840, t_b40e21a9, t_b8116ed3, t_bba5b08c, t_cefca072, t_fb01847f`。
当前状态：除本卡 `t_671c12d9=running` 外，其余 **全部 todo**。

⇒ **N4 门禁未通过**（要求其它任务全部 done 部署后才开工）。按任务书「冲突则 BLOCKED 并报告总协调，不进入实现」：本单已完成设计与立项，**未进入实现**；已在任务卡留言报告总协调并标 hotspot。

## 4. 冲突处置建议（供总协调裁决）

1. 撤销或并入 `t_e866fa4b`（重复设计卡）与 `t_88eb0bf1`（重复前端卡），明确 `t_41846515` 为唯一实现写主。
2. 裁决 `tools.ts` / `check-dist.mjs` 的 5→6 归一：以线上 6 href 为事实基准，指定唯一写主，避免二次回退。
3. 待 5 张 default 修复书 + QA/ops/github/reviewer 下游卡全部 done 部署后，才放行 `t_41846515` 开工。
4. 前缀 hotspot 已登记：`hotspot: src/data/tools.ts — 线上 6 href / 权威源 5 href，重建首页会删 BOT 上下文入口`。

## 5. 本单写集（设计与立项文档，零站点代码改动）

```
design/footer.css
design/footer-mock.html
design/footer-mock-failure.html
design/footer-mock-noschedule.html
design/impeccable-context.txt
screenshots/*.png (11)
reports/six-steps.md, reports/vision-report.md, reports/detect-*.json/.err, reports/canary/bad-probe.html
footer-spec.md, project-init.md, write-set-conflict-check.md, README.md
```
未触碰 <HOST> 源码、未触碰 `<DEPLOY_ROOT>`、未触碰 `<DEPLOY_ROOT>`；detect 显式 + `--changed` 均 rc=0/[]。
