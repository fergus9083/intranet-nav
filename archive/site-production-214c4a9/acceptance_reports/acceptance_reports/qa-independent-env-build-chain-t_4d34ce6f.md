# 独立验收环境与构建证据链 · 验收报告（任务① / t_4d34ce6f）

**三态结论：DONE**（本任务验收标准全部满足；构建 sha 比对 7/7 一致；独立性三条全部满足）

**放行判定：本卡 go（RELEASE_GATE_ENV=OPEN）** —— 独立环境 + 构建证据链成立，下游卡片（t_e8be5c26 逐条 PRD、t_9cf58793 隐私内审、t_a5854708 同视口视觉、t_19f02973 线上冒烟、t_a5f63ca6 汇总 go/no-go）可依赖本卡产出继续。本卡不是全项目最终 go/no-go（最终 go/no-go 归 t_a5f63ca6），生产发布最终批准仍属 PM/站长。

- **run_id nonce**：`qa-t4d34ce6f-r230-20261220T150238Z-0b96266d`（本次 run=230；下方每条证据均内嵌该 nonce，防粘贴旧输出）
- **本报告路径**：`/Users/fergus/workspace/concert-tracker/qa-independent-env-build-chain-t_4d34ce6f.md`
- **本报告 size / sha256**：见同目录 `qa-independent-env-build-chain-t_4d34ce6f.md.sha256` 侧车文件（自引用哈希不入文件内）
- **证据包绝对路径**：`/Users/fergus/intranet-nav-ct-verify/qa-t4d34ce6f-r230-20261220T150238Z-0b96266d/`
  - 清单：`evidence/SHA256SUMS.txt`（含每条证据的 sha256 / 字节数）
  - 完整日志：`evidence/build.log`、`build-final.log`、`check-dist.log`、`check-dist-final.log`、`npm-test.log`、`chrome-launch.log`
  - 比对表：`evidence/sha-compare.txt`；线上 JS 留存：`evidence/live-KillLineSection.Bjg-Nv0v.js`
  - 环境证明截图：`evidence/env-proof-1440.png`（1440×900，独立 profile 真机渲染）

---

## 1. 环境标识（三条独立性之「环境隔离」证据）

| 项 | 本次独立环境 | 未复用的对象 |
|---|---|---|
| git worktree | `/Users/fergus/intranet-nav-ct-verify/qa-t4d34ce6f-r230-20261220T150238Z-0b96266d/worktree`，新分支 `qa/qa-t4d34ce6f-r230-20261220T150238Z-0b96266d`，HEAD `214c4a97de4d9c69818b217e139246d6186bbf05` | 未进入 frontend 的 `t_515f541e` worktree 构建；仅以只读方式复制其源码 |
| 端口 | `127.0.0.1:8941`（构建前探测 FREE，独立静态服务 `python3 -m http.server`，pid 26748） | 未使用 frontend 端口 / 51138 / 8931 等历史端口 |
| 浏览器 profile | `/Users/fergus/intranet-nav-ct-verify/qa-t4d34ce6f-r230-20261220T150238Z-0b96266d/browser-profile`（全新空目录，`--user-data-dir` 独占） | 未复用任何既有 Chrome profile |
| 依赖 | 中性全量依赖树 `/Users/fergus/Documents/opencode/广州服务器内网化改造/node_modules`（168 顶层条目，Astro 7.5.2） | 未复用 frontend worktree 的 node_modules |

环境可用性实测：`http://127.0.0.1:8941/ai-radar/` → HTTP **200**、9205 B；页面引用 `ai-radar.BTlpVTnN.css`、`KillLineSection…Bjg-Nv0v.js`、`BaseLayout.CpTC8AJz.css` 与本卡产物同指纹；独立 profile 真机截图成功（见 env-proof-1440.png）。

## 2. 权威源锚定（diff-set）

依据 acceptance-verify「锚定权威源、不采信自报」：可部署的斩杀线实现位于 worktree `t_515f541e`，其源码为 git 未跟踪文件（见第 6 节观察项），gz 现网镜像 `~/intranet-nav-sandbox-repo/src` 不含该实现（只有 conclusion-bar 相关文件），故以 `t_515f541e` 工作区源码为权威源，只读复制到本卡 worktree。同步后 15 个源码文件 md5 逐一与权威源一致（PASS）。查询口径：`md5 -q` 逐文件 + `git status --porcelain -uall -C t_515f541e`。

被验源码 md5 清单（15 项，均 PASS）：`snapshot.json=815a4bb5…`、`gen_kill_line_frontend_data.py=354e0392…`、`kill-line-frontend-data.test.mjs=89d8cd28…`、`InvalidNotice.astro=cb70f295…`、`KillLineChart.astro=eff9d79e…`、`KillLineConclusion.astro=ac4a620c…`、`KillLineControls.astro=5155d19d…`、`KillLineLegend.astro=d583a6ab…`、`KillLineSection.astro=5d703474…`、`KillLineTable.astro=79e04a38…`、`StatusBadge.astro=4e14e398…`、`ai-radar.astro=ef67d022…`、`chart.ts=85f32c08…`、`core.ts=91674c60…`、`main.ts=87acc903…`。

## 3. 亲自重跑构建门禁（不采信上游 exit code）

