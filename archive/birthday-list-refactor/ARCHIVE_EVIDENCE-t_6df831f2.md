# Archive evidence — 生日提醒列表页令牌化重构 (t_6df831f2)

- run_id: `github-t6df831f2-20261220T164308Z-234fca`
- nonce: `gh-t6df831f2-6815b86253234fca`
- 归档执行者: github BOT (fergus9083), AI-assisted 已人工审核
- 范围: 生日提醒列表页重构（Flask 独立子应用 `/birthday/`）生产成果归档，非 Astro dist 站点链

## 1. 上游门禁与证据链（只记结论/哈希，不含真值）
- QA 复测门 `t_6eb5b882`: **GO / release_gate=OPEN**，run_id `qa-t6eb5b882-r20261220T161938Z-de21be64`，nonce `de21be64`。
- 原 NO-GO `t_8e11c29d` 三项 FAIL 已闭合：DEF-01/B7、DEF-02/A1、DEF-02/A6；B7 五档 left 极差 0px，A1/A6 三页 10/10 token 一致。
- 部署 `t_08031852`: nonce `ops-t08031852-d323642a`，线上权威 sha256 `900be86448b65f9ded58e62dcf5ceaa29822661b8715a023f9eeef914f176b92`，双端口 80/8443 × 4 路径 8/8 HTTP 200 + CSP，console error 0。
- 隐私审计: QA `t_6eb5b882` 14/14 自检、0 命中、显式 CIDR 双方法网段空；归档前 prescan 见 §4。

## 2. 三对应清单（产物 sha ↔ tag ↔ 线上版本）
| 项 | 值 |
|---|---|
| 权威产物 | birthday `/birthday/static/style.css` |
| 产物 sha256 | `900be86448b65f9ded58e62dcf5ceaa29822661b8715a023f9eeef914f176b92` |
| 产物 md5 / size | `2b8efeee8443077bf6ca466296d189d9` / 47292 B |
| tag | `v0.7.2`（轻量 tag，指向本归档 commit） |
| Release | `v0.7.2` |
| 线上版本 | gz `<APP_ROOT>/birthday/app/static/style.css`（部署后 sha256 同 `900be86448b65f9ded58e62dcf5ceaa29822661b8715a023f9eeef914f176b92`） |
| 不变基线 | app.js md5 `c440e994600a5ac9cdea8aeeea771954`（本归档 code/app.js sha256 见 MANIFEST） |

说明：`v0.7.0`/`v0.7.1` 属站点侧归档与收口链；生日子应用本次单独发 `v0.7.2`。tags 采用轻量 tag（与既有 v0.7.1 一致，object.type=commit）。

## 3. PR / Issue 分诊（本卡只分诊，不合并、不发外部互动）
- 仓库现有开放 PR #5（docs(evidence): 归档发布前隐私审计证据 t_33c0cd3d）、PR #6（privacy: redact host absolute paths F1/F2）——两条均为第一方内部 PR，作者 fergus9083，**保持开放，不自动合并**（合并属 L3，需人工确认）。本次归档为新增 commit，不改动 #5/#6 分支。
- 独立 Issue：目标仓库 issue 数 0；不新建 issue（见 §5 QA 素材裁定）。
- 外部互动/增长：按卡面 item 4「需用户拍板」，本次 **0 外部动作**（无评论/Issue/PR/Star/Follow/Reaction 到任何外部仓库）。

## 4. 隐私内审（prescan + 交付前复核）
- 数据不公开：未归档任何 `report.json` / `metrics.json` / `measurements.json` / `bbox/*.json` 或任何具体记录数据；线上数据为 0 条，合成数据仅存证据截图且未纳入公开归档。
- only 框架：归档仅含 style.css / app.js / 模板 / 脱敏文档 / 验收报告（已脱敏）。
- 脱敏：6 份文档对内网 IP、本机绝对路径、kanban 路径做占位替换；交付前以独立第二方法复核，真值命中 0、占位命中 >0、行数不变（逐文件通过）。
- 权威 CSS / 模板 / app.js prescan：内网 IP / 绝对路径 / 外链命中 0（as-is 归档）。

## 5. QA issue 素材分诊（来自 t_05746b4f；B7/A1A6 应已在 rework 修复）
- DEF-01 / B7（≤720px 列漂移，原阻断）：**CLOSED** — rework `t_63e93f95` 固定 `--badge-slot:72px`，QA 复测 `t_6eb5b882` 五档 left 极差 0px。不新建 issue。
- DEF-02 / A1+A6（token 不同轨，原 HIGH）：**CLOSED** — rework `t_9ea20b92` 10 同名 token 对齐外层，QA 复测 10/10 一致。不新建 issue。
- DEF-03 / B11（390px FAB 遮挡，MED 观察）：**遗留/观察** — 非阻断，未单列为 issue；作为打磨项登记，待 PM 决定是否随后续版本处理。
- 不另发外部 issue（L2，需审批）；本次 0 配额消耗。

## 6. 交接材料中的问题（文档/指针错配，非线上缺陷，登记不提 issue）
- ops `t_08031852` 评论：卡内回滚命令路径 `style.css.bak.t_93341338...`（36232 B / md5 `c4fff67a…`）与标注基线 md5 `15939f63…`（实属 `style.css.bak.t_63e93f95...`，46514 B）非同一文件。本次部署未采用陈旧指针，改用同 nonce 自建备份恢复 QA 放行版；线上权威仍 `900be86448b65f9ded58e62dcf5ceaa29822661b8715a023f9eeef914f176b92`。归档文档已回避该歧义指针，仅记线上权威 sha。
- frontend `t_9c85b2b8` 评论：演唱会链卡片误标「总卡 t_b40e21a9」，而 t_b40e21a9 实为生日链；属编排/元数据缺陷，非本站功能 bug，不在 GitHub 发声，转 reviewer/PM 核对。

## 7. 回滚
本归档为 additive（archive/birthday-list-refactor 新目录 + 1 份 evidence 文档），不改既有内容；`git revert` 本 commit 即可。tag v0.7.2 / Release v0.7.2 独立，删除需人工确认。

_真值/PII 零输出；本 PR/归档不含内网地址真值（仅占位符）。_
