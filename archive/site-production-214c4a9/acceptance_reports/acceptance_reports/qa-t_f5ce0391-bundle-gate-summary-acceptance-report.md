# QA 验收报告 — t_f5ce0391 构建门禁与首页摘要回归

**三态结论：PARTIAL（站点侧实现/门禁/合规全部通过；唯一未达成项为字面「低于 175.6KB」目标，需 PM 定口径，非实现缺陷）**

- 验收人：qa（独立复算，不采信 frontend 自报数字）
- 日期：2026-12-20 (CST)
- 被测改动：父卡 t_55ac950e「构建期投影 home-summary.json 解耦大 JSON」
- 权威被测源：`/Users/fergus/.hermes/kanban/boards/nav-redesign/workspaces/t_55ac950e`（实现者工作区；6 文件 md5 与交接清单逐项一致）
- 基线对照源：`/Users/fergus/intranet-nav-ct-verify/t_6ab7868b`（审计 S1「before」，唯一含大 JSON import 的源码树）
- 隔离复算目录（本次新建，qa 零改动业务源）：
  - `…/workspaces/t_f5ce0391/verify-after/`
  - `…/workspaces/t_f5ce0391/verify-before/`

> 说明：gz 权威源 `~/intranet-nav-sandbox-repo` 无 `src/ai-radar/` 树，与本改动无关；按审计口径以本地 before/after 同源树做 A/B 复算，未同步/未修改权威源，未操作 GitHub，未部署。

---

## 1. 实测 gzip 大小（独立复算）

复算脚本：`…/t_f5ce0391/core-gzip.mjs`（与 `scripts/check-dist.mjs` 同公式：`gzipSync` 逐文件求和，排除 `vendor/` 一级目录）。

| 口径 | before（179,781 B 基线） | after（本次交付） | 差值 |
|---|---:|---:|---:|
| 核心 gzip 总计 | 179,781 B = 175.57 KB | **179,776 B = 175.56 KB** | **−5 B（≈0.003%）** |
| check:dist 表显 | 175.6KB | 175.6KB | 四舍五入不变 |
| 门禁上限 | 200KB | 200KB | 余量 24.4KB / 12.2% |

- **PASS（≤200KB）**：after 179,776 B ≤ 204,800 B，余量 25,024 B。
- **FAIL（低于 175.6KB 基线）**：仅 −5 B，四舍五入仍为 175.6KB，未构成实质下降。
- 差值来源已逐文件定位：CSS chunk 文件名 `metrics.DKrXdS6K.css` → `ai-radar.DKrXdS6K.css`（内容 md5 同为 `ccfaa641ac258b1fab6905997440d7e8`），`ai-insights/report/index.html` −4 B、`index.html` −1 B，**全部来自文件名长度变化，与大 JSON 变小无关**。
- 根因（与审计 t_9b11cee0 一致）：Astro frontmatter 的 JSON import 只发生在构建期，JSON 字节从不进入任何客户端 chunk；产物 gzip 的 78.8% 来自 `concert-tracker` JS（141,727 B）。要字面低于 175.6KB 只能移走首页摘要（−1,660 B，违反保留 UX 的验收标准）或改门禁口径（策略变更），**两者均需 PM 决策**，本卡未私自执行。

## 2. 命令清单与返回码（全部本次实际执行）

| 命令 | 目录 | 结果 |
|---|---|---|
| `npm run build` | verify-after | **rc=0**，4 页，real 0.956s |
| `npm run build` | verify-before | **rc=0**，4 页，real 0.436s |
| `npm run check:dist` | verify-after | **rc=0**，12 文件（4 HTML/4 CSS/4 JS），零内联零外链 JS 无网络，核心 gzip 175.6KB ≤ 200KB |
| `npm run check:dist` | verify-before | **rc=0**，同上（175.6KB） |
| `npm test` | verify-after | **rc=0**，92 pass / 0 fail，real 4.333s（含新增 2 条防漂移断言） |
| `npm run gen:home-summary` | verify-after | **rc=0**；重生成前后 `home-summary.json` md5 均 `c132bb…e2`，**字节零漂移**（2,734 B / 5 answers / 3 changes / 3 vendors） |
| `node core-gzip.mjs <dist>` | 两棵树 | after 179,776 B / before 179,781 B |
| `node html-audit.mjs <dist>` | verify-after | 4 HTML 全部 styleBlock=0 / inlineScript=0 / onAttr=0 / styleAttr=0 / extUrl=0 |
| `python3 privacy_scan.py <dist>` | 两棵树 | 见 §4 |
| 本地静态服务 `python3 -m http.server 8793` + 浏览器实测 | verify-after/dist | 桌面 756px 与移动 390px 两档，见 §5 |

