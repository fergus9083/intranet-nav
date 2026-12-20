# 交付清单与判定说明 · t_a4561023（<HOST> 权威源并发写冲突裁决后重建）

## 0. 裁决结论（唯一口径）
- 裁决人 / 时间：站长，2026-12-21 05:1x +0800（本卡评论，覆盖 05:0x "待用户确认" 那条）。
- 裁定：**选 B — 统一配置真值**。以 `src/data/footer-config.json` 为 `/github-stats/` 页脚唯一数据源；owner=`GitHub 管家`、`last_success_at=2026-12-20T23:33:54+08:00`、`next_expected_at=2026-12-21T09:00:00+08:00`；选项 A（导航站值守BOT/12:13/未排期）系照抄任务书格式示例的占位值，弃用。
- 唯一写主：**本卡 t_a4561023**。禁止 t_7dd1a772 等并行卡再写 <HOST>；单一集成点 = <HOST> 权威源 `ssh <HOST> ~/intranet-nav-sandbox-repo`（非 git 仓库，无 main 可合并）。
- 合并顺序：裁决落地前任何卡不得单方写入 → 本卡为唯一写主从裁决后唯一 <HOST> 源全新重建 → QA 复验五项 + P3 全 PASS → 才放行 ops t_ab38b840。禁止各 worktree 产物各自上线，禁止 `rsync --delete`，禁止触碰 `<DEPLOY_ROOT>`。

## 1. 权威源核验（本卡未改 <HOST> 源码）
裁决后当前 <HOST> 已处于 B 口径（`t_7dd1a772` 于 23:56:16 +0800 写入），因此**无需再写 <HOST>**；本卡从该唯一源直接重建。

| 文件 | <HOST> md5 | 本地 rsync 副本 md5 | 说明 |
|---|---|---|---|
| `src/data/footer-config.json` | `ff1502b920e836701a51536a4ba355e5` | 同 | B 口径，页脚唯一数据源 |
| `src/pages/github-stats.astro` | `672f80d9548e1a679f601c19a65ea645` | 同 | 已消费统一 SiteFooter |
| `src/pages/bot-context/[bot].astro` | `2ab57c82f421525a77e85ef154721862` | 同 | P3 修复保留，未被并发改动 |
| `src/scripts/bot-context/main.mjs` | `d38cc9dcb7fcecc9b004260a757f39b5` | 同 | P2 修复保留 |

- 查询语句：`ssh <HOST> 'cd ~/intranet-nav-sandbox-repo && md5sum src/pages/github-stats.astro src/data/footer-config.json && cat src/data/footer-config.json'`；执行时间 2026-12-21T05:11:39+0800；结果 2 行 md5 + 11 页配置。
- 非冲突修复保留实测：`SiteFooter data-footer-page=/github-stats/` 命中 1、`gp-foot` 命中 0、`bot-context` 显式 pageId=1、`留痕`=3（t_7dd1a772 P2 门控）。字段叫法统一，未改 `/birthday/`、`/go-quota/`。

## 2. 构建与门禁（真实执行）
- 构建目录：`<HOME>`（从 <HOST> **单向 rsync** `<HOST> → 本地`，排除 node_modules/dist/.git/pre-*；严禁反向）。
- 工具链：`npm ci` 全新安装，`astro 7.5.2 / vite 8.4.4 / rolldown 1.5.0`，与 package-lock 及 QA 对照工具链逐版本一致。
- `npm run build` → **rc=0**，21 page(s) built。
- `npm run check:dist` → **rc=0**，报告原文：`check-dist: 干净（29 个文件，其中 21 个 HTML、5 个 CSS、3 个 JS；无内联、无外链、JS 无网络；核心 gzip 94.4KB ≤ 200KB；六 href 符合 README 规范）`。
- 页脚渲染核验：`dist/github-stats/index.html` 的 `<footer class="site-footer" data-footer-page="/github-stats/">` 三项 = 最后更新 `2026-12-20 23:33（上海）` / 下次预计更新 `2026-12-21 09:00（上海）` / 负责人 `GitHub 管家`，均带 `+08:00` datetime；21/21 页字段齐整、`gp-foot` 0 命中。
- 任务映射：`hermes-task-map.json` **由仓库 canonical generator 重新派生**（`node scripts/footer-callback.mjs map`，六字段全部 `getHermesTaskMap()` 从 B 配置读入），github-stats 项 owner=`GitHub 管家`、next_run=`2026-12-21T09:00:00+08:00`，与页脚一致；非手改、非沿用旧 A 口径副本。

