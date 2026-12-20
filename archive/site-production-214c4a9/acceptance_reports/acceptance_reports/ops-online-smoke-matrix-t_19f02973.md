# 线上冒烟矩阵验证报告 · ops t_19f02973

**三态结论：DONE** —— 矩阵九类项目全部 PASS，无 FAIL、无未完成项。

- 本次 run_id nonce：`ops19f02973-r250-20261220T151330Z-00b5e84b`（run=250；每条证据内嵌，防粘贴旧输出）
- 部署链 nonce（复用）：`t83078c70-20261220T150011Z-492b8934`
- 证据包：`/Users/fergus/intranet-nav-ct-verify/ops-smoke-ops19f02973-r250-20261220T151330Z-00b5e84b/`
  - 清单 `evidence/SHA256SUMS.txt`（28 项证据 sha256）
  - 本报告 sidecar：同目录 `.sha256`
- 采集时间窗：2026-12-20T15:13–15:19Z（CST 23:13–23:19）

## 环境（独立，未复用 frontend/QA）
- 独立 worktree：`.../worktree`，detached HEAD `214c4a9`（权威基线，新建，非 frontend t_515f541e / 非 QA qa-t4d34ce6f）
- 独立端口：`127.0.0.1:55304`（python http.server，探测 FREE 后启用，serving 从线上逐字节 pull 的产物镜像；非 frontend 51138/8931、非 QA 8941）
- 独立浏览器 profile：session=`ops19f02973smoke`，真实 `--user-data-dir=.../ops/cache/browser/chromium/39a125...`（ps 实测与 QA 的 `.../qa/cache/.../de1357...` 及另一 ops 会话 `d03fcc...` 三者互不相同）
- 证据：`evidence/00-env-proof.txt`
- 真值纪律：只含哈希/大小/计数/状态码/耗时，无密钥/内网数值明文。

## 冒烟矩阵（九类，逐项 PASS/FAIL + 证据 + 耗时）

| # | 项目 | 请求/步骤 | 期望 | 实际 | 证据 | 耗时 | 判定 |
|---|---|---|---|---|---|---|---|
| C1 | HTTP 200 | `curl -sk` GET / 与 /ai-radar/ @80 + :8443，及 3 配套资源 | 全部 200 | 80:/ 200(3694B)、80:/ai-radar/ 200(9205B)、8443:/ 200(3694B)、8443:/ai-radar/ 200(9205B)、JS/CSS/snapshot 均 200 | `C1-http200.txt` | 0.03–0.19s/次 | PASS |
| C2 | 关键字 | grep -o 计数于 /ai-radar/ 两端口 | 斩杀线≥1、帕累托≥1 | 80 与 8443 均：斩杀线=4、帕累托=4、本期=1、洞察=2；title 命中=3 | `C2-keywords.txt`、`C2-airadar-{80,443,8443}.html` | 0.03s | PASS |
| C3 | 首页入口 | 抓首页 href 列表 | 首页含 /ai-radar/ 入口 | 两端口均 `href="/ai-radar/"` ×1；首页另含 6 个工具入口 | `C3-home-entry.txt`、`C3-home{,-80}.html` | 0.03s | PASS |
| C4 | CSP | `curl -sk -D -` 取响应头 @ /、/ai-radar/、2 个 _astro 资源 | CSP 存在、script-src 'self'、零例外 | 4 处均含 CSP：`default-src 'self'; …; script-src 'self'; …`；unsafe-inline=0、unsafe-eval=0、外链 URL=0；_astro 资源另带 immutable 缓存头 | `C4-csp.txt`、`C4-csp-check.txt`、`live-home.headers`、`live-airadar.headers` | 0.03–0.06s | PASS |
| C5 | 零内联零外链 | 扫描两页实际 HTML 字节 | 无内联 script/style/@import/http(s) 外链 | ai-radar：script 标签 1（module src 同源 _astro）、link 2（同源 CSS）、style 属性 0、style 标签 0、外链 0、@import 0、on-event 0；首页同（PointerOverlay 同源） | `C5-zero-inline.txt` | 即时 | PASS |
| C6 | 关键路径交互 | 浏览器点击首页"05↗AI 雷达"→目标页；切方法单选、搜索过滤 | 入口可达、图表渲染、控件响应、零 console error | URL→/ai-radar/；title 命中；#kl-root 存在；canvas 675×358；4 资源全加载无失败；console error=[]；方法切换 absolute→anchored 选中态改变；搜索 Pioneer→72 行 | `C6-interaction.txt`、`shot-desktop-1440x900.png` | load=21ms(本地) | PASS |
| C7 | 404 | 请求不存在路径 @两端口 + /ai-radar/ 子路径 | 404 | 3 次均 HTTP 404（146B），含 nonce 化唯一路径，可复现 | `C7-404.txt` | 0.015–0.031s | PASS |
| C8 | 移动视口 | Emulation 390×844 dSF=2 mobile=true 打开 /ai-radar/ | 无横向溢出、内容正常 | innerW=scrollW=clientW=390（overflowX=false）；#kl-root 在、canvas 712×596、斩杀线=4、title 正确 | `C8-mobile.txt`、`shot-mobile-390x844.png`(780×1688) | load 同 C6 | PASS |
| C9 | 响应时间 | 方法1 curl `-w %{time_total}` N=10；方法2 浏览器 NavigationTiming | 给出方法与数值 | 方法1 @8443 /ai-radar/ avg=0.0379s(min 0.0307/max 0.0640)、@80 avg=0.0565s、首页 @80 avg=0.0157s/@8443 avg=0.0256s；方法2 线上 TTFB=44ms/DCL=155ms/load=170ms | `C9-response-time.txt`、`C9-browser-timing.txt` | 见数值 | PASS |

