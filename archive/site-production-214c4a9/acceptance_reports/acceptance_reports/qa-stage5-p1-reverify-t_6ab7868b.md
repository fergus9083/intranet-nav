# 阶段5 两处 P1 修复复验报告（t_6ab7868b）

**被验对象首行**：`/Users/fergus/Documents/opencode/广州服务器内网化改造/.worktrees/t_b59b63ad/dist/ai-insights/report/index.html` md5=`de568667d5e43675d1fa43007613178a` mtime=`2026-12-20 10:28:01`；同产物 `dist/index.html` md5=`6863077961f83a251141e3fe6503e0b2` mtime=`2026-12-20 10:28:01`（源码 HEAD `03ac60889ee1bdd58e1f2bdbd0e0248b8130437b`，worktree `wt/t_b59b63ad`，工作区干净）。

## 结论（三态）

**DONE**。5 项验收清单全过，两条 P1 明确闭环：
- P1-①「main 基线」闭环：merge-base(HEAD,main)=`214c4a97de4d9c69818b217e139246d6186bbf05`，tools.ts 与 check-dist.mjs 与 main 逐字节一致，software-tracker=0、五工具 id/href 齐全。
- P1-②「/ai-insights/ 路由不冲突」闭环：行业洞察页只挂 `/ai-insights/report/`，源码无 `/ai-insights/` 路由文件；现网《本期结论》页 `/var/www/base/ai-insights/index.html` md5=`d0be48e81d63b5a433c2ba636f5c4408` 保持原样（只读核对，未改动）；部署产物不覆盖它（dist 内无 `ai-insights/index.html`，ops 卡明确「不碰」）。

未完成项：无。
放行意见：**放行部署**（QA 硬门禁通过；生产发布最终批准仍归 PM）。

## 落盘文件

| 文件 | 绝对路径 | md5 | size |
|---|---|---|---|
| 本报告 | `/Users/fergus/workspace/concert-tracker/qa-stage5-p1-reverify-t_6ab7868b.md` | 自引用哈希不入表（写入即变）；终值见 kanban 回报 | 7364 B |
| 被验报告页产物 | `/Users/fergus/Documents/opencode/广州服务器内网化改造/.worktrees/t_b59b63ad/dist/ai-insights/report/index.html` | `de568667d5e43675d1fa43007613178a` | 71557 B |
| 被验首页产物 | `/Users/fergus/Documents/opencode/广州服务器内网化改造/.worktrees/t_b59b63ad/dist/index.html` | `6863077961f83a251141e3fe6503e0b2` | 7790 B |

独立验证副本（非交付）：`/Users/fergus/intranet-nav-ct-verify/t_6ab7868b`（`git archive HEAD` 导出 + 复用 node_modules，未复制被验 dist）。

## 逐项验收

### 1. rebase 正确性 — PASS
独立 git 命令复核（不采信自报）：
- `git merge-base HEAD main` = `214c4a97…`；`git rev-parse main` = `214c4a97…` → 相等。
- `git diff main -- src/data/tools.ts` → 空输出（逐字节一致，md5 `677cd03c107a3e227a6635bc091d0c7d` 两侧相同）。
- tools.ts 五工具 id/href：password-generator/birthday/concert-tracker/go-quota/ai-radar → 各自 `/<id>/`；`grep -c software-tracker src/data/tools.ts` = 0。
- `git diff --quiet main -- scripts/check-dist.mjs` → rc=0；md5 两侧均 `7b7eccb15d8de6a87516e7dfc84eda8a`。

### 2. 路由不冲突 — PASS
- 源码：`src/pages/ai-insights/` 下仅有 `report.astro`（md5 `5f796c1ac3319d4b4bd2371f93c7d46d`），无 index.astro；`git log --all -- src/pages/ai-insights/index.astro` 为空。
- 首页摘要：`HomeRadarSummary.astro:110` 链接 `href="/ai-insights/report/"`（产物 dist/index.html 可检索到该 href）。
- 残余 `/ai-insights/` 引用仅 3 处注释/文档（README.md、ai-radar.css 注释、HomeRadarSummary 注释），非路由、非链接。
- 产物：dist 内 `ai-insights/` 下仅 `report/index.html`；无 `ai-insights/index.html`。
- 《本期结论》保护：`public/` 下无 ai-insights；本次 diff 未触碰任何现存 index.html；现网 `/var/www/base/ai-insights/index.html` md5=`d0be48e8…`（只读 ssh 核对，未写入）。

