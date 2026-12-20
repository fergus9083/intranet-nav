# QA 复测报告 · 斩杀线 tooltip 底部提示碰撞修复 + v1.1 落盘

- 任务：`t_cac55978`（父任务 `t_06a6471e`，前端修复任务）
- 结论三态：**DONE**
- 判定：**PASS / 复测通过 / 站点侧放行（RELEASE_GATE=OPEN）**
- 报告路径：`/Users/fergus/workspace/concert-tracker/qa-kill-line-tooltip-retest-t_cac55978.md`
- 报告 size / sha256：见本卡 `kanban_complete` 的 summary / metadata（自指哈希不写入正文，避免循环）

> 生产发布的最终批准归 PM/站长；本报告仅为 QA 站点侧放行。未改权威源、未碰生产数据、未操作 GitHub。

---

## 1. 复测对象与指纹（哈希仅，含真值不打印）

权威源（工作树，未提交）：`/Users/fergus/Documents/opencode/广州服务器内网化改造/.worktrees/t_515f541e`

| 文件 | md5 | sha256 | 字节 | 与任务单期望 |
|---|---|---|---:|---|
| `src/scripts/ai-radar/kill-line/chart.ts` | `85f32c0821a9831fac5da51363fb1a34` | `6e3f7484e91550a39c863e2abfb3d15121c79d010d3729c226c64fc70b3dda4a` | 21155 | 一致（v1.1 + P1-1） |
| `src/scripts/ai-radar/kill-line/main.ts` | `87acc9033d92735358a22b873d4e6493` | `c78b8f8e26858e6b658e60c3b401cef3e3671f1c36633462eabe27d37c099365` | 24925 | 一致（v1.1） |
| `src/styles/ai-radar/kill-line.css` | `fb6b6a2dc22b2e1da5bf59e33ff70ef9` | `a818fcaa0d70d2d82c7a6a1480324775bbe73b1e1905a67f08e66e42ad50e05e` | 13405 | 一致（v1.1） |
| `public/data/kill-line/snapshot.json` | `815a4bb538197dbbea37a710b9b4ffeb` | `2aa70763f34b5aff9ffc1445abcf2bbca94d4169fbcab878938e4a5b4be6d402` | 70541 | 渲染夹具，构建后 dist 内 md5 一致 |

v1.1 补丁 `kill-line-v11.patch`：`md5=12fb8fd05f5e2029afca813f4ad8030e`（与任务单期望一致）。
P1-1 增量 `p1-1-delta.patch`：`md5` 见父任务附件；逐行复核确认**仅改 `drawTooltip` 几何**：
`rowsTop=68`、`rowsBottom=68+7*18=194`、`h=194+24=218`、行基线 `y+68+i*18`（末行 `y+176`）、提示基线 `y+194+16=y+210`。

---

## 2. 复测环境与方法（独立复现，非采信自报）

- 隔离复现目录：`…/t_cac55978/verify/`（rsync 权威源源码 + 软链 node_modules；**未写权威工作树**）。
- 在隔离目录独立跑 `npm run build`、`npm run check:dist`、`npm test`，记录真实 rc，**不采信前端自报退出码**。
- 用隔离目录**自己构建出的 `dist/`** 起本地静态服务 `http://127.0.0.1:8921/ai-radar/`（loopback，未部署）；`snapshot.json` 随 `public/` 进入 dist，md5 与源一致，渲染非空壳。
- 真实浏览器（CDP `Emulation.setDeviceMetricsOverride`）双视口：`1440×900`（DSF=1）、`375×812`（DSF=1, mobile）。
- 复现路径：打开 `/ai-radar/` → 轮询等待「显示 888 / 888 个模型」→ `#kl-chart.scrollIntoView({block:'center'})` → `focus()` → `Escape` 清旧选 → `ArrowRight` → `Enter`（锁定 tooltip）。
- 截图为**构建产物的真实渲染**，非 AI 生成、非设计师自报图；看图笔录基于截图与 boundingBox，坐标为截图实测。

---

## 3. 逐项验收清单