| 命令 | rc | 实测输出摘要 | 证据（含 nonce） |
|---|---|---|---|
| `npm run build` | 0 | 4 页静态构建完成；输出目录为本卡 worktree/dist | `build-final.log` 1511 B / sha256 `2240c209…b07653` |
| `npm run check:dist` | 0 | 干净（14 文件：4 HTML / 4 CSS / 5 JS；零内联、零外链、JS 无网络；核心 gzip 198.9KB ≤ 200KB；五 href 合规） | `check-dist-final.log` 614 B / sha256 `eeac381d…f8657` |
| `npm test`（补充） | 0 | 78/78 PASS，fail=0 | `npm-test.log` 5911 B / sha256 `acccd433…7171766e`（截图见清单） |

关键排错记录（透明披露）：首次用 QA 目录的 5 包精简依赖树构建时，KillLineSection JS 指纹与线上差 60 B（`BJu-KB6-` vs `Bjg-Nv0v`，见 `build.log`/`check-dist.log`：rc 仍 0）；定位为依赖树版本差异而非源码差异（两版 JS 的 `kl_demo`/`firstrun`/`index_version` 语义关键字计数一致，Astro 均 7.5.2）。改用中性全量依赖树（168 条目）干净重建后指纹逐字节复现线上（`build-final.log`）。该次诊断不进入验收证据，仅作过程留痕。

## 4. 构建 sha 比对结果（PASS，7/7 逐字节一致）

口径：reference = 线上已部署产物 `http://<INTERNAL_IP_RFC1918>/_astro/<name>` 实拉字节；candidate = 本卡独立全量重建 `worktree/dist/_astro/<name>`；判据 = sha256 全等。完整表见 `evidence/sha-compare.txt`（sha256 `36fdd82f…4fba644b3fd`，内嵌 nonce），`ALL_MATCH=True (n=7)`。

| 产物 | 线上 sha256 | 本卡重建 sha256 | 结论 |
|---|---|---|---|
| `ai-radar.BTlpVTnN.css` | `181f6eca…ced7d3` | `181f6eca…ced7d3` | MATCH |
| `KillLineSection…Bjg-Nv0v.js` | `d475a55b…c91763` | `d475a55b…c91763` | MATCH |
| `BaseLayout.CpTC8AJz.css` | `071aa321…771243` | `071aa321…771243` | MATCH |
| `PointerOverlay…Dh6PacAj.js` | `9ea6850c…9f69d59` | `9ea6850c…9f69d59` | MATCH |
| `concert-tracker.BT_P-5Rq.css` | `1e59dcea…f74d48` | `1e59dcea…f74d48` | MATCH |
| `concert-tracker.DYuRC3Zd.css` | `e8ad4f08…3517b` | `e8ad4f08…3517b` | MATCH |
| `concert-tracker…CUOIPC9B.js` | `da7417ab…152589` | `da7417ab…152589` | MATCH |

「frontend 声明 sha」口径说明：允许源（任务书/代码/线上产物）中未发现独立的书面 sha 声明文件，故以**线上已部署产物 sha256**作为 frontend 交付声明的可核口径（线上产物即 frontend 声称已交付并上线的那一版）；未读取任何 frontend 自报 build/sha 结果。若 PM 另持有书面声明值，可据此表交叉核对。

## 5. 独立性三条结论（逐条 PASS）

1. **上下文隔离 — PASS**：证据仅取自任务书（总卡 t_b8116ed3 正文）、源码（t_515f541e 只读复制）、线上产物（`<INTERNAL_IP_RFC1918>` 实拉）；未采信任何 frontend 自报 build 结果/sha。透明披露：为定位权威源曾只读查看一份历史 QA 报告（t_175cc30e，属 context-insight 不同功能），其内容未进入本卡任何证据或判定。
2. **环境隔离 — PASS**：独立新分支 worktree + 独立端口 8941 + 独立空 Chrome profile，均未复用 frontend 环境（详见第 1 节）。
3. **证据重跑 — PASS**：本人亲自执行 build + check:dist 并记录完整日志与 rc（第 3 节），产物 sha 与线上声明逐字节一致（第 4 节，7/7），不一致即应 FAIL 的情形未发生。

## 6. 观察项（不构成本卡 FAIL，交汇总卡/PM 处置；QA 不在 GitHub 发声）

- **流程风险（建议 upgrade）**：斩杀线源码为 `t_515f541e` worktree 的 git 未跟踪文件（`?? src/components/ai-radar/`、`?? src/pages/ai-radar.astro` 等 15 项），未合并到 main（main `214c4a9` 不含这些文件）。与任务书「改完必须合并到 main、从合并后唯一产物部署」的约定不符，存在后续被覆盖/丢源风险。本卡证据链已证明「源码→产物→线上」可复现，但合并状态需由汇总卡/PM 决定。
- 本卡未做：逐条 PRD 功能、隐私内审、同视口视觉对照、线上冒烟矩阵、最终 go/no-go —— 均为独立下游卡职责，不越界替代。

## 7. 放行与移交

- 本卡结论 **DONE / 环境门 go**；证据包（路径见首段）交下游 QA 卡与 ops 复用（下游仍须各自带本次 run_id nonce 独立取证，不得粘贴本卡输出当自己的证据）。
- QA 未改源码、未部署、未碰 GitHub、未写入真值或内网数值到日志/聊天；隐私类真值留待 t_9cf58793 按「只报文件名/类型/行号/计数」口径处理。
