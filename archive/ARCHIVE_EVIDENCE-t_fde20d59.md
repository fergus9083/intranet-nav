# 归档发布证据 — t_fde20d59

> 硬终点：生日提醒 · 列表页 视觉与结构重构（nav-redesign 发布链；总卡 t_ce2057b4）。
>
> 本文件是发布可审计性记录，仅含文件名、类别、计数、sha256 与非敏感标识。
> 不含任何具体用户数据、内网主机名 / IP / 网段、`report.json` / `metrics.json` 内容。

## 1. 已归档成果（本 PR 不改动，仅引用）

- 归档 commit：`d3d04be5ed470a890141a5ee09badd7872d66149`
  （`docs(archive): site production results site-production-214c4a9`）
- 权威源 worktree HEAD：`214c4a97de4d9c69818b217e139246d6186bbf05`
- 归档清单：`archive/MANIFEST.json`（逐文件 sha256，与上游审计报告 §3 逐字节一致）
- 版本 tag：`v0.7.0`（lightweight → `d3d04be5`）
- Release：https://github.com/fergus9083/intranet-nav/releases/tag/v0.7.0
- 归档链隐私门禁：`t_b696814c` PASS
  （run_id `qa-tb696814c-r20261220T152222Z-4b67c32207a7ebb8`；nonce `2e6bd62c2ddb2c6b49175419548f81aa`）

## 2. 本 PR 绑定的发布前隐私审计（上游卡 t_33c0cd3d）

- 判定：**PASS**（阻断 FAIL = 0；rework = 0；站点侧发布门禁放行）
- run_id：`qa-t33c0cd3d-r369-20261220T155519Z-a4ad28e34bd4`
- nonce：`87a2af5c0c352290a6f5367934bc480e`
- 审计时间：2026-12-20T15:55:19Z
- 报告 sha256：`667dee9a0ca68bd2bcc9816562ac9c9bc7bbf47723b9098dcffd2063b09d6b57`
- 检测器自检：15/15 PASS；发布载荷 dist 14 文件 15 类检测器 0 真值命中；
  双方法网段复核 PASS。

## 3. 批准归档清单（类别 / 文件数）

| 类别 | 文件数 | 公开判定 |
|---|---:|---|
| 代码 code | 119 | 允许公开（框架） |
| 页面 pages | 14 | 允许公开（框架） |
| 文档 docs | 62 | 框架允许；含内网拓扑者脱敏或仅内部留存 |
| 构建产物 dist | 14 | 允许公开（发布载荷，0 命中） |
| 立项验收报告 | 34 | 脱敏后公开或仅内部留存 |
| 禁止公开数据 | 2 | `report.json` / `metrics.json`：硬性排除 |

逐文件 sha256 见 `archive/MANIFEST.json` 与审计报告 §3。

## 4. 审计 §3.4 批准的 14 个 dist 发布产物 sha256（权威清单）

| 文件 | sha256 |
|---|---|
| `dist/_astro/BaseLayout.CpTC8AJz.css` | `071aa3216df4fe0c2e3bf79912065cfe7f5921412657837c1ea872748e771243` |
| `dist/_astro/KillLineSection.astro_astro_type_script_index_0_lang.Bjg-Nv0v.js` | `d475a55ba73d32becd777670a1a6305fa4dba12fb3139054ffefc081b5c91763` |
| `dist/_astro/PointerOverlay.astro_astro_type_script_index_0_lang.Dh6PacAj.js` | `9ea6850c7dfc6c9f62d13c1e1af42f1a09b7b9daaf59c36e440176c8e9f69d59` |
| `dist/_astro/ai-radar.BTlpVTnN.css` | `181f6eca1c3649c8cd03dd03eeb9f95e8ad11fb6a392beb8dc8f159004ced7d3` |
| `dist/_astro/concert-tracker.BT_P-5Rq.css` | `1e59dcea309a13ef988dd51deec1d6b9b0719b85bdf95bed02f5a9dd09f74c48` |
| `dist/_astro/concert-tracker.DYuRC3Zd.css` | `e8ad4f089e457196363f45f71d7d38da69783b14f8727a29dbb789413325917b` |
| `dist/_astro/concert-tracker.astro_astro_type_script_index_0_lang.CUOIPC9B.js` | `da7417ab237a6947462eff39cf8056b1c48d973113359ba3e2f35055a3152589` |
| `dist/ai-radar/index.html` | `7fd4facb6c87ab1b95f77dd7eeda51a53349e74e339f7997b56612bcb34801f5` |
| `dist/concert-tracker/index.html` | `741a87b946a85619af17c89864229c22ae43fe90ac5ed3cc3502250bc736dcca` |
| `dist/data/kill-line/snapshot.json` | `2aa70763f34b5aff9ffc1445abcf2bbca94d4169fbcab878938e4a5b4be6d402` |
| `dist/index.html` | `5726c5d58d1382cc6982727436faab73fc8f98d529108ad7d3fdf234faac88d4` |
| `dist/password-generator/app.js` | `df72daadd03fe02f5f0b79b7a95aedb36f5186283dbefa37f6391e2477487b5a` |
| `dist/password-generator/crypto.js` | `28bae3d8fe3138272a92f468937e179f5fa3ff9d26f7a7627cfe1117d6061bae` |
| `dist/password-generator/index.html` | `a03ead865faa8705855c0f3107de9358450523f089ab99668f58acbc6d9b9b72` |

注：上表为审计批准的权威清单；Release v0.7.0 实际附件以 Release 页面与
`SHA256SUMS.txt` / `three-way-mapping-v0.7.0.md` 为准（三对应：产物 sha256 ↔ tag ↔ 线上版本）。

## 5. 排除声明

- `report.json` / `metrics.json`（真实业务数据）：git 未跟踪、不在 dist、不在本 PR 载荷。
- 内网主机名 / IP / 网段：不写入本文件；按审计报告 §7 口径脱敏或仅内部留存。
- 密钥 / 令牌 / PII / 日志 / DB：一律不进公开载荷。

## 6. 审计边界

本 PR 仅新增本证据文件；不改动已归档成果（`d3d04be5`）。
AI-assisted，已由人工审核。
