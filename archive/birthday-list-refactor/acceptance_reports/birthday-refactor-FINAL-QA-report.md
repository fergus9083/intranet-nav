# 生日提醒 · 列表页重构 — 最终验收报告（QA / t_8e11c29d）

## 0. 三态与结论（首段固定）

**PARTIAL** — 验收已执行完毕，但存在 1 项阻断级 FAIL（B7）与 2 项 HIGH FAIL（A1/A6），**不放行**，`RELEASE_GATE=CLOSED`。打回 frontend／designer 修复后复测；ops 不得据本报告部署生产（生产发布最终批准属 PM/站长）。

- 报告绝对路径：`<LOCAL_PATH><KANBAN_PATH>`
- 报告 sha256/size：见同目录 `birthday-refactor-FINAL-QA-report.md.sha256`（报告不自含哈希）
- 证据根目录（绝对路径）：`<LOCAL_PATH><KANBAN_PATH>`
- run_id：`qa-t8e11c29d-r20261220T152245Z-a7f3c1`；执行时间 2026-12-20 23:22–23:40 CST
- **未完成项**：DEF-01（B7，阻断）、DEF-02（A1/A6，HIGH）、DEF-03（B11/FAB，MED 观察项）

验收依据：`t_989dfc5b`《QA 验收清单与测试矩阵 v1.0》（47 项）+ `t_b40e21a9` 任务单 A1–A7/B1–B12/C 隐性项；实现方交付 `t_93341338`。

---

## 1. 被验文件与哈希清单（只读核验，无值输出）

| 文件 | 来源 | size(B) | md5 | sha256(前16/全) | 结论 |
|---|---|---|---|---|---|
| `<APP_ROOT>` | gz 权威源 | 46514 | `15939f638c7837597b9390fd7d3b52fc` | `8e5dd0c72c5d6c20…c89c48` | 与线上字节一致 |
| 同上（线上 80 `/birthday/static/style.css`） | 线上 | 46514 | `15939f638c7837597b9390fd7d3b52fc` | `8e5dd0c72c5d6c20b56cacb943815bd7c02e5e38e1ac2324b4d0229449c89c48` | 与磁盘一致 |
| `<APP_ROOT>` | gz 权威源 | 2069 | `c440e994600a5ac9cdea8aeeea771954` | — | 未改动（与基线锚点一致） |
| 线上 `app.js` | 线上 | 2069 | `c440e994600a5ac9cdea8aeeea771954` | — | 一致 |
| 线上 `/birthday/` HTML | 线上 80 | 4834 | — | — | HTTP 200 |
| rollback 备份 | gz | 36232 | — | — | `style.css.bak.t_93341338.20261220230943` 存在；回滚 `cp … <APP_ROOT>` |

diff-set：仅 `style.css` 变更（46514 B，前端声明值）；`app.js` 与模板哈希未变（前端交付清单）。隔离构建源自 gz `~/intranet-nav-sandbox-repo` 单向 rsync；`base-v2.css` md5 `71907fb0578a327391094a47b6c6a73d`、`check-dist.mjs` md5 `b261d3c05607c7d512692a8cffd18d46`。**注意**：本次同步 `check:dist` 报 9 文件/六 href，前端 23:13 自报为 7 文件/五 href——外层站点源码在两条卡之间有并行改动（README/tools.ts/scripts mtime 23:17/23:21），属环境观察，不判为本页回归。

---

## 2. 逐项判定（47 项）

图例：PASS / FAIL / N/A；`证据` 均为上节证据根目录下的相对路径。

### 2.1 一票否决阻断项（BLK-1～4）

| 编号 | 判定 | 查询口径与实测 | 证据 |
|---|---|---|---|
| BLK-1 中轴线共线 | **PASS** | 2560/1920/Z250：`#q/#sort/#group/.check-label/.btn` 的 `cy` 全=313.56，极差 **0px**；768/390/375 按规范整组折行，**逐行**极差 **0px**（跨行 cy 极差 228px 系堆叠，非错位） | `bbox/blk1-3-V1-TL.json`、`bbox/layout-{V2,V3-768,V3-390,V3-375,Z250}-TL.json`、`shot/blk1-3-V1-TL-toolbar-crop.png` |
| BLK-2 控件等高 | **PASS** | 规范口径（控件盒=`.check-label` 44px）：`h` 极差 **0px**、`bottom` 极差 **0px**。字面口径（原生 checkbox 16px 字形）会得 `h` 极差 28px、`bottom` 极差 14px——系字形内嵌于 44px 点击盒（checkbox cy 亦=313.56），非布局缺陷；已双口径披露 | 同上 |
| BLK-3 基线一致 | **PASS** | 三个有 label 字段的 `labelTextBaseline−control.cy` 均 = −34.5px，跨字段极差 **0px**；`.check-label` 文本行盒 cy=313.55 vs 盒 cy=313.56（差 0.01px） | `bbox/blk1-3-V1-TL.json` |
| BLK-4 无横向滚动/截断 | **PASS** | 2560/1920/768/390/375、250%（1024 布局视口）：`scrollWidth ≤ innerWidth`（2560/1920/768/390/375 全等；Z250 1009≤1024），关键文字未被 clip | `bbox/layout-*.json` |

