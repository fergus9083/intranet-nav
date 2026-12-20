# QA 复验交接 · t_a4561023（冲突裁决后唯一产物重建）

三态：**DONE**（实现 + 单次写主重建 + 门禁 + 自验全部实跑；未部署、未放行、未发布、未操作 GitHub）。

## 站长裁决（唯一口径，已解 needs_input）
- 选 **B**：`footer-config.json` 为 `/github-stats/` 页脚唯一数据源；owner=`GitHub 管家` / `last_success_at=2026-12-20T23:33:54+08:00` / `next_expected_at=2026-12-21T09:00:00+08:00`。
- A（导航站值守BOT/12:13/未排期）系照抄任务书格式示例的占位值，弃用。
- 唯一写主 = 本卡；<HOST> 权威源为唯一集成点；禁并行卡写 <HOST>；禁各 worktree 产物各自上线；禁 `rsync --delete`。

## 关键交付事实（供 QA 独立复核）
| 项 | 值 |
|---|---|
| 基准产物 | `attachments/t_a4561023/dist`（29 文件 = 21 HTML / 5 CSS / 3 JS） |
| 完整性清单 | `artifact-hashes.csv` = `SHA256SUMS`（30 条：dist 29 + map 1），`shasum -a 256 -c` → 30/30 OK |
| dist 聚合 sha256 | `a6c28dc61b5dbdaf2afe8c878a17dfa046aea12bbd2968855c515b52842e998f` |
| 聚合公式 | `(cd dist && find . -type f | sort | xargs shasum -a 256 | shasum -a 256)` — 逐字定义见 `MANIFEST.md` §4（N1 缺口已闭合） |
| github-stats footer | `data-footer-page="/github-stats/"`；最后更新 2026-12-20 23:33（上海）/ 下次预计更新 2026-12-21 09:00（上海）/ 负责人 GitHub 管家 |
| hermes-task-map | 11 条，由 canonical `node scripts/footer-callback.mjs map` 从 B 配置派生；github-stats owner=`GitHub 管家`、next_run=`2026-12-21T09:00:00+08:00`（与页脚一致） |
| 门禁 | `npm run build` rc=0（21 页）；`npm run check:dist` rc=0（干净 29 文件，无内联无外链，gzip 94.4KB ≤ 200KB，六 href 合规） |
| 确定性 | 两次独立全新单向 rsync 构建 `diff -rq` = 0 行，聚合 sha 同值（构建目录与新 rsync 目录见 MANIFEST §3） |

## 源状态（本卡未写 <HOST>；裁决落地时 <HOST> 已为 B）
- `footer-config.json` md5 `ff1502b920e836701a51536a4ba355e5`（/github-stats/ = B）；`github-stats.astro` md5 `672f80d9548e1a679f601c19a65ea645`；`[bot].astro` `2ab57c82…`（P3）；`bot-context/main.mjs` `d38cc9dc…`（P2）。
- 非冲突修复全部保留：`gp-foot`=0、统一 SiteFooter 21/21、bot-context 显式 pageId 17/17、P2 `留痕`=3。
- 未触碰 `/birthday/`、`/go-quota/`（t_fdbf8a47）、内网 IP 数据（github BOT）、`<DEPLOY_ROOT>`、`<DEPLOY_ROOT>`。

## 请 QA 复验（五项 + P3）
1. C1 build/check:dist rc=0（用本卡 MANIFEST 记录的工具链版本独立跑）。
2. C2 逐页三项叫法/顺序、上海 +08:00、owner 非空且匹配 **本卡重新派生的** hermes-task-map、旧字段 0、无数值矛盾；github-stats = B 口径。
3. C3 提交清单 30/30 = 从**当前** <HOST> 权威源重构建（应与本卡 0 差异）；用 MANIFEST §4 公式复算聚合值 `a6c28dc6…`。
4. C4 隐私扫描 dist 0 真实命中（自检 ALIVE，不打印真值）。
5. C5 五项全 PASS 后再放行 ops t_ab38b840。
- P3：17 个 bot-context 分身页 `data-footer-page=/bot-context/`，错误 0。
- 站长附款：若发现 B 时间戳非真实成功同步时刻，按「只认成功、失败不回写」以数据源真实 updated_at 修正并通知本卡重建。

## 门禁编排
- 本卡完成后自动解锁 opst_ab38b840 之外，另建 QA 复验子卡（assignee=qa，parents=[t_a4561023]）并 link 为 t_ab38b840 父节点，强制「QA PASS 才部署」。
- t_c9c0474d（t_7dd1a772 的并行 ops 复部署链）同样不得在 QA PASS 前部署任一产物。
