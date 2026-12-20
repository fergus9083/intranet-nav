# 交付收口证据 — v0.7.1 — t_e93ddeef

> 本文件为「演唱会行程 · 修复书（交付即上线）」GitHub 侧收口的可审计证据锚点。
> 本次收口 run_id：`rel-te93ddeef-20261220T155910Z-720bc330`
> 本次收口 nonce：`293f2caca638486a8eb4dab1961f20fc`
> AI-assisted，human-reviewed。

## 1. 门禁（均为上游已完成任务的现场证据，非本卡粘贴）

| 门禁 | 任务 | 结论 | run_id | nonce |
|---|---|---|---|---|
| 发布前隐私与产物合规内审 | `t_aaf871b8` | **PASS**（阻断项 0；站点侧隐私门 OPEN，放行 github 归档） | `qa-t_aaf871b8-20261220T154815Z-a493eac3` | `ef62418a4265506ebcb9f2871324b2f8` |
| 线上版本冒烟与部署证据 | `t_cddfc8bd` | **PASS**（一致性判定 PASS；双端口×12 路径真实 HTTP 冒烟；回滚 READY 未触发） | `t_cddfc8bd-run-20261220T154622Z-5b2f2e1a` | `t_cddfc8bd-live-evidence-20261220T154622Z-426ae9837fc74aa48872e1000cb0f21d` |

- 隐私内审报告：`/Users/fergus/workspace/concert-tracker/qa-prerelease-privacy-artifact-audit-t_aaf871b8.md`（sha256 `b035632da0f9eb18b5a49bb9899906a2837a34c66ba6488da42f0b00b641473c`，与 `.md.sha256` 侧车一致）。
- 线上证据包：`/Users/fergus/.hermes/kanban/boards/nav-redesign/artifacts/live-evidence/t_cddfc8bd-run-20261220T154622Z-5b2f2e1a/`；`MANIFEST.json` sha256 `23bf4ac9ae724b7abdb52d7e1fc96408350fc9529e6eb2f27b2f5998f3a3f093`（105 文件独立重算全匹配）。

## 2. 归档完整性（仓库侧）

- 归档 commit：`d3d04be5ed470a890141a5ee09badd7872d66149`（archive commit，tree `8d111f379db05b92aed7be37a3bd726dbfb0bad4`，父 `415ef65a5e8266a927c87e5557ac8270cd86313c`）。
- 归档根：`archive/site-production-214c4a9/`，共 217 文件纳入（code 90 / pages 17 / docs 69 / dist 13 / 脱敏验收报告 28），23 项排除；`archive/MANIFEST.json` 含 included/excluded 逐项 SHA。
- 发布产物 dist 真实隐私命中 0；`report.json` / `metrics.json` / `snapshot.json` / 业务明细 / 密钥 / 日志 / DB / 含内网拓扑文档均未进入发布集。
- 收口不重放归档：本 commit 仅新增本证据文档，归档主体沿用已审计的 `d3d04be5`。

## 3. 产物 SHA ↔ tag ↔ 线上版本 三对应

内网主机统一脱敏为 `<INTRANET_HOST>`；原始 URL 与实测证据保留在内部证据包，不公开。

| 产物 | SHA-256 | 线上 URL（脱敏） | 判定 |
|---|---|---|---|
| `password-generator/index.html` | `98597f5fbe6e0b877961f56091cccbe7996f29e9a08dcbe0490a6594864d0107` | `http://<INTRANET_HOST>:80/password-generator/` · `https://<INTRANET_HOST>:8443/password-generator/` | MATCH |
| `github-stats/index.html` | `19826e95f514598c25943dd1e4a46786d0045ef88bba5efb67715996194383c6` | `http(s)://<INTRANET_HOST>/github-stats/` | MATCH |
| `concert-tracker/index.html` | `787ec94a629eb3f2edeb1044c659334761c309a6f44a9317a9d1d8c1f73c5605` | `http(s)://<INTRANET_HOST>/concert-tracker/` | MATCH（线上为基线快照态） |
| `index.html` | `50112c463bf03f846070b658a53570fde219babeb8f266fc627517bbfd834449` | `http(s)://<INTRANET_HOST>/` | MATCH（线上为设计超集） |

- 线上版本 tag（本地权威 worktree `git describe`）：`v0.5.1-1-g214c4a9`；HEAD `214c4a97de4d9c69818b217e139246d6186bbf05`；部署 ID `t_6fef2908-smoke-20261220T153724Z-d8978ef23965cd50`。
- 核心交付「密码生成器布局修复」产物 `98597f5…` 在归档树 `415ef65`（`archive/password-generator-layout-fix/build/password-generator-index.html`）与线上逐字节一致。
- 判定：**CONSISTENT**，不一致项 0，未触发 rework。

## 4. 边界声明

- 本 Release 是 GitHub 侧「归档与发布」交付物，依据隐私门 PASS 与线上证据一致性 PASS；**不重新裁决**站点侧功能/视觉维度 NO-GO，也不替代 PM/站长对生产发布的最终批准。
- 未执行任何外部互动或增长动作（无 Follow / Star / 评论 / PR / Issue 写操作）。
- 本文件及配套 Release notes 不含任何内网 IP、主机名、密钥、PII 或具体业务/用户数据。