### 2.2 A 组 风格一致性（A1–A7）

| 编号 | 判定 | 查询口径与实测 | 证据 |
|---|---|---|---|
| A1 外层共用 token | **FAIL（HIGH）** | 三页同源实取计算值：外层首页与演唱会页均 `--bg:#050506 / --text:#f4f4f2 / --accent:#d6ff4b / --space-1/2/3:8/13/21px / --radius:10px`；生日页为 `#0B0C0F / #F2F0EA / #FF7A45 / 4/8/12px / radius 0`。8 个同名 token 中 6 个值不同，切换存在明确"换站点"割裂 | `bbox/A1-palette-3pages.json`、`bbox/A1-A2-token-compare.json`、`shot/A1-home-V1-TL.png`、`shot/A1-concert-V1-TL.png`、`shot/A1-birthday-V1-TL.png` |
| A2 顶栏对齐 | **N/A（比较对象缺失）** | 外层首页为左对齐堆叠标题 + 卡片网格，无同构 `.site-header`；无法做 ≤1px 逐块对比。风格层不一致计入 A1。生日页自身 header h=76.19、brand cy=65.59、date cy=41.59、nav cy=77.19 | `bbox/layout-V1-TL.json`、`bbox/A1-A2-token-compare.json` |
| A3 导航交互态 | **PASS（本页）** | `.nav-link.is-active` 存在（"列表"，橙色下划线）；键盘 focus 环 `2px solid rgb(255,122,69)`。与外层的态样式对比受 A1 同一 token 分歧限制 | `shot/A1-birthday-V1-TL.png`、`bbox/focus-order-V1-TL.json` |
| A4 装饰线统一 | **PASS（结构）** | `.header-rule`/`.footer-rule` 均存在，粗细/色取自本地 token；风格分歧计入 A1 | `bbox/layout-V1-TL.json` |
| A5 按钮体系 | **PASS** | 工具栏按钮 h=44（`--control-h:44px`），`:focus-visible` 统一 2px 环；btn-add/btn-ghost/btn-primary 变体均可见 | `bbox/blk1-3-V1-TL.json`、`bbox/focus-order-V1-TL.json` |
| A6 暗色同轨 | **FAIL（HIGH）** | 暗色本体达标（见 C8），但色板与外层不同轨：外层 accent `#d6ff4b` vs 生日 `#FF7A45`，bg `#050506` vs `#0B0C0F`，语义色不共用调色板 | `bbox/A1-palette-3pages.json`、`bbox/dark-V1-TD.json` |
| A7 页头字阶 | **PASS（本页）** | eyebrow 11px / page-title 32px / page-lead 14px 三级显式字阶；外层同名字阶对比受 A1 限制 | `bbox/B6-B8-B12-precise.json` |

### 2.3 B 组 对齐与栅格（B1–B12）

