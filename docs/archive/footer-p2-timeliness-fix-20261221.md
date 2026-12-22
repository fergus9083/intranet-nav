# Archive Evidence · P2 页脚时效字段失效修复（技术立项·站长）

- archive_id: footer-p2-timeliness-fix-20261221
- nonce: github-t3f2c12f4-run595-20261221T103546Z-de635411
- run_id: 595
- card: t_3f2c12f4 (GitHub管家硬终点)
- produced_by: github BOT (fergus9083)
- produced_at_utc: 2026-12-21T10:36:00Z
- three_state: **IN_PROGRESS（站长 L2/L3 已批准；本 PR 执行源码入库+归档；tag/Release 待合并后执行）**

## 1. 目标 vs 实际

| 目标（卡门禁） | 实际 | 状态 |
|---|---|---|
| 归档生产成果(代码/页面/文档/构建产物/立项验收报告)到仓库 | 本 PR 归档源码机制 + 脱敏归档文档（含三对应清单/隐私内审结论/证据链索引） | DONE（随 PR） |
| 版本 tag + Release | 待本 PR 合并后执行（L3 已批准，目标 v0.7.7） | PENDING（合并后） |
| PR/Issue 分诊 | 已完成只读分诊：open issues=0；3 条内部素材草稿待审批（不外发） | DONE |
| 产物sha↔tag↔线上版本 三对应清单 | 已产出 THREE-WAY-MAPPING.md（artifact==served==gz disk 三向一致；与当前 main/tag=v0.7.6 不一致的漂移已显式标注） | DONE |
| 发布前仓库侧隐私内审 | 已产出 PRIVACY-AUDIT.md + SENSITIVE-SCAN.txt；结论：候选框架源码/产物可归档，report.json/metrics.json 禁止入库；本地绝对路径需剥离 | DONE |
| 外部互动/增长需用户拍板 | 无外部互动执行；仅草稿待拍板 | DONE |
| 交付 commit/tag/Release URL | PR URL 将在本次执行产出；tag/Release URL 待合并后产出 | PENDING |

## 2. 上游证据链（只读复核）

| 环节 | 卡 | run | nonce | 结论 | 关键证据 |
|---|---|---:|---|---|---|
| 机制闭环（前端） | t_b55871ff | 579 | frontend-t_b55871ff-run579-20261221T073700Z-mechclose | DONE(待QA独立复验) | MECHANISM-CLOSURE-REPORT.md sha256=9a0826cb57052d4544e14ac67df0b77a3e758267e82e631e057a62355a768298 |
| 部署+冒烟（ops） | t_5228e4dd | 592 | ops-t5228e4dd-run592-20261221T100720Z-006e4244329e | DONE(待复核) | OPS-DEPLOY-run592-...md sha256=73fbff224ed1725ae9cf2c919a49d5697671d337b4b61a6bdbafd90b0d0d73f0; MANIFEST sha256=df9f72b099e354f3106c81b7dc346a0d7c4cbb7089f11b8fc02126f1affc4d86 |
| PM 线上实测 | t_f3d47108 | 594 | pmft-f3d47108-run594-20261221T101934Z-c1907a940cf2 | DONE(实测门禁全绿，交reviewer/PM决策) | PM-SUMMARY sha256=84fdfee4f03a472d31bc273d3db686967c0d6cd9d20d1e95ab05a82ba0e07b0e; MANIFEST sha256=dac0d07635567b4b718998d7c38ee35d49e0c2c59e8af7d9f7debcf8634f949a |
| issue 素材 | t_e00fd910 | — | frontend-t_b55871ff-run579-20261221T073700Z-mechclose | DONE(仅素材) | ISSUE-MATERIALS-...md sha256=7469a69d15ae4de7fe30e4a15aba9b6649ff0325ef13bcef4315f22190b438bd |

## 3. 线上实测结论（引用 PM run594 原始证据）

- 目标：:80/:8443 × 3页 + footer CSS = 8 目标，HTTP 200 全绿，MEASURE_GATES_FAILED=0。
- 页脚关键串：最后更新=2026-12-20 23:33（上海）/ 下次预计=2026-12-21 09:00（上海）/ 负责人=GitHub 管家；overdue 提示存在；零 seed 回退（12:13/未排期/值守BOT=0）。
- CSP 全绿；无新增违规模式（script/style=/http/https/@import 计数与基线一致）。
- 三向一致：served body sha == 部署 artifact sha == gz 磁盘 sha（逐字节）。
- 边界：未改代码/线上/nginx/crontab/旧侧；未写真值；未操作 GitHub。

## 4. 漂移事实（必须显式声明）