## 补充交叉验证（线上真实 HTTPS，非本地镜像）
- 浏览器（`Security.setIgnoreCertificateErrors`）直连 `https://<INTERNAL_IP_RFC1918>:8443/ai-radar/`：title 命中、#kl-root、canvas 1014×458、斩杀线=4、script 同源、5 资源全加载、console error=[]；截图 `shot-live-8443-airadar.png`。证据 `C9-browser-timing.txt`。
- 本地镜像产物 sha256 与线上已部署产物逐字节一致（7 项，见 `00-env-proof.txt`），确保本地交互/视口结论可迁移到线上。

## FAIL 复现与环境标识
无 FAIL。所有证据均带 nonce `ops19f02973-r250-20261220T151330Z-00b5e84b` 与环境标识（独立 worktree / 端口 55304 / 浏览器 session `ops19f02973smoke`），任一结论可用同一环境标识复现。

## 透明披露（非 FAIL，过程留痕）
1. 最初按截断文件名 `PointerOverlay.Dh6PacAj.js` 拉资源得到 404；核对实际 HTML 引用为 `PointerOverlay.astro_astro_type_script_index_0_lang.Dh6PacAj.js`，实测 200(1975B)。为假警报，已更正，不计 FAIL。
2. 当前线上首页为 3694B 的 BOT-context 版（sha `e406965e…`，与 t_2cbbee31 一致），比部署卡 t_831f19e0 记录的 3313B 更新（后者为更早快照），属正常迭代，不影响首页入口 C3（两版均含 /ai-radar/）。

## 回滚路径（就绪，未触发）
- 变更/回滚由部署卡 t_831f19e0 负责：gz 上 `bash ~/rollback-t_831f19e0.sh`（备份 `/home/ubuntu/intranet-nav-rollback-20261220-1556/`）。本卡为只读冒烟，未部署、未改线上。

## 交接
- 交 reviewer 复盘：九类 PASS/FAIL + 证据索引见上；变更文件/回滚命令引用部署卡 t_831f19e0。
- 同步 PM 存档。
- 下游 QA 卡 `t_93b173c0`（独立验收汇总）与 `t_a5f63ca6`（go/no-go 门禁）依赖本卡，本卡完成即释放。