### 3. 门禁真值（独立副本实跑） — PASS
| 命令 | 真实输出要点 | rc |
|---|---|---|
| `npm run build` | `4 page(s) built`：`/`、`/ai-insights/report/`、`/concert-tracker/`、`/password-generator/` | 0 |
| `npm run check:dist` | 干净：12 文件（4 HTML/4 CSS/4 JS）；无内联、无外链、JS 无网络；核心 gzip 175.6KB ≤ 200KB；五 href 符合 README 规范 | 0 |
| `npm test` | tests 90，pass 90，fail 0 | 0 |

六 href 判定为**已修**：check-dist.mjs 历史版本（f750b88/2b6aa2e/64466b6）期望 6 个工具，main@214c4a9 起 EXPECTED_TOOLS 为 5 项（源码第 223 行起），本 worktree 与 main 完全一致。
可复现性：独立副本重建产物 md5 与被验 dist 完全相同（`6863…` / `de56…`）。

### 4. 浏览器冒烟（真实 Chromium） — PASS
| 项 | /ai-insights/report/ @1280 | /ai-insights/report/ @375 | 首页 @1280 / @375 |
|---|---|---|---|
| JS 错误 / console.error/warn | 0 | 0 | 0 / 0 |
| NaN / undefined 文本 | 0 / 0 | 0 / 0 | 0 / 0 |
| 横向溢出（scrollWidth>innerWidth） | 否（1265≤1280） | 否（375≤375） | 否 / 否 |
| 五问速答 | 5 条可见（谁领先/谁进步最快/谁被追赶…带口径） | 同左 | — |
| 八部分报告 | s1…s8 八个 section 锚点齐全 | 同左 | — |
| 图表 | 4 个 SVG，尺寸均实测 >0（988×474 等），4/4 带 `<title>` | 同左 | — |
| 摘要与链接 | 无指向旧 `/ai-insights/` 的链接（内部链接仅 `/`、`/ai-radar/`、页内锚点） | 同左 | 摘要存在、href=`/ai-insights/report/`；真实点击后 URL=`/ai-insights/report/`、title=行业洞察、八部分可读 |
| 工具卡 | — | — | 5 张（01–05），software-tracker 0 次 |

本地服务：`python3 -m http.server 8791 --directory dist`，`/`、`/ai-insights/report/`、`/concert-tracker/`、`/password-generator/`、CSS 均 200。

### 5. 隐私扫描（显式网段集合，双方法复核） — PASS
- 方法1 `ipaddress` 对显式网段集合（RFC1918 三段、CGNAT 100.64/10、链路本地 169.254/16、loopback、ULA fc00::/7、fe80::/10）；方法2 手算八位组，两者对每个候选逐一比对，0 处分歧。
- 检测器自检：全部 8 个检测器 + 网段分类用虚构 dummy 先证明能命中，再报零。
- **dist（12 文件）**：私网 IP 0、公网 IP 0、密钥/令牌/邮箱/手机号/ts.net 0 命中。
- 源码（228 文件，排除 node_modules）：密钥类 0；私网 IP 命中均为文档示例/回环（README、CONTRIBUTING 等），非本阶段改动引入；非零项仅两类且均在本阶段未触碰的旧文件：手机号 2 次（`deploy/软件追踪系统-上线与验收记录.md` 第 74–75 行，已下线模块历史文档）、邮箱 1 次（`scripts/check-secrets.sh:18` 示例）。按要求只报文件名/行号/类型/计数，不打印值。
- 已确认报告的部署目标主机属该环境既定基础设施，不按「内网拓扑泄露」计缺陷。

## 证据命令（可复现）
```
cd "/Users/fergus/Documents/opencode/广州服务器内网化改造/.worktrees/t_b59b63ad"
git merge-base HEAD main; git rev-parse main
git diff main -- src/data/tools.ts; grep -c software-tracker src/data/tools.ts
git diff --quiet main -- scripts/check-dist.mjs; echo rc=$?
find src/pages -type f | sort; ls dist/ai-insights/
# 独立副本
git archive HEAD | tar -x -C ~/intranet-nav-ct-verify/t_6ab7868b && ln -s "$PWD/node_modules" ~/intranet-nav-ct-verify/t_6ab7868b/node_modules
cd ~/intranet-nav-ct-verify/t_6ab7868b && npm run build && npm run check:dist && npm test
```

## 边界声明
未修改仓库、未部署、未操作 GitHub；未触碰生产数据；报告与日志只含文件名/行号/类型/计数与哈希，无真值。数据链路与旧看板七页按任务说明采信既有 PASS，未重复验。