| 编号 | 判定 | 查询口径与实测 | 证据 |
|---|---|---|---|
| B1 工具栏共线 | **PASS** | 同 BLK-1/2/3（阻断项） | 同上 |
| B2 工具栏列栅格 | **PASS** | 5 列；≤900 整组折行；各字段 x=881/1175/1351/1527/1619，gap 由 token 统一；各断点无半控件掉行、无横向溢出 | `bbox/blk1-3-V1-TL.json`、`bbox/layout-*.json` |
| B3 checkbox/文字 | **PASS** | checkbox cy=313.56 = 同行控件 cy；`.check-label` 文本 cy=313.55（差 0.01px） | `bbox/blk1-3-V1-TL.json` |
| B4 按钮/输入框等高 | **PASS** | `.btn` h=44 = `#q` h=44，`bottom` 均 335.56 | `bbox/blk1-3-V1-TL.json` |
| B5 页头左右成组 | **PASS** | `.page-head-main` cy=187.38，`.page-head-side` cy=187.38，极差 **0px** | `bbox/layout-V1-TL.json` |
| B6 区块头基线 | **PASS** | title/count/meta 文本行盒 bottom 全=560.75（极差 0px）；行盒中心极差 1.5px，系 13/12/11px 字阶差而非错位；meta right=1696=容器 right | `bbox/B6-B8-B12-precise.json` |
| B7 列表行列栅格 | **FAIL（阻断）** | 2560/768：**x 极差 0px**，PASS；**≤720px：`minmax(56px,max-content)` 使首列随徽标文案变宽——"今天"56px / "还有 120 天"66.36px / "超出范围"62px，`.person-main`/`.group-tag`/`.row-actions` 跨行 left 极差 **10.36px**（≫1px），列漂移**。721px 及以上固定 3 列（88px…）无漂移 | `bbox/rows-V1-S4.json`、`bbox/rows-narrow-grid-diag.json`、`bbox/b7-drift-breakpoint-scan.json`、`bbox/rows-390-diag.json`、`shot/V3-390-TL-S4-synthetic-rows.png`、`shot/V1-TL-S4-synthetic-rows.png` |
| B8 徽标尺寸 | **PASS** | `.badge` 四种 h 全=28.39px / padding 12px / fs 12px；`.group-tag` h 全=27.59px / padding 8px / fs 11px | `bbox/B6-B8-B12-precise.json` |
| B9 空态居中 | **PASS** | `.empty-state` cx=1280 = 容器 cx=1280；mark cy=657.94、title 717.94、lead 749.53，垂直节奏统一 | `bbox/layout-V1-TL.json` |
| B10 间距标尺 | **PASS（结构）** | 本地间距 token 4/8/12/16/20/24/32/40/48 全为 4 的倍数阶梯；同类间距未见双数值 | `bbox/A1-palette-3pages.json`、`reports/live_style.css` |
| B11 FAB 唯一入口 | **PASS（含 MED 观察）** | 计算样式：2560 `btn-add:flex / fab:none`；390 `btn-add:none / fab:flex`——入口唯一。滚到底 FAB.top=772 vs 末行 bottom=632.25，净空 **139.75px**，不遮末行。观察：390 初始滚动位 FAB 短暂遮住"全部记录"右侧 meta 文字（DEF-03） | `bbox/fab-clearance-390.json`、`bbox/b11-entry-390-TL.json`、`shot/V3-390-TL-S4-synthetic-rows.png` |
| B12 字阶层次 | **PASS** | 11 / 32 / 13 / 18(person-name) / 14 / 12 / 12px，h1→卡片标题→正文→辅助单调可辨 | `bbox/B6-B8-B12-precise.json` |

### 2.4 C 组 隐性项（C1–C9）

| 编号 | 判定 | 查询口径与实测 | 证据 |
|---|---|---|---|
| C1 原生控件重置 | **PASS** | `appearance:none` 显式命中 3 处；`#q/#sort/#group` h 全 44px；本地绘制 select 箭头，无 URL/图标字体 | `reports/live_style.css`、`bbox/blk1-3-V1-TL.json` |
| C2 focus-visible | **PASS** | Tab 12 站（skip-link→brand→3 nav→btn-add→q→sort→group→checkbox→应用→新增第一位）逐站 `fv=true`、`outline=2px solid rgb(255,122,69)` | `bbox/focus-order-V1-TL.json` |
| C3 长文本不溢出 | **PASS** | 长姓名 `white-space:normal`/自动换行（行盒 h 增 23.39px，无列溢出）；长分组 `text-overflow:ellipsis`（scrollW 410 / clientW 104）；各视口 `scrollWidth=innerWidth` | `bbox/rows-V1-S4.json`、`shot/V1-TL-S4-synthetic-rows.png` |
| C4 空/加载/错误态 | **PARTIAL（空态 PASS；加载/错误 N/A）** | 线上实有 `.today-empty` 与 `.empty-state`，居中不破版；生产无加载/错误分支，标 N/A 而非 PASS | `bbox/layout-V1-TL.json`、`reports/live_birthday.html` |
| C5 打印不破版 | **PASS** | `@media print` 命中 1 处；打印媒体下 `.header-nav/.toolbar/.fab` 均 `display:none`，`scrollW=innerW`；导出 PDF 293676 B | `bbox/env-media.json`、`shot/C5-print-V1.pdf` |
| C6 高对比度 | **PASS** | forced-colors:active 下 body bg=rgb(0,0,0)/text=rgb(255,255,255)，按钮/输入框边框 `1px solid rgb(255,255,255)`，控件 cy/h 极差 0，无溢出 | `bbox/env-media.json`、`shot/C6-forced-colors-V1.png` |
| C7 reduced-motion | **PASS** | `prefers-reduced-motion:reduce` 下 `.nav-link` transition=0s、`.btn` animation=0s，布局不变 | `bbox/env-media.json` |
| C8 暗色双路径 | **PASS** | 模拟 `prefers-color-scheme:dark`：`color-scheme=dark`、bg=rgb(11,12,15)；正文/背景 17.16:1、muted 8.03:1、eyebrow 7.56:1、输入框边界/表面 3.46:1、徽标 6.69:1（均达 AA）；CSS 注释声明两条 OS 路径归一到同一 token | `bbox/dark-{V1,V3-390}-TD.json`、`shot/{V1,V3-390}-TD-S1-full.png` |
| C9 键盘主流程 | **PASS** | 同 C2；skip-link 首个聚焦可见并指向主内容；`aria-label`/`role=img` 等语义保留 | `bbox/focus-order-V1-TL.json` |

