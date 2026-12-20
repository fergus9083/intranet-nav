# t_63e93f95 — DEF-01/B7 窄屏列漂移修复：实现与自测报告

## 结论（三态）
实现阶段 **DONE**；放行状态仍 **CLOSED**。已挂 QA 复测卡 `t_7731d61b`，由 qa 独立复测后再决定是否放行；前端未自行标 done、未部署。

## 1. 根因（已确认，与 QA 判定一致）
≤720px 下 `.person-row` 首列为 `minmax(56px, max-content)`，列宽随徽标文案的 max-content 宽度变化（今天 56px / 还有 120 天 66.36px / 超出范围 62px），导致第二列 `.person-main`、`.person-side` 及其内部的 `.person-name`/`.group-tag`/`.row-actions` 左缘逐行漂移 10.36px，违反 B7「同类字段跨行 left 极差 ≤1px」。>720px 为固定 88px 三列，极差 0px。

## 2. 变更（唯一写入文件）
文件：`<APP_ROOT>`（gz 权威源）

| 版本 | size | md5 | sha256 |
|---|---|---|---|
| 改前 | 46514 | `15939f638c7837597b9390fd7d3b52fc` | `8e5dd0c72c5d6c20b56cacb943815bd7c02e5e38e1ac2324b4d0229449c89c48` |
| 改后 | 46872 | `d8acef90baa1024107084a49f9077510` | `84e8398df7e18811c87cc6ea21d2d6c579e2e5f51bc66621db50014006561473` |

备份：`<APP_ROOT>`

实际 diff（仅两处）：
```diff
   --page-max: 880px;
   --col-countdown: 88px;
+  /* B7: fixed badge slot on narrow screens. Wide enough for the longest
+     countdown badge ("还有 365 天", ~66px) so badge text length never
+     shifts .person-main / .person-side across rows. */
+  --badge-slot: 72px;

   .person-row {
-    grid-template-columns: minmax(56px, max-content) minmax(0, 1fr);
+    /* B7: fixed first column — badge text length must not move the
+       shared left edge of .person-main / .person-side across rows. */
+    grid-template-columns: var(--badge-slot) minmax(0, 1fr);
   }
```

未改：`app/static/app.js`（md5 `c440e994600a5ac9cdea8aeeea771954`，与 QA 基线一致）、全部 `app/templates/*.html`、钩子/GET 参数/路由。线上 CSS 与 gz 磁盘 sha256 一致（`84e8398d…`）。

## 3. 命令与结果（数据口径：查询串 + 执行时间 + 结果条数）

### 3.1 B7 五档测量
- 查询串：见 `b7fix-FINAL-measurements.json → meta.query`（CDP `Emulation.setDeviceMetricsOverride` + 4 条结构一致、仅徽标文案不同的记录 + 每行 7 个选择器的 `getBoundingClientRect().left`）。
- 判定：跨行 `max(left) - min(left) ≤ 1px`。
- 结果条数：5 档 × 4 行 × 7 选择器 = **140** 次 left 测量。
- 执行时间：390=0.314s / 375=0.287s / 600=0.305s / 720=0.290s / 721=0.290s。

| 视口 | grid 首列 | 7 选择器跨行极差 | 结论 | left 极差(改前) |
|---|---|---|---|---|
| 390 | 72px | 0px（全部） | PASS | 10.36px |
| 375 | 72px | 0px（全部） | PASS | 10.36px |
| 600 | 72px | 0px（全部） | PASS | 10.36px |
| 720 | 72px | 0px（全部） | PASS | 10.36px |
| 721 | 88px（桌面三列，未变） | 0px（全部） | PASS | 0px |

390px 徽标适配：槽宽 72px；徽标宽 今天 40 / 3 天后 53.25 / 还有 120 天 66.36 / 超出范围 62px，全部 < 72px；`badgeRight ≤ 90.36 < mainLeft 108`，无重叠、无横向滚动（`scrollW` ≤ 视口）。最长档单行显示，视觉无裁切（见 390 截图人工核对）。

### 3.2 门禁
- `ssh gz 'cd <APP_ROOT> && .venv/bin/python -m pytest -q'` → 34 passed, rc=0（测试用 tmp_path DB 与测试环境变量，不触碰生产数据）。
- 线上 CSP grep：inline `style=`=0、`on*=`=0、`<style`=0、CSS 外链 `http(s)://`=0、`url(`=0、`script src`=1（同源 app.js）。
- `npm run build` / `npm run check:dist`：不适用于本变更（生日页为 Flask 静态 CSS 应用，gz 无 node/npm，未触碰 Astro 仓）；该两项保持 QA 上轮绿灯状态，由 QA 复测卡复核。

## 4. 证据（绝对路径）
- `evidence/b7fix-FINAL-measurements.json`（含查询串、执行时间、140 条测量结果）
- `evidence/b7fix-final-390.png`、`375.png`、`600.png`、`720.png`、`721.png`
- `work/style.css.before`、`work/style.css.after`（可直接 diff）
- QA 原证据：`<LOCAL_PATH><KANBAN_PATH>`、`b7-drift-breakpoint-scan.json`

## 5. 边界与后续
- QA 复测卡：`t_7731d61b`（assignee qa，ready）。复测通过前 ops 不放行。
- A1/A6（token 口径不同轨）属 `t_28843a63` / `t_05746b4f`，本卡未处理。
- 未执行：部署、GitHub 发码/PR（归 ops/github BOT）；QA 独立复测（归 qa）。