## 3. 确定性证明（提交产物 = 权威源重构建）
- 独立构建 #1：`<HOME>`。
- 独立构建 #2：**另起全新单向 rsync** `<HOME>`。
- 两次全文件 `diff -rq` → **0 行差异**；两次聚合 sha256 同值 `a6c28dc61b5dbdaf2afe8c878a17dfa046aea12bbd2968855c515b52842e998f`。
- 结论：提交产物与权威源重构建逐字节一致，单写主约束恢复；原 QA P2（过期快照）根因消除。旧交付 dist（t_505acc9c，A 口径，聚合 `fd29ba84…`）已被本卡 B 口径单一产物取代，不得再作为部署基准。

## 4. dist 聚合 sha256 计算公式（N1 透明性缺口已闭合）
唯一口径（本 MANIFEST 权威记录）：

```
(cd dist && find . -type f | sort | xargs shasum -a 256 | shasum -a 256)
```

逐字定义（缺一不可，供 QA 独立复核）：
1. 工作目录切到 `dist/`，`find . -type f` 产出以 `./` 开头的相对路径；
2. `sort` 按字典序（LC_ALL 默认 C/byte 序）排序；
3. `xargs shasum -a 256` 逐文件输出 `<64位hex><两个空格><./path>`；
4. 这些行按 `\n` 拼接，**末尾保留 `\n`**（shasum 自带行尾换行）；
5. 对整段字节流再取一次 sha256，得到裸聚合值。

- 本卡实测结果：`a6c28dc61b5dbdaf2afe8c878a17dfa046aea12bbd2968855c515b52842e998f`（构建 #1、构建 #2、落盘产物三处同值）。
- 复核口径提示：QA 此前用 17 种标准聚合均无法复现 `fd29ba84…`，是因该值未写明公式；本卡公式与值成对给出，按上式即可精确复现。逐文件 sha256 另见 `SHA256SUMS` / `artifact-hashes.csv`（30 条，`shasum -a 256 -c SHA256SUMS` → 30/30 OK）。

## 5. 交付物（唯一产物，绝对路径）
- `dist/` — 29 文件（21 HTML / 5 CSS / 3 JS），`/github-stats/` 页脚为 B 口径。
- `hermes-task-map.json` — 11 条，由 B 配置派生，github-stats owner=`GitHub 管家`。
- `SHA256SUMS` = `artifact-hashes.csv` — 30 条逐文件 sha256（dist 29 + map 1）。
- `MANIFEST.md` — 本文件；`REWORK-REPORT.md` — QA 交接说明；`build.log` / `check-dist.log` / `verify.log` — 门禁与完整性原始输出。
- 基准产物路径 = 本目录 `dist`；ops 只取本卡产物，不取任何 worktree 快照。

## 6. 未触碰 / 边界
- `/birthday/`、`/go-quota/`：红线旧栈边界，归 t_fdbf8a47。
- `deploy-stage/vendor/bot-context/*` 预存在内网 IP 数据、GitHub 仓库侧隐私扫描/发布审核：归 github BOT。
- 未部署、未发布、未操作 GitHub；未写密钥/真值到代码、日志或产物。

## 7. QA 复验提示（站长裁决附款）
站长裁定附款：若 QA 复验发现 `last_success_at=2026-12-20T23:33:54+08:00` 非真实成功同步时刻，按任务书规则「最后更新时间只认成功、失败不刷新」以数据源真实 `updated_at` 修正，再由本卡单一写主重建并重落哈希。本卡按裁决直接取配置值，t_d6702890 规则下的真实时间戳核验由 QA 独立判定。