### 2.5 产物合规门禁（G1–G8）

| 编号 | 判定 | 查询口径与实测 | 证据 |
|---|---|---|---|
| G1 check:dist | **PASS** | 权威源同步后隔离副本真跑：`npm run build` rc=0，`npm run check:dist` rc=0；输出"干净（9 文件，4 HTML/3 CSS/2 JS；无内联、无外链、JS 无网络；核心 gzip 23.7KB≤200KB；六 href）"；`npm test` 39/39 PASS | `reports/check_dist_stdout.txt`、`verify/astro/dist/` |
| G2 CSP | **PASS** | 80 与 8443 的 `/birthday/` 及 CSS/JS 均 200 且 `Content-Security-Policy: default-src 'self'; … script-src 'self'; … object-src 'none'`，无 unsafe-inline/eval | `reports/` curl 记录（本次终端输出） |
| G3 零内联 | **PASS** | dist 9 文件 + 线上 HTML/CSS/JS 扫描：内联 `<style>`/无 src `<script>`/`on*`/`style=` 命中 0 | `reports/privacy_dist.txt`（同扫描器 G3/G4 规则）、`reports/live_birthday.html` |
| G4 零外链 | **PASS** | dist 与线上产物 `https?://`/`//cdn`/`@import`/`url(http`/网络请求 API 命中 0 | 同上 |
| G5 产物隐私扫描 | **PASS** | 9 类探测器构造假样本自检 **9/9 命中=1**；dist(9 文件)+生日产物(4 文件)命中 **0**；显式网段集合（RFC1918/CGNAT/ULA/链路本地/回环/this-net/文档/组播）双方法 A(正则+显式CIDR) 与 B(分词+ip_address解析) 分桶均空；`is_private` 仅交叉核对、未作单判；**真值零输出** | `reports/privacy_dist.txt`、`reports/privacy_birthday.txt`、`reports/privacy_scan.py` |
| G6 后端附加项 | **N/A（本次仅改 CSS）** | 未触后端；只读轻查：`<APP_ROOT>` 权限 `drwx------`，配置代码 `os.chmod(db_path,0o600)`，nginx 片段未见 data 直取 alias，未发现应用目录内 .log | 终端只读输出（路径/权限/计数，无值） |
| G7 控制台 | **PASS** | 全部视口/主题/媒体组合 `window.__qa_errors` 计数 0 | `bbox/layout-*.json`、`bbox/env-media.json` |
| G8 资产哈希一致 | **PASS** | 线上 CSS/JS md5 与 gz 磁盘一致（见 §1）；dist 9 文件 sha256 清单已落盘 | `reports/dist_inventory.txt` |

### 2.6 线上实测准入（L1–L7）