## 3. 逐项验收清单

| # | 项目 | 证据 / 查询口径 | 结论 |
|---|---|---|---|
| 1 | diff-set 仅 6 文件 | `diff -rq` before vs after（排除 dist/.astro/node_modules/artifacts/verification）：`package.json`、3 新增文件、`HomeRadarSummary.astro`、`index.astro`，无其他差异 | **PASS** |
| 2 | 6 文件哈希与交接一致 | md5 逐项比对：8cd94e61 / 9b24fdfa / c132bb41 / 909485ec / 7af8396d / 800b39d1 全匹配 | **PASS** |
| 3 | 首页大 JSON 解耦 | after `index.astro` 只 import `home-summary.json`（2,734 B，上游 101,324 B 的 2.6%）；before import `report.json`+`metrics.json` | **PASS** |
| 4 | 核心 gzip ≤ 200KB | 独立 gzipSync 复算 179,776 B，余量 24.4KB | **PASS** |
| 5 | 低于 175.6KB 基线 | 179,781 → 179,776 B（−5 B），字面持平 | **FAIL（需 PM 定口径）** |
| 6 | check:dist rc=0 | 本地隔离重建后实跑，12 文件合规 | **PASS** |
| 7 | 零内联脚本/样式 | 独立 DOM 审计 4 HTML：inlineScript=0、styleBlock=0、styleAttr=0、onAttr=0；脚本标签全部带 src | **PASS** |
| 8 | 零外链/零外部资源 | HTML/CSS 审计外链=0；桌面与移动浏览器 `performance` 资源external=0（各 4 个同源资源）；CSS 无 `url(http…)`/`@import` | **PASS** |
| 9 | CSP 未破坏 | 产物零内联，符合 `deploy/nginx/intranet-nav.conf` 严格基座 CSP（`style-src 'self'; script-src 'self'`）；nginx 配置与工具清单未被本次改动触及 | **PASS** |
| 10 | 摘要内容完整 | 构建产物 DOM：5 问（q/a 各 5）、3 观察、3 厂商、4 统计（dt/dd 各 4）、3 条 aria-hidden 序号、2 CTA（`/ai-insights/report/`、`/ai-radar/`）；无 `undefined/NaN/[object Object]` 插值 | **PASS** |
| 11 | 摘要渲染回归 | before/after `dist/index.html` 规范化 CSS 文件名后 **逐字节相同**（规范化 md5 均 `f58fa634132dc00b1583dc0c19a529c8`，长度 7,775） | **PASS** |
| 12 | 防漂移 | `gen:home-summary` 重生成字节一致；`npm test` 92/92 含 2 条断言 | **PASS** |
| 13 | 响应式（桌面/移动） | 浏览器实测 756px 与 390px：摘要可见、无横向溢出（scrollWidth=clientWidth，越界元素=0）；CSS 有 `@media (width<=720px)` / `(width<=480px)` 断点 | **PASS** |
| 14 | 基础无障碍 | `aria-labelledby` 目标全部可解析（DOM 双档验证）；`aria-hidden` 序号 3 条；CSS 含 `:focus-visible` | **PASS** |
| 15 | 隐私扫描（发布前内审） | 见 §4：0 内网 IP、0 真值泄漏、0 新引入命中；探测器先自测命中 | **PASS** |
| 16 | 旧工具未受影响 | check-dist 五 href 规则 rc=0；4 个 HTML 本地 HTTP 全 200 | **PASS** |

## 4. 隐私扫描（站点侧发布前内审）

- 方法：`privacy_scan.py`（显式网段集合 RFC1918 10/8、172.16/12、192.168/16、CGNAT 100.64/10、链路本地 169.254/16、loopback 127/8、ULA fc00::/7、fe80::/10 + secret/邮箱/手机号/中文姓名探测器），**未用 `ipaddress.is_private` 单判**；第二方法为掩码上下文（数字→#、CJK→汉、字母→a）人工定性，两方法对候选分类 0 处分歧。
- 探测器自测：对构造假串，internal_ipv4 / internal_ipv4(CGNAT) / internal_ipv6(ULA) / secret_marker / real_name 五类**全部命中**，故零真值结论有效。
- 结果（after dist，12 文件）：`internal_ipv4=0 internal_ipv6=0`；`secret_marker=2`、`real_name=5` 均为**误报**：
  - `real_name` 命中均为嵌在长中文语句中的常用姓氏字（掩码上下文显示为连续汉字段），非人名；
  - `secret_marker` 命中为 `/password-generator/` 路由文本被 `password` 关键字命中，`assignment_shape=False`，非凭证。
