# 密码生成器布局修复 · GitHub 移交归档 — ACCEPTANCE

- 三态：**DONE**（仓库侧归档完成；tag/Release 按 L3 裁定不自动执行，见 §5）
- run nonce：`tdeddb9a5-run297-20261220T153339Z-68fe7e2e`（本卡本次 run 生成，防粘贴旧输出）
- 归档对象：密码生成器布局修复（宽屏水平居中 / 两栏铺满 / ≤768 单列，CSS 最小修复 +63/−3，DOM 与脚本零改动）
- 归属链：诊断 → 实现 → QA(RELEASE_GATE=OPEN) → ops 部署(双端口冒烟 8/8) → **GitHub 硬终点(本卡)** → reviewer 收尾复盘
- 源报告留存位置：各上游看板卡 attachments（内部）；本归档仅含框架，不含内部 IP / 绝对路径 / 主机名 / 密钥 / 业务数据。

## 1. 完成门禁对照
| # | 门禁 | 结论 |
|---|---|---|
| 1 | 生产成果归档到仓库（诊断/变更/QA/部署/回滚/构建产物清单） | DONE — 见本目录 6 份框架文档 + `build/` |
| 1b | 产物 sha ↔ tag ↔ 线上版本三对应 | DONE（tag 项为裁定说明） — 见 `MANIFEST.json` `three_way_correspondence` |
| 2 | 版本 tag + Release | **裁定：不创建**（L3 需人工确认 + main 源落后，见 §5） |
| 3 | PR/Issue 分诊（只登记框架，不填具体数据） | DONE — 见 `ISSUE-TRIAGE.md`（3 条骨架，未发布） |
| 4 | 发布前隐私内审（只发框架不发具体数据） | PASS — 见 §4 |
| 5 | 外部互动需用户拍板 | **仅仓库归档，无外部互动** — 见 §6 |
| 6 | 交付 commit/tag/Release URL 或裁定说明 + nonce | DONE — 见 §7 与 `MANIFEST.json` |

## 2. 修复要点（框架）
- 症状：S1 偏瘦/纵向过长、S2 左右留白过多、S3 居中偏左、S4 旧版 CSS 残留并存。
- 修复：`.page`/`.pg-page` 宽度改 `min(1120px,92vw)` + 水平居中；`.pg-panel` 改 `max-width:100%`；≥960 两栏、<960 单列回退；内容层 `position:relative;z-index:1` 守卫。仅 HTML/CSS，DOM `id/name/class`、脚本逻辑、暗色主题、无障碍属性全部守恒。
- 构建门禁：`npm run build` rc=0；`npm run check:dist` rc=0（零内联、零外链、核心 gzip 159.3KB ≤ 200KB）。

## 3. 验收结论（框架）
- QA 矩阵 24/24 PASS（布局 6 / 功能 5 / 无障碍 4 / 合规 9）；console error=0。
- 三档断点：2560×1440 左右 margin 720/720、面板中心=视口中心；1920×1080 400/400；≤768 单列无横向滚动，溢出差均 0。
- 线上双端口（80 / 8443）8 项冒烟全过：HTTP 200、关键字「密码生成器」=2、首页 href 含入口、CSS/JS 全 200、CSP 头存在、线上 sha256 与权威逐字节一致、零内联零外链。

## 4. 隐私内审（PASS）
- 公开树仅含：框架说明、内容 sha256、HTTP 码、计数、文件名、CSS/HTML 构建产物。
- 已排除：内网 IP、本机绝对路径、内部主机名、用户名、密钥/token、业务数据副本（`report.json`/`metrics.json` 类文件）。
- 两份 `build/` 构建产物经正则扫描：internal_ip=0 / abs_home=0 / token=0 / hostname=0。

## 5. tag / Release 裁定（L3 — 不自动执行）
**裁定：本次不创建版本 tag、不发布 Release。** 理由（证据驱动）：
1. 角色硬规则：发布 Release/Package、改仓库元数据为 L3，必须人工确认，BOT 不得自动执行。
2. 源不一致：远端 main 的 `src/styles/base-v2.css` 为修复前版本（sha256 `e85214e7…`，无 `min(1120px`），修复权威源（`d3bfd84b…`）仅存在于本地/gz 工作副本与线上产物。此刻打 tag 会把“修复前源码”标成修复版本，形成错误对应。
3. 合回 main 属改站点代码，超出本卡只读交接范围（红线）。
**给出路径（供人工确认后执行）**：先由责任人把权威源按行区间合回 main（注意共享文件 hotspot：另一 worktree 追加了无关结论条 CSS，禁止整文件覆盖），重跑 build/check:dist，确认 main 源 sha256 = `d3bfd84b…` 且与线上产物一致后，再由人工创建 tag 与 Release。tag 号与版本号在发布时按 SemVer 确认（仓库规范：CHANGELOG 头部“Version numbers are confirmed at release time (S9)”）。

## 6. 外部互动（用户拍板项）
**仅仓库归档，无外部互动。** 未创建 Issue/PR、未发评论/Reaction、未 Star/Follow、未提交 Awesome、未做涨粉动作。如需把 §3 issue 框架转为真实公开 Issue，须用户逐条拍板（L2），本卡不攒清单、不挂起。

## 7. commit / URL
归档 commit（父提交 = 归档前 main HEAD `45417a4a66974d612dddaf927cd3a825be91d4a8`）的 SHA 与 URL 随本卡 handoff 交付；`MANIFEST.json` `commit` 字段标记 pending，避免自引用。`MANIFEST.json` `three_way_correspondence` 记录产物/线上/tag 对应。

---
nonce: `tdeddb9a5-run297-20261220T153339Z-68fe7e2e`