| 编号 | 判定 | 查询口径与实测 | 证据 |
|---|---|---|---|
| L1 HTTP | **PASS** | 80 = 200 / 4834 B；8443 = 200 / 4834 B（基线时 8443=400，现已 200） | 终端 curl 原文 |
| L2 关键字 | **PASS** | 「生日提醒」2 次、「新增生日」2 次、「按倒计时查看亲友生日」1 次（≥1）；无 0 命中需复核项 | 终端 `grep -o | wc -l` |
| L3 入口 href | **PASS** | 首页 `/` href 列表含 `/birthday/`（计数 1） | `reports/live_home.html` |
| L4 资源/CSP/控制台 | **PASS** | 同 G2/G3/G4/G7 | 同上 |
| L5 产物哈希 | **PASS** | 同 §1/G8 | 同上 |
| L6 备份/回滚 | **PASS** | 备份存在，回滚命令可粘贴（见 §1） | gz 只读 `ls` |
| L7 报告三态 | **PASS** | 本报告首段三态 + 路径 + 未完成项；sha 在 sidecar | 本文件 + sidecar |

**汇总**：47 项 = PASS 39 / FAIL 3（A1、A6、B7）/ PARTIAL 1（C4）/ N/A 3（A2、C4 子项、G6）。注：C4 按主行计 PARTIAL。

---

## 3. 问题清单（按严重级别）

### DEF-01 — B7 列表行在 ≤720px 出现 10.36px 列漂移（阻断，一票否决）

- **违反编号**：B7（任务单 §3.4 / §4）；触发 §0.4 硬 FAIL「列漂移」。
- **复现**：浏览器开 `http://<INTRANET_HOST>/birthday/`，视口设 390×844（或任意 ≤720px）；注入 ≥3 条徽标文案长度不同的记录（如"今天"/"3 天后"/"还有 120 天"/"超出范围"），比较各行 `.person-name`／`.group-tag`／`.row-actions` 的 `getBoundingClientRect().left`。
- **期望**：同一字段跨行 left 极差 ≤1px；缺字段留空占位，不因内容变化漂移。
- **实际**：首列计算值 `minmax(56px,max-content)` 随徽标文案变宽——56 / 56 / 66.36 / 62px；`.person-main` left = 92 / 92 / 102.36 / 98px，**极差 10.36px**；`.group-tag`、`.row-actions` 同步漂移。721px 及以上为固定 3 列（88px…），极差 0px。
- **证据**：`bbox/rows-narrow-grid-diag.json`、`bbox/b7-drift-breakpoint-scan.json`、`bbox/rows-390-diag.json`、`shot/V3-390-TL-S4-synthetic-rows.png`。
- **建议修复区域**：`style.css` 的 `@media (max-width:720px)` 中 `.person-row` 栅格（约 L1538）与 `.person-countdown`／`.badge` 规则。将首列由 `minmax(56px,max-content)` 改为**固定槽宽**（例如 `var(--badge-slot)`，取能容纳最长徽标的固定值），徽标在槽内定宽/省略，保证 `.person-main`、`.person-side` 左边缘跨行恒定。复测需在 ≤720px 用长短徽标混合数据重跑 B7 测量。
- **责任**：frontend（实现），designer（若需新 token）。

### DEF-02 — A1/A6 与外层站点未共用设计 token（HIGH）

- **违反编号**：A1（与外层共用同一套 token、无割裂感）、A6（共用调色板、暗色同轨）。
- **复现**：分别打开 `http://<INTRANET_HOST>/`（内网导航首页）、`/concert-tracker/`、`/birthday/`，在 DevTools 执行 `getComputedStyle(document.documentElement).getPropertyValue('--bg'|'--text'|'--accent'|'--space-1'|'--radius')`。
- **期望**：同名 token 计算值一致，并排切换看不出两套风格。
- **实际**：外层两页 `--bg:#050506`、`--text:#f4f4f2`、`--accent:#d6ff4b`、`--space-1/2/3:8/13/21px`、`--radius:10px`；生日页 `#0B0C0F`、`#F2F0EA`、`#FF7A45`、`4/8/12px`、`radius 0`；8 个同名 token 中 6 个值不同。
- **证据**：`bbox/A1-palette-3pages.json`、`bbox/A1-A2-token-compare.json`、`shot/A1-*.png`。
- **根因提示**：上游设计卡 `t_f9adc202` 以"#0B0C0F/#F2F0EA/#FF7A45 already present in current birthday CSS"为外层设计语言依据，但该组值实为生日页**自身**旧样式，并非当前外层站点色板；frontend 忠实实现了该规格。
- **建议修复区域**：designer 先确认外层权威 token 来源并给出对齐后的 token 映射表；frontend 将生日页 `style.css` 的色板/间距/圆角改为复用外层同名 token（注意保留本页已达 AA 的对比度与 B1 双固定行结构）。**不得**以"暗色对比度达标"替代 A1/A6 的同轨判定。
- **责任**：designer（定口径）+ frontend（落地）。

