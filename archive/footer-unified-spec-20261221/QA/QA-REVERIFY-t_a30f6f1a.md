# QA 复验报告 · t_a30f6f1a

**三态：DONE**（复验执行维度 5/5 必测项 + P3 全部独立实跑并留证；本卡 DONE ≠ 站点放行）。

**放行结论：GO — 站点侧五项 + P3 全 PASS（verdict_subject=GO / release_gate=OPEN）。** 允许交 ops t_ab38b840 部署；并行复部署链 t_c9c0474d 的封锁随本报告 PASS 解除。最终生产发布批准仍归 PM/站长。QA 未部署、未改仓库、未操作 GitHub、未输出隐私真值。

- 复验对象：frontend 卡 t_a4561023 在站长裁决「选 B」后从裁决后唯一 <HOST> 权威源全新重建的单一产物。
- 交付物基准目录：`<HOME>`
- 复验方式：**不采信 frontend 自报**；自建 nonce 隔离目录 `~/qa-verify-t_a30f6f1a/repo`，单向 rsync 从**当前** <HOST> 权威源同步，`npm ci` 全新安装后独立重建、独立门禁、独立复算。
- 报告时点：2026-12-21T05:20:49+0800

---

## 0. 权威源锚定（先于一切）

`ssh <HOST> 'cd ~/intranet-nav-sandbox-repo && md5sum …'` 实测（复验时点）：

| 文件 | <HOST> 实测 md5 | 任务书预期 | 判定 |
|---|---|---|---|
| `src/data/footer-config.json` | `ff1502b920e836701a51536a4ba355e5` | 同 | PASS |
| `src/pages/github-stats.astro` | `672f80d9548e1a679f601c19a65ea645` | 同 | PASS |
| `src/pages/bot-context/[bot].astro` | `2ab57c82f421525a77e85ef154721862` | 同 | PASS |
| `src/scripts/bot-context/main.mjs` | `d38cc9dcb7fcecc9b004260a757f39b5` | 同 | PASS |

注：任务书写作 `bot-context/main.mjs`，<HOST> 实际路径为 `src/scripts/bot-context/main.mjs`；四文件 md5 全部对齐，无漂移。本地隔离副本逐文件 md5 与 <HOST> 一致（rsync rc=0，118 文件同步）。

---

## 1. 五项 + P3 判定总表

| 项 | 判定 | 一句结论 |
|---|---|---|
| C1 构建门禁 | **PASS** | 同版工具链下 build rc=0、check:dist rc=0 |
| C2 页脚口径 | **PASS** | 21/21 三项叫法/顺序、上海 +08:00、owner 非空且匹配本卡重派生 map、旧字段 0、无数值矛盾、github-stats = B 口径 |
| C3 确定性与清单 | **PASS** | 交付 dist = 当前 <HOST> 源独立重建（diff 0 行）、聚合 sha 复算同值、清单 30/30 OK、map 与 canonical 重派生语义一致 |
| C4 隐私扫描 | **PASS** | 8/8 检测器 ALIVE、显式 CIDR + 双方法、dist 0 真实命中、假值对照可检出、未打印真值 |
| P3 bot-context | **PASS** | 17/17 分身页 `data-footer-page=/bot-context/`、错误 0 |
| C5 放行门 | **PASS（GO）** | 前五项 + P3 全 PASS，转 GO 放行 ops |
| 站长附款（B 时间戳核验） | **PASS（无需修正）** | B 的 `23:33:54` 即 BOT 同源真实成功同步时刻，双方法确认 |

---

## 2. C1 · 构建门禁（PASS）

查询口径与实测：

```
cd ~/qa-verify-t_a30f6f1a/repo        # 当前 <HOST> 源单向 rsync 副本
npm ci                                # rc=0
node -e "..."                         # astro 7.5.2 / vite 8.4.4 / rolldown 1.5.0
npm run build                         # rc=0, 21 page(s) built
npm run check:dist                    # rc=0
```

- 工具链 `astro 7.5.2 / vite 8.4.4 / rolldown 1.5.0`，与 frontend 自报及 package-lock 同版（满足任务书「同版工具链」口径）。
- `check:dist` 原文：`check-dist: 干净（29 个文件，其中 21 个 HTML、5 个 CSS、3 个 JS；无内联、无外链、JS 无网络；核心 gzip 94.4KB ≤ 200KB；六 href 符合 README 规范）`。
- 结构旁证：交付 dist 中 `http(s)://` 命中 0、裸 `<script>` 命中 0。

---

## 3. C2 · 页脚口径（PASS）

对交付 dist 全部 21 个 HTML 逐页解析 `<footer class="site-footer" … data-footer-page="…">`：

