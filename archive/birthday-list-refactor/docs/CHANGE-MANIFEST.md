# 生日提醒 · 列表页令牌化重构 — 交付清单（t_93341338）

**三态：DONE**（全部验收项在本机/线上实测通过；部署由 ops 走正式流程，生产发布批准归 PM/站长）

## 1. 落盘文件（绝对路径 / size / md5 / sha256）

| 角色 | 绝对路径 | size | md5 | sha256 |
|---|---|---|---|---|
| gz 权威源（已更新） | `<APP_ROOT>` | 46514 | `15939f638c7837597b9390fd7d3b52fc` | `8e5dd0c72c5d6c20b56cacb943815bd7c02e5e38e1ac2324b4d0229449c89c48` |
| 本地同源产物（可复核） | `<LOCAL_PATH><KANBAN_PATH>` | 46514 | `15939f638c7837597b9390fd7d3b52fc` | `8e5dd0c72c5d6c20b56cacb943815bd7c02e5e38e1ac2324b4d0229449c89c48` |
| 线上实际返回（80 端口） | `http://<INTRANET_HOST>/birthday/static/style.css` | 46514 | `15939f638c7837597b9390fd7d3b52fc` | `8e5dd0c72c5d6c20b56cacb943815bd7c02e5e38e1ac2324b4d0229449c89c48` |

**未改动（md5 与基线逐字节一致）**：`app.js` = `c440e994…177954`；`templates/index.html` = `a9328e4d…6ee8de89`；`_person_row.html` = `44f9a0c1…5798`；`base.html` = `9ac85c8c…ec0d`。因此 name/id/class、GET 参数 `q/sort/group/pinned`、路由与 app.js 钩子全部保持兼容；B1 复选框与应用按钮的 label 占位用纯 CSS `::before` 实现，不改 Jinja。

**回滚**：`cp <APP_ROOT> <APP_ROOT>`（备份 size 36232、md5 `c4fff67afcb108986f5e816c75f5a190`，即原权威版本）。

## 2. 构建与门禁（真实执行）

| 命令 | 目录 | rc | 实测输出摘要 |
|---|---|---|---|
| `npm install --no-audit --no-fund` | `…/t_93341338/astro_verify` | 0 | added 203 packages in 1s |
| `npm run build` | 同上 | 0 | `3 page(s) built in 595ms`，生成 `/index.html`、`/concert-tracker/`、`/tool-skeleton/` |
| `npm run check:dist` | 同上 | 0 | `check-dist: 干净（7 个文件，其中 3 个 HTML、2 个 CSS、2 个 JS；无内联、无外链、JS 无网络；核心 gzip 16.7KB ≤ 200KB；五 href 符合 README 规范）` |

> gz 无 node/npm（`node: command not found`），按 skill 约定把 Astro 权威源单向 rsync 到本地验证目录后真实构建。注意：本页是 Flask 独立静态资源，`check:dist` 校验的是 Astro 侧产物与 `/birthday/` 入口链接，Flask CSS 的合规由下方零内联/零外链/CSP 实测另行证明。

## 3. 真实浏览器实测（CDP，Chrome）

测量口径：浏览器 `js()` 执行 `getBoundingClientRect()` / `Range.getClientRects()` / `getComputedStyle()`；每个视口独立 reload；截图存 `evidence/`。数据口径三件套：命令见括号，执行时间为工具实测墙钟，结果条数见每行。