### DEF-03 — 390px 初始滚动位 FAB 短暂遮挡区块头 meta（MED 观察项，不单独卡发布）

- **违反编号**：B11（FAB 层级/遮挡）观察；末行遮挡判定 PASS（净空 139.75px）。
- **复现**：390×844 打开有数据的列表页，不滚动，查看"全部记录 · 0"右侧 sort meta。
- **实际**：固定 FAB 覆盖该 meta 右侧，仅露出"按…"；滚动后即恢复。属固定 FAB 与内容经过其下方的常见交叠，非末行遮挡。
- **建议修复区域**：给列表区底部预留 `--fab-safe-area` 或在窄屏将 FAB 上移/改内联主按钮，避免与区块头文字交叠。
- **责任**：frontend（打磨项，PM 决定是否随本次带入）。

---

## 4. 通过项清单（可直接引用的 PASS）

- 阻断 4/4：BLK-1/2/3/4 全 PASS（含 250% 缩放、深色、窄屏逐行口径）。
- 几何：B1–B6、B8–B12 全 PASS；B5 页头左右 cy 精确相等；B8 徽标同类尺寸一致。
- 可访问性：C1/C2/C7/C8/C9 PASS；skip-link 首站、12 站焦点环齐全；暗色对比 17.16/8.03/7.56/3.46/6.69:1 达 AA；reduced-motion 0s。
- 自适应：C3/C5/C6 PASS；长姓名受控换行、长分组省略、打印隐藏装饰控件且 PDF 完整、forced-colors 边界可辨。
- 门禁：G1–G5、G7、G8 PASS（check:dist rc=0、39/39 测试、CSP 严格、零内联零外链、隐私 9/9 自检+零命中双方法、控制台 0 错、哈希一致）。
- 线上：L1–L7 PASS（80/8443 均 200、关键字命中、首页入口在、备份可回滚）。

---

## 5. 看图笔录（基于真实渲染截图，非结构推断）

1. `shot/blk1-3-V1-TL-toolbar-crop.png`：搜索框、排序/分组下拉、应用按钮同处一条水平带；复选框字形内嵌居中，与文字、其余控件近似共线（DOM 实测 cy 全 313.56，极差 0）；无重叠/裁切 → BLK-1/2/3 PASS。
2. `shot/V1-TL-S4-synthetic-rows.png`（2560）：4 行徽标、姓名、分组标签、编辑/删除同列对齐；长姓名换行、长分组省略为"这是一个非常…"，无跨列溢出 → B7(宽屏)/C3/B8 PASS。
3. `shot/V3-390-TL-S4-synthetic-rows.png`（390）：卡片态下各行内容可见，但不同徽标文案使主信息块左缘参差（DOM 实测 10.36px）→ B7 FAIL；FAB 位于右下、初始位遮住区块头 meta（末行无遮挡）→ DEF-03。
4. `shot/A1-home-V1-TL.png`：近黑底、柠檬绿点缀、圆角卡片；`shot/A1-birthday-V1-TL.png`／`shot/V1-TD-S1-full.png`：橙点缀、方角、更紧间距 → 两套视觉语言 → A1/A6 FAIL。

> 视觉判定遵循硬 FAIL 规则：未见布局塌陷/比例失真/文字图形冲突；B7 列漂移按结构规则独立判 FAIL，不因数值门禁通过而回判。

---

## 6. 放行结论与移交

- **站点侧**：`RELEASE_GATE=CLOSED`；**不交 ops 部署**。已建 follow-up：frontend 修 B7、designer+frontend 对齐 A1/A6、github 收 issue 素材（不在 GitHub 直接发声）。
- **复测要求**：修复后在 2560/1920/768/390/375 × 浅/深重跑 §2 全部 FAIL/PARTIAL 项，特别是 ≤720px 长短徽标混合数据的 B7 left 极差 ≤1px 与三页同名 token 一致性；复测通过前不放行。
- **隐私声明**：全过程真值/PII 零输出（隐私扫描仅文件/类型/次数/行号）；未修改任何生产数据/密钥，未发布；仓库未被本卡改动；所有截图与 bbox JSON 仅存本机证据目录。
- **签署**：QA=`qa`；日期=2026-12-20；证据目录=上示 run_id 绝对路径；报告 sha256=见 sidecar。

---

**声明**：本报告仅验收与取证，未修改 `/birthday/` 页面实现、未部署、未触碰线上数据；截图均为构建产物在真实浏览器的渲染，无 AI/生成图替代。