- **对照 before dist 命中数完全相同（secret_marker=2 / real_name=5 / IP=0）** → 本次解耦**未引入任何新命中**。
- 真值处理：全程只输出文件名 / 行号 / 类型 / 计数，**未打印任何命中值**；未修改任何数据、密钥；未发布、未操作 GitHub（仓库侧隐私扫描与发布审核归 github BOT）。

## 5. 浏览器实测（真实渲染）

- 桌面 756×413：`summary_visible=true`；answers=5 / changes=3 / vendors=3 / stats=4；CTA `['/ai-insights/report/','/ai-radar/']`；stylesheets=2、失败=0；外部资源=0；aria-labelledby 全解析；`scrollWidth(741)==clientWidth(741)`。
- 移动 390×844（DPR=2，CDP 模拟）：`summary_visible=true`、宽度 358px；内容计数同上；越界元素=0；`scrollWidth(390)==clientWidth(390)`；外部资源=0；样式表失败=0。
- 截图证据：`…/t_f5ce0391/evidence/home-mobile-390.png`（219,904 B，sha256 `a678e69311f3d72a75eb358ccdd3e2a16dddc651d2911408c01c8692f8874b5c`）。

## 6. 被验文件哈希清单（sha256，便于下游复核）

| 文件 | sha256 |
|---|---|
| `src/pages/index.astro` | `32b0b9237a09e4071878cb23770f09240253035b197e35321e7739e6bb395d31` |
| `src/ai-radar/components/HomeRadarSummary.astro` | `ab22b71d40a5e5efbb3a83815c15d1adb5e56f332b3c0ee15421fe18052fd7d5` |
| `src/ai-radar/data/home-summary.json` | `29ed619f15ea926914ab6663c1b35fe1b656edc80f07976cf5d54af30b7031e3` |
| `scripts/gen-home-summary.mjs` | `593a4194eba258ec1bc2af7e9247ee4bc658ccc33448c0ad7733a58ea7800ebb` |
| `scripts/home-summary.test.mjs` | `6fd67a1f5d758d2915265cf79782136e2ba025cc6f0f802e3d8dd2650760a198` |
| `package.json` | `63cdb2e09468282cd614cda39eb28291cdf2dc25df224753e9ec8628b6fcfead` |
| `dist/index.html` | `56ae3b0f401eef598190682e1b36a277d8fa8bb913b352af28840701026bec16` |
| `dist/_astro/ai-radar.DKrXdS6K.css` | `bacda3cc29cb759e40e4dfd9068c08209fab7264ac8f6a82e811959d0b43c1a6` |

## 7. 问题项与后续（严重级别 / 复现 / 建议）

| 级别 | 问题 | 复现 | 建议 / 责任方 |
|---|---|---|---|
| P2（未达成验收项，非实现缺陷） | 「核心 gzip 低于 175.6KB 基线」未达成：179,781→179,776 B（−5 B） | `node core-gzip.mjs <dist>` 两次；见 §1 | **PM 决策**（根卡 t_fdf8ad1f 仍 triage）：二选一——接受「解耦达标 + 门禁 PASS」并改写 KPI 口径为 ≤200KB；或移走摘要/改门禁口径（违反 UX 或策略变更）。qa 不私自改门禁。 |
| P3（部署注意） | CSS chunk 文件名 `metrics.*`→`ai-radar.*`（内容 md5 一致） | diff 两棵 dist | **ops**：部署后按新文件名刷新缓存；无功能影响。 |
| P3（流程） | 上游 `report.json`/`metrics.json` 更新后需重跑投影 | `npm run gen:home-summary` + `npm test` 防漂移 | **frontend/PM**：纳入数据更新 Runbook；漂移由测试拦下。 |
| P3（职责边界） | 本卡未发 PR、未部署；gz 权威源无 ai-radar 树 | — | **github** 负责 PR/发布审核，**ops** 负责部署，**PM** 最终批准生产发布。 |

## 8. 放行判定

- 站点侧实现、门禁、CSP、内容、响应式、无障碍、隐私扫描：**全部 PASS**，未发现阻断性缺陷。
- 唯一未达成项为 triage 设定的字面 gzip 目标（−5 B），属 KPI 口径问题，需 PM 决策后方可将本 sprint 整体收尾。
- 因此本报告结论为 **PARTIAL**：可随验收报告交 ops 做部署准备，生产发布待 PM 批准并对上述 P2 作出口径决定。

- 证据目录：`…/workspaces/t_f5ce0391/`（verify-after、verify-before、core-gzip.mjs、html-audit.mjs、privacy_scan.py、privacy_classify.py、summary_check.mjs、evidence/）
- 诚实性声明：本报告所有数值均由本次实际命令输出复算；隐私扫描只含文件/行号/类型/计数，无真值；qa 未修改业务源、未写密钥、未发布、未操作 GitHub。