- **三项叫法/顺序**：21/21 均为 `最后更新：` → `下次预计更新：` → `负责人：`，每页各 1 次（order_ok=True，无缺失/重复/乱序）。
- **上海 +08:00**：21/21 显示值带 `（上海）`，`<time datetime>` 带 `+08:00`；`Asia/Shanghai` 格式化由 `src/data/footer-format.mjs` 单一实现驱动。
- **owner 非空且匹配本卡重派生 map**：以仓库 canonical `node scripts/footer-callback.mjs map` 从**当前 <HOST> B 配置**重新派生 map（11 条），逐页 owner 对照 —— 21/21 匹配，mismatches=[]；无 `未知`/空值。
- **github-stats = B 口径**：`data-footer-page="/github-stats/"`；最后更新 `2026-12-20 23:33（上海）` / 下次预计更新 `2026-12-21 09:00（上海）` / 负责人 `GitHub 管家`；`<time datetime>` 分别为 `2026-12-20T23:33:00+08:00`、`2026-12-21T09:00:00+08:00`。map 中该项 owner=`GitHub 管家`、next_run=`2026-12-21T09:00:00+08:00`，与页脚一致。
- **旧字段 0**：`gp-foot`=0、`静态直出`=0、`birthday-v3`=0；统一 `site-footer` 21/21。
- **无数值矛盾**：github-stats 构建页全页 `最后更新` 仅 1 处（即页脚），无 `数据截至` 残留、无 `ct-last-update` 二次时间、无失败 banner（同源数据 state=fresh，失败态不渲染）；三项口径唯一。
- 观察项（非 FAIL、不属本卡六项、范围外）：`留痕` 在源码 `github-stats.astro` 命中 3（P2 分支保留），但构建页命中 1 —— 因当前 <HOST> 缺 canonical JSON、回退 SAMPLE（`comparable:true`）致无环比分支不触发；此为已知 P3-3 缺口（跟进卡 t_33cab488），任务书明示「勿重复提」，且不影响三项口径与确定性，故判 PASS。

---

## 4. C3 · 确定性与提交清单（PASS）

```
MY=~/qa-verify-t_a30f6f1a/repo/dist
AD=…/t_a4561023/dist
diff -rq "$MY" "$AD"              # rc=0, 0 行差异
(cd dist && find . -type f | sort | xargs shasum -a 256 | shasum -a 256)
```

- **交付产物 = 当前 <HOST> 权威源重构建**：我的独立重建 dist 与交付 dist `diff -rq` = 0 行差异（逐字节一致），因此 C3 的「两次独立构建一致」由我方第三次独立构建再次确认。
- **聚合 sha 复算**（按 MANIFEST §4 公式，逐字口径：`./` 相对路径、双空格、逐行 `\n` 且末尾保留 `\n`、整体 sha256）：我的独立构建与交付 dist **同为** `a6c28dc61b5dbdaf2afe8c878a17dfa046aea12bbd2968855c515b52842e998f`，与任务书预期值一致。
- **清单 30/30**：`shasum -a 256 -c SHA256SUMS` → 30/30 OK（dist 29 + map 1）；`SHA256SUMS` 与 `artifact-hashes.csv` 逐字节相同（cmp rc=0）。
- **map 非旧 A 副本**：交付 `hermes-task-map.json` 与本卡从当前 <HOST> B 配置重新派生的 map 语义完全相等（Python json load `a==b` → True），11 条，github-stats owner=`GitHub 管家`、next_run=`09:00`，非沿用弃用的 A 占位值。

---

## 5. C4 · 隐私扫描（PASS）

脚本：`~/qa-verify-t_a30f6f1a/qa_privacy_scan.py`（显式命名 CIDR 集合 + 双方法，不打印任何命中值）。

- **检测器自检 ALIVE**：8/8（private_key_header / github_token / aws_akia / bearer / magicdns / cn_mobile / email / dotted_quad）。
- **非空对照（证明确有检出能力）**：对含伪造假值的隔离目录，检出 private_key_header=1、github_token=1、cn_mobile=1、email=1、dotted_quad=1，`RFC1918_192.168/16` 段命中 1、PRIVACY_REAL_HITS=1。
- **交付 dist 实测**：SCAN_FILE_COUNT=29；8 类检测器 occurrences 全 0；`SEG_HITS_METHOD_A={}`、`SEG_HITS_METHOD_B={}`（双方法均零）；`EXPLICIT_PUBLIC_BUT_ISPRIVATE_TRUE=0`（显式网段判定与 is_private 属性无冲突）。
- **判定**：`PRIVACY_REAL_HITS=0`。判定用显式网段集合（RFC1918/CGNAT/ULA/loopback/link-local/this-network/documentation），未以 `is_private` 单判；规格语义类结论经双方法复核，未做认同式复核。
- **未打印真值**：报告全程只输出计数/类型/行号/文件名/段名，未复现任何命中值；扫描脚本将原始串仅留在进程内存。

---

## 6. P3 · bot-context 分身页（PASS）