| 视口 | 命令/查询 | 结果 | 条数 |
|---|---|---|---|
| 2560×1440、1920×1080 | `#q/#sort/#group/.field-actions .btn` 的 cy | 全部 `313.56`；`cyRange=0px`；四者 `h=44px` | 每档 4 个控件 |
| 2560×1440、1920×1080 | `.check-label` 与 `#q`、checkbox 的 cy/h | 三者 cy `313.56`；`.check-label h=44`；原生 checkbox `h=16`、`cy=313.56` | 3 个控件 |
| 2560×1440、1920×1080 | 三个 `.field-label` 文本行盒中心 | 均 `279.06`（与控件中心差 34.5px，全字段一致） | 3 个字段 |
| 768×1024 | 同控件 cy | 搜索/排序/分组按整组纵向堆叠；置顶与应用同排 cy 均 `541.56`（同排极差 0） | 5 个控件 |
| 390×844、375×812 | 同控件 cy | 置顶与应用同排 cy 均 `559.16`（同排极差 0）；`.page` bottom padding `116px` | 5 个控件 |
| 2560/1920/390 | 合成 3 行同字段 left 极差（`.person-countdown/.badge/.person-name/.group-tag/.row-actions`） | 全部 `0px`（修 `group-tag` 固定 16ch 槽后） | 5 字段 × 3 行 × 3 档 |
| 375×812 | `scrollTo(bottom)` 后 `.fab` vs `.site-footer` | fab top `740` / bottom `792`；footer bottom `696.1`；净空 `43.9px`（不遮挡） | 1 组 |
| 250% 等效窄档 375 | `documentElement.scrollWidth` vs `innerWidth` | `360 ≤ 375`，无横向滚动（2560/1920/768/390 亦全 ≤） | 5 档 |
| reduced-motion | `Emulation.setEmulatedMedia(feature prefers-reduced-motion=reduce)` → `.btn/.fab` transitionDuration | `0s / 0s` | 2 个控件 |
| forced-colors | `Emulation.setEmulatedMedia(feature forced-colors=active)` → `.btn` border/outline | `rgb(255,255,255)` / `rgb(255,255,0)` | 2 个属性 |
| print | `Emulation.setEmulatedMedia(media=print)` → toolbar/fab/header-nav/display、page padding、body bg | `none/none/none`、`0px`、`rgb(255,255,255)` | 5 个属性 |
| 控制台 | `error`/`unhandledrejection`/`console.error` 钩子计数 | `0` | 3 类钩子 |

线上合规（命令 + 实测）：
- `curl -sD - http://<INTRANET_HOST>/birthday/` → HTTP 200；CSP：`default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; base-uri 'self'; frame-ancestors 'none'; object-src 'none'`（无 unsafe-inline/eval）。80 与 8443 两端口对 `/birthday/`、CSS、JS 均 HTTP 200。
- `curl -s .../birthday/ | python3 -c "re.findall(...)"` → `style=` 0、内联 script 0、外链 0；脚本引用仅 `<script src="/birthday/static/app.js" defer>`。墙钟 `0.05s` / 3 个计数。
- 线上 CSS sha256 复核命令 `curl -s .../style.css | shasum -a 256` → 与上表一致，墙钟 `0.17s`，结果 1 条。

## 4. 实现要点（对应设计规范章节）

- §2 令牌：新增 `--border-input`、11 档字阶、3 档行高、3 档字距、9 档 4px 间距、`--control-h`/`--field-label-h`/`--field-gap`/`--fab-size`/`--col-countdown`/`--ease`/`--dur`/z-index 表；`--radius:0`、无阴影（唯一例外 `is-today` 状态条）。全文 43 个令牌声明、8 个媒体查询、1720 行。
- §3 B1：`.toolbar-row .field` 双固定行（16+4+44），无 label 的两个字段用 `::before` 占位，不改模板；范围限定在 `.toolbar-row`，避免污染 settings/person_form 共用 `.field`。
- §4：工具栏 5 列栅格（≤900px 按整组折成 2 列，避免 721–850px 溢出）；列表 3 列网格；`group-tag` 固定 16ch 槽消除跨行列漂移；`pin-mark` 用 `:has()` 留空槽。
- §5–§6：按钮/徽标/标签/空态/加载态/错误态统一；长姓名两行省略、`text-wrap:pretty`、tabular-nums；`:focus-visible` 2px accent 环；暗色语义色沿用原值。
- §7–§9：四档断点；`@media print`、`forced-colors`、`prefers-reduced-motion` 三态；FAB 底部预留 + 断点分工（≥721 用 btn-add，≤720 用 FAB）。
- §10 魔法数值收敛：`6/10/14px` 等收敛到 `--field-gap/--space-2/--space-3/--space-4`；`160ms ease` → `var(--dur) var(--ease)`；`z-index` → 令牌。

## 5. 交接与已知口径（需下游注意，非功能缺陷）

1. **QA 测量口径**：QA 清单 BLK-2 的脚本把 `.field-check input`（原生 16px checkbox）计入“等高”，会算出 28px 极差；正确口径是量 44px 的 `.check-label`（已实测 cy 与 input/button 完全一致）。同理 ≤768px 控件按规范纵向堆叠，共线性应“按同排比较”，不能把跨排控件放在一个极差里（390px 置顶/应用同排极差 0）。
2. **视觉精调**：页面当前线上数据为 0 条记录，真实列表行以合成数据（假姓名）验证；designer 精调时请在有数据环境复看行内节奏。
3. **issue 素材（交 github BOT，不在本卡直接发声）**：空状态图标仍是“空方框+点”，语义不明确（designer 规范建议后续换日历/蛋糕形）；`check-dist.mjs` 的“五 href”文案与当前实际链接数口径需 PM 核对（与本次 Flask 改动无关）。