| # | 检查项 | 结论 | 查询口径 / 实测证据 |
|---|---|---|---|
| 1 | P1-1 桌面 1440×900：底部提示与末行指标分离、无裁切、无越框 | **PASS** | 真实渲染 `qa-1440-full.png` + `qa-1440-chart-2x.png`。卡片约 251×220 CSS，落在图表内；末行「多付溢价 1847.0%」字形下缘 2× y≈546，提示字形 y≈596–620，**净空带 y≈547–595（≈49px 2×≈24px CSS）**；提示下缘距卡片底 ≈7–8px。无重叠/裁切/越框。aria-live「已固定 Northstar-2」 |
| 2 | P1-1 移动 375×812：同上，且卡片完整在 298px 高 canvas 内 | **PASS** | `qa-375-chart-3x.png`（3×）。卡片约 249×220 CSS，四边净空：左≈6/上≈24/右≈88/下≈57 CSS；第 7 行字形底 3× y≈604，提示顶 y≈681，**净空≈77px 3×≈25.7 CSS**（按行盒保守估 17–20 CSS）；提示完整可读，底部内边距≈6.7 CSS。卡片底到 x 轴≈9.7 CSS，未压刻度 |
| 3 | 375 无横向滚动 | **PASS** | `documentElement.scrollWidth − clientWidth = 0`（375−375） |
| 4 | 375 x 轴 5 刻度不重叠 | **PASS** | 3× 图读出 `$0.002/$0.02/$0.2/$2/$20`，中心间距 176–179px 3×（≈59 CSS），最小标签净空≈64px 3×（≈21 CSS） |
| 5 | 几何公式独立重算 | **PASS** | 由源增量自算：末行基线 `y+176` < 卡底 `y+218`；提示基线 `y+210`，距末行基线 34px，距卡底 8px。与渲染卡高≈220px（含边框）吻合 |
| 6 | `npm run build` 可复现 | **PASS** | rc=0，4 页（`/ai-radar/`、`/concert-tracker/`、`/password-generator/`、`/`）；日志 `verify/build.log` |
| 7 | `npm run check:dist` 可复现 | **PASS** | rc=0；14 文件（4 HTML/4 CSS/5 JS），零内联、零外链、JS 无网络；核心 gzip **198.9KB ≤ 200KB**；日志 `verify/checkdist.log` |
| 8 | `npm test` 可复现 | **PASS** | rc=0；tests 78 / pass 78 / fail 0；日志 `verify/test.log` |
| 9 | 严格 CSP 未被破坏 | **PASS** | check:dist 零内联/零外链/JS 无网络字面量全绿（含 `http(s)://`、`javascript:`、`@import`、`srcset`、`meta refresh` 等探测器）；本项由门禁 7 覆盖 |
| 10 | 375 DOM/可访问性抽检 | **PASS** | 实测：`.kl-ico` 17/17 带 `aria-hidden="true"`；chip 类控件默认 active **0**（前端口径 0/12 vendor chip）；`#kl-canvas` `aria-hidden="true"`；`#kl-live` `aria-live="polite"`；scoped 滚动条 CSS 3 条命中 |
| 11 | 产物隐私扫描（发布前内审） | **PASS** | `evidence/privacy_scan.py` 扫描 dist **14 文件**：14 个探测器全部通过伪造样本自检；内网 IP 用**显式网段集合**（RFC1918/CGNAT/回环/链路本地/保留段）判定，**未用 `ipaddress.is_private` 单判**；另以独立的八位组/前缀推理方法做交叉复核（伪造样本 4 内部/2 全局，两法结论一致）；**结果 NO_FINDINGS**。真值只输出文件/类型/行号/计数，未打印任何值 |
| 12 | P2-1 `.kl-model-link` 触控命中区 19.2px | **N/A（不在阻断范围）** | 按任务单为上线风险/例外决策项，本轮不复测、不阻断；由 designer 记录例外或单独排期 |

无 FAIL 项。视觉项按 hard-FAIL 规则独立判定：未见布局塌陷、重叠、比例失真、图文冲突，故不因数字门禁通过而强行放行——两项视觉检查各自独立 PASS。

---

## 4. 证据路径（均本地，未上传生产）

| 证据 | 绝对路径 | bytes | sha256 |
|---|---|---:|---|
| 桌面整屏 | `evidence/qa-1440-full.png` | 182272 | `849b67689604d2a5cf521afbfaa3419f60f101d7b243585901959f73f4e2bdb7` |
| 桌面图表 2× | `evidence/qa-1440-chart-2x.png` | 362342 | 见本卡 metadata |
| 移动整屏 | `evidence/qa-375-full.png` | 81877 | `2dd46613edef69248d12e9b1550ba3270df248dbfe0a2582ff267da1e5de584a` |
| 移动图表 3× | `evidence/qa-375-chart-3x.png` | 237892 | `ce3fd08123913eedcbbfd9782e62526c63019b7dc7cdc1a55b096971a4d9d0e2` |
| 隐私扫描脚本 | `evidence/privacy_scan.py` | 5768 | `91264680d1933cd989504df56831b81fc9fa49e67e4fb0df4dca2d5f44184dd7` |

证据根目录：`/Users/fergus/.hermes/kanban/boards/nav-redesign/workspaces/t_cac55978/evidence/`。
门禁日志：`…/t_cac55978/verify/build.log`、`checkdist.log`、`test.log`。
前端自报截图与笔录：父任务 `t_06a6471e` 附件（`p1fix-1440-full/chart.png`、`p1fix-375-full/chart.png`、`visual-record-p1-1.md`、`p1-1-delta.patch`）——仅作交叉参考，**本报告判定依据为上述 QA 自渲染截图**。

---

## 5. 未做 / 残留风险

- P2-1（19.2px 触控命中区）：按派单不在本轮阻断范围，留 designer 例外记录/排期。
- P3-1：核心 gzip 余量约 1.1KB（198.9/200KB），未新增依赖，余量未变。
- 权威工作树未提交（v1 文件本就未跟踪），QA 未改动；未部署、未改生产数据、未操作 GitHub。

## 6. 声明

- 本报告未复现任何真值/密钥/个人信息值；隐私扫描仅输出文件、类型、行号与计数。
- 权威源与仓库均未被 QA 修改；复测仅在隔离副本与 loopback 服务上进行。
- 结论：**DONE / PASS / 站点侧放行**，可交 ops（生产发布最终批准属 PM/站长）。