- 交付 dist 中 `bot-context/` 下 17 个分身页（agents/build/ci/default/designer/docs/frontend/github/hrbp/index/ops/product-architect/qa/reviewer/shengwen/u7f51…/u90ae…）全部 `data-footer-page="/bot-context/"`。
- pageId 分布：`/bot-context/`=17、`/`=2、`/concert-tracker/`=1、`/github-stats/`=1，合计 21 —— 错误 0。
- 显式 pageId 修复保留：17/17，未回退到 `/`。

---

## 7. 站长附款 · B 时间戳真实性核验（PASS，无需修正）

站长裁定附款：若发现 B 的 `last_success_at=2026-12-20T23:33:54+08:00` 非真实成功同步时刻，按规则「最后更新时间只认成功、失败不回写」以数据源真实 updated_at 修正并通知单一写主重建。

双方法复核（非认同式）：

- **方法一（机制 + 配置状态）**：`scripts/footer-callback.mjs` 中 `writeFooterSuccess` 是 `last_success_at` 唯一写入口（校验 `+08:00` ISO 格式），`reportFooterFailure` 明确不改该字段；当前 `/github-stats/` 配置 `status=success`、`reason` 空、无失败标志；`footer-config.json` mtime 为 `2026-12-20 23:56:16+0800`，晚于成功时刻 `23:33:54`（先成功后落盘，时间关系自洽）。
- **方法二（同源数据真值，换方法）**：找到 BOT 同源 canonical `github-popularity.json`（sha256 前缀 `61511035…`，两份本地副本逐字节一致），其 `meta.staleness.last_success_at == 裁决 23:33:54` 为 True、`next_expected_at == 裁决 09:00` 为 True、`state=fresh`。即 B 时间戳正是数据源记录的真实成功同步时刻，非虚构。
- 对照排除：SAMPLE 副本的 `21:00` 为非权威演示值（`snapshot_id=SAMPLE-DEMO…`、`partial=true`、state=fresh 不触发失败 banner），不能作为「真实 updated_at」用于修正。
- **结论**：附款触发条件（「发现非真实成功时刻」）不成立；B 口径时间戳成立，无需修正、无需通知重建。

---

## 8. 被验文件哈希清单（证据）

权威源 md5 见 §0；交付产物 sha256（QA 亲算）：

| 文件 | sha256 |
|---|---|
| `dist/` 聚合（29 文件） | `a6c28dc61b5dbdaf2afe8c878a17dfa046aea12bbd2968855c515b52842e998f` |
| `dist/index.html` | `22be26a6166de092080806a7d96de85e6659010ef6065bb15931d456126c33df` |
| `dist/github-stats/index.html` | `0fcebcf204a2622901d36563a92fdbe13baae01d8c3a4dfa3791acb6e135ec1b` |
| `hermes-task-map.json` | `037f6719daef072a09e8e7ba7d615d93a2f46fe7d4f9b4e397240ac0ccc550f0` |
| `SHA256SUMS` | `c3075eeb29621ab89d25b5f6f9f328862f0d1a7139b442f1aa6de012ea286c68` |
| `artifact-hashes.csv` | `c3075eeb29621ab89d25b5f6f9f328862f0d1a7139b442f1aa6de012ea286c68` |
| `MANIFEST.md` | `54d1ab072a822014349875d081f75656ef5c9847385b8ee1b98f76e6d378d43d` |
| `REWORK-REPORT.md` | `e2e81ed3aa0c63ca7c65d0b7b0f7bf661e43693771e4053093328f80908c681f` |
| `build.log` | `2f29a15ede0730ab5c8c2a33ad044aab5301f7656def47a2b48cfdb39b5b86e1` |
| `check-dist.log` | `be3acc2bf64fd95407aca018c21197f3e158bc2b95a0e9e2699723cfdb6a3caf` |
| `verify.log` | `34fba83a6cc6ef10f49ffb20722f7e32fa3a21834c2d9ae6e7017fab588fd96f` |

本报告自身 size/sha256 见同目录 `.md.sha256` 侧车文件（报告不可自含自身哈希）。

---

## 9. 交接

- **ops t_ab38b840**：五项 + P3 全 PASS，GO，可部署；取本卡附件 `dist/`（基准路径 = 附件目录 `dist`），不取任何 worktree 快照；禁止 `rsync --delete`、禁止触碰 `<DEPLOY_ROOT>`。部署后按任务书做 80/8443 双端口冒烟与线上 sha256 比对。
- **边界（未触碰）**：`/birthday/`、`/go-quota/` 归 t_fdbf8a47；deploy-stage 内网 IP 数据、GitHub 仓库侧扫描/发布审核归 github BOT。
- **issue 素材**：本卡未发现新缺陷；`留痕` 构建页计数差异属已知范围外缺口（t_33cab488），无需新增 issue。
- **QA 立场复述**：未部署、未改仓库、未操作 GitHub、未输出隐私真值；站点判定 PASS/GO 与卡状态 DONE 分列。