- 当前仓库 main HEAD = `ec2fd7497ffa42fc5226130bb91b67e960630b93`（tag v0.7.6），SiteFooter.astro 为 191B 旧占位版。
- 本次 P2 修复为线上 footer-only surgical swap（4 文件），**源码未入 main**；main 不含 footer-config.json/footer-loader.mjs/footer-callback.mjs/stamp-footers.mjs。
- 因此“产物sha ↔ tag ↔ 线上版本”当前不可三对应：产物sha 与线上一致，但与最新 tag/main 不对应。这是事实，不伪装为 PASS。

## 5. 发布前隐私内审结论

- PASS：框架源码/静态产物/机制文档/证据摘要可归档；无密钥/token/私钥/AKIA/Bearer/内网IP命中。
- 处理要求：本地绝对路径（<local-path-redacted>）不得进入公开仓库正文；已在扫描中定位并需剥离。
- BLOCK：report.json / metrics.json / 业务原始数据不得入库（用户裁定）。

## 6. 站长裁定与执行（M-A 留痕）

- L2 批准：将 footer 机制源码 + 脱敏归档文档提 PR 入 `fergus9083/intranet-nav`（path B：源码合回 main 后发版）。
- L3 批准：合并后创建 tag `v0.7.7` + GitHub Release（前置：tag commit 必须包含本次修复源码；Release 正文只写框架/机制/验证事实）。
- issue 外发：本轮裁定不外发（目标仓未定/内网路径暴露风险/数据不公开红线）；3 条素材归档为内部记录，不算闭环必需项。
- 隐私前置：逐文件敏感扫描 0 密钥命中；剥离本地绝对路径与内网主机名/IP；report.json/metrics.json/业务原始数据不入库；只发框架不发具体数据。

## 7. 合规声明

- 本 PR 仅归档框架源码/脱敏文档；不含 report.json/metrics.json/业务原始数据/密钥/token/内网真值。
- 未执行外部互动（issue 外发本轮裁定不外发）。
- 线上/旧侧/nginx/crontab 未改动（本卡只做 GitHub 侧归档）。
- tag/Release 在合并后按 L3 批准执行，并单独验证 tag commit 包含本次修复源码。


## 8. 本 PR 归档源码文件 SHA256（权威源：run592 部署 prep/src-gz）

| 文件 | sha256 |
|---|---|
| `src/components/SiteFooter.astro` | `293bacd3f6d7c69b586e615145b4e69e82c9c16283eecceeaf75080179ed0b49` |
| `src/layouts/BaseLayout.astro` | `fdc8f64cdec5294c178e062f9ed3bba50001a66c3abea4d500237afe7eab45f9` |
| `src/data/footer-loader.mjs` | `648b90d8f2c079d553a4dbaad54a39b0338f625413a294e67046aebdbe7b6f14` |
| `src/data/footer-format.mjs` | `5ad58b11abb2ef598189f0793f98e63549e9a44e5936894ec414bb08ad738364` |
| `src/data/footer-config.json` | `1faed1d23f16d7ec9c3fb52c7eb84bda27e2ec2cfc058c0b2ec8bcf2294b369a` |
| `src/styles/footer.css` | `f31a6fbc0d11b6ddf17f8f5b81858e41dee65b877acc8534828480eb1a14778d` |
| `scripts/footer-callback.mjs` | `22a6f0c04e8f53b56fcee0535694d2fdf473d9c7b4fb7812fa100fe7ae810c2f` |
| `scripts/stamp-footers.mjs` | `ce875b2ca676500be696cc6cde53d6485a947ea7cd96859f4e2d6b709cf4b771` |

> footer-config.json 为 run592 回填后的线上值快照（公开展示字段：时间/负责人/状态）；不含业务数据/密钥。report.json/metrics.json 未入库。

## 9. 发布后对齐补记（2026-12-21，地基官）

- 上文 §1/§4 为合并前事实快照。PR #11 已于 2026-12-21T14:19:03Z 经 admin squash merge 合并为 `dba9c269eb0e5d15f9b2705b377aa59c44b37926`（父 `ec2fd7497ffa42fc5226130bb91b67e960630b93`）；合并后 `main` 与 tag/Release `v0.7.7` 已对齐到该 commit。
- CI：PR head `b2e2409c158a49fb6c4c0d3e60c3b8a022a552e8` run 50790318315 `test` SUCCESS；合并后 `main` push run 50820584358 `test` SUCCESS。
- 本次 admin squash merge 绕过 required review=1 已经站长裁定登记为单次特批例外；详见 [`../DECISIONS.md`](../DECISIONS.md)，发布记录见 [`../RELEASE-v0.7.7.md`](../RELEASE-v0.7.7.md)。
