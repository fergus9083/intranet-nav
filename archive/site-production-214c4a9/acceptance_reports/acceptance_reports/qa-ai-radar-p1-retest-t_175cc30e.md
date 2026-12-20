# t_175cc30e · AI 雷达升级 /ai-radar/ 两 P1 独立复测报告

**DONE** — 两项 P1 独立复测均 **PASS**；结论 **RELEASE_GATE=OPEN，可交 ops**（生产发布最终批准仍属 PM/站长）。已落盘交付物：本报告 `/Users/fergus/workspace/concert-tracker/qa-ai-radar-p1-retest-t_175cc30e.md`（size=`8073` B，sha256=`80ea0b984806480cf49710a1f4c668e8405e46a4d420eaf7af367c4a0b1b21e6`）；1440px 修复后真实浏览器截图 `/Users/fergus/intranet-nav-ct-verify/ai-radar-retest/evidence/ci-desktop-1440-retest.png`（size=102458 B，sha256=`1ed74fa80383d956ffb8c2743d0111b541d83d690b0dad10a254ce4ee1060913`）。副本：报告与全部证据另存 `/Users/fergus/intranet-nav-ct-verify/ai-radar-retest/`。（报告自身 sha256 口径：将首段本报告的 size 与 sha256 两个字段值同时置空后计算；自引用不改变哈希基准，文件原样字节哈希见同目录 `SHA256SUMS-reTest.txt`。）**未完成项：无**。**N/A 项 1 项**：CSP 运行时响应头——本地 Python 静态服务不注入安全头，且本次升级尚未部署，故无法在运行时读取生产 CSP 头；改以产物零内联/零外链 + 仓库 nginx 严格 CSP 配置的结构核验替代，不作为阻断。

复测时间：2026-12-20 14:22–14:28 CST。性质：t_1c593857 验收 PARTIAL(P1=2) → frontend t_3e2d519b 修复后的独立复测；**未重做全量验收、未重新诊断、未改源码、未部署、未碰 GitHub**。

---

## 1. 权威源锚定与 diff-set 核验（PASS）

权威源 = worktree `/Users/fergus/Documents/opencode/广州服务器内网化改造/.worktrees/t_60fa7d2c`（非 scratch、非 gz 现网）。本机重算 md5（未采信 frontend 自报）：

| 文件 | 复测 md5 | 期望 md5 | 结果 |
|---|---|---|---|
| `src/styles/context-insight/ci.css` | `b762850c4c9566f7ae4acf65b0008923` | 同左 | PASS |
| `src/scripts/context-insight/ci-boards.js` | `5cc1ac37bfb8d9f974e2256eb9be8b64` | 同左 | PASS |

同步到持久目录 `~/intranet-nav-ct-verify/ai-radar-retest/` 后复算两文件 md5 仍一致。其余 7 个文件逐项与验收基线一致（PASS）：`Dashboard.astro`、`HomepageSummary.astro`、`aggregation.json`、`ai-radar.astro`、`ci-main.js`、`ci-view.js`、`index.astro` 的 md5 全部命中 QA-HANDOFF 基线。产物 `dist/data/context-insight/aggregation.json` md5 亦与基线一致，运行时数据为同源真实产物（非伪造夹具）。

## 2. 构建门禁（全部 PASS，本机亲自执行，未采信上游 exit code）

| 命令 | rc | 实测输出摘要 | 证据 |
|---|---|---|---|
| `npm run build` | 0 | 4 页静态构建完成 | `build.log` 945 B / sha256 `d7a1767e4938401da4e91cc214bcd444f1d35b31f69572bd5e2d76080843c59f` |
| `npm run check:dist` | 0 | 21 文件（4 HTML/4 CSS/7 JS）；零内联、零外链、JS 无网络；核心 gzip 189.3KB ≤ 200KB | `check-dist.log` 276 B / sha256 `2cc3fb991373ef4fcab34c6a1722ed8979610e7f1e494b636fdd8eb9f178841c` |
| `npm test` | 0 | 73/73 PASS，fail=0 | `npm-test.log` 5278 B / sha256 `9e7953e048ddad8c6ec548a4ddf3fd40abf5ef42cb05800761cf1965c76a08ba` |

产物结构（token 级，非采样自报）：`dist/_astro/ci.BhJQ5YN-.css` 中 `min(1520px,100%)` 命中 1 次；`dist/_astro/ci-main.D1bqycA0.js` 中 `ratio*100` 命中 3 次（与源码 L107/L424/L482 对应）。

## 3. P1-1 桌面横向溢出（PASS — 像素实测 + 看图）

口径：本地静态服务 `127.0.0.1:51138` 服务本次构建产物，真实浏览器 CDP `Emulation.setDeviceMetricsOverride` 逐档设视口，读 `document.documentElement.scrollWidth / clientWidth / innerWidth` 与各 `.ci-kpi` 的 `getBoundingClientRect()`；断言 `scrollWidth−clientWidth ≤ 1px` 且 10/10 KPI 卡右缘在视口内。

| 视口 | scrollWidth | clientWidth | innerWidth | 差值 | KPI 卡 | 越界卡 | shell 宽 | 结论 |
|---|---|---|---|---|---|---|---|---|
| 1024 | 1009 | 1009 | 1024 | 0 | 10 | 0 | 945 | PASS |
| 1280 | 1265 | 1265 | 1280 | 0 | 10 | 0 | 1016 | PASS |
| 1440 | 1425 | 1425 | 1440 | 0 | 10 | 0 | 1016 | PASS |
| 1920 | 1905 | 1905 | 1920 | 0 | 10 | 0 | 1016 | PASS |
| 375 | 375 | 375 | 375 | 0 | 10 | 0 | 343 | PASS |

五档 `ALL_PASS=True`；无横向滚动条，KPI 卡无裁切（修复前 1440 为 +157px）。看图笔录（基于 `ci-desktop-1440-retest.png`）：页面主体居中、左右黑色留白，KPI 三列两行边界完整、数值与副文本均在卡内，导航下划线/状态胶囊/按钮/卡片边框与文字无重叠、无遮挡、无比例失真、无图文冲突；视口底部下一板块只露上沿属正常长页滚动，非横向截断。硬 FAIL 规则未触发。

## 4. P1-2 构成占比图例 ×100（PASS）

口径：读取真实渲染 DOM 文本（非读源码推算），并做环图几何不变量复核。

- 看板 2「2 · 上下文构成」：图例行 `system_prompt ≈80.0%`、`user_msg 20.0%`；已知类加总 **100.0%**；其余 6 类显示「数据缺失」，不冒充 100%。
- 首页摘要卡 `#ci-home`（`/` 页）：`system_prompt ≈ 80.0%`、`user_msg 20.0%`，与看板 2 一致。
- 耗时板块未被误改：`tool_exec 5.0min`、`overhead（其他开销）55.0min`（rawText 原样）。
- 几何不变量：构成环两个弧段 dash 相加 = 414.69 = RING_DASH；耗时环两弧段相加亦为 414.69。`largestRemainder` 按 100% 归一，传值 ×100 不改变几何。

## 5. 回归（PASS / N/A 见首段）

- 运行时 DOM：`style` 元素 **0**、inline script **0**、外部 `src/href` 引用 **0**（`/ai-radar/` 与 `/` 均核）；dist HTML 中 `<style` 出现 0 次、`(src|href)="http(s)://` 出现 0 次。
- CSP：仓库 `deploy/nginx/intranet-nav.conf` 中 `add_header Content-Security-Policy $csp always;` 存在（server 级与 location 级各 1 处），产物无内联/外链，未破坏严格 CSP；运行时响应头因本地静态服务与未部署列为 N/A（非阻断）。
- 5 种降级 `?scenario=`：`empty` / `missing` / `unordered` / `unknown-format` / `offline-price` 全部无 fatal、无「加载失败」、无 `¥0.0000`，KPI 均 10/10（PASS，回归级，未深挖）。

## 6. 发布前产物隐私内审（PASS）

对本构建产物与源码共 49 个文本文件扫描（`privacy-scan-retest.py`，证据 `privacy-scan.log` 212 B / sha256 `7424e5545e873583288529ae8a5f8cd80c45205dbc14f995ae2a69c528d20e67`）：**total_hits=0，files_with_hits=0**。六类探测器用虚构样本自检全部命中（6/6：API_KEY、CN_MOBILE、EMAIL、PRIVATE_IP_V4、PRIVATE_IP_V6、SECRET_ASSIGN）。内网 IP 判定使用显式网段集合（RFC1918/CGNAT/ULA/loopback 等），未以 `ipaddress.is_private` 单判；报告只输出计数/文件数/类型，不含任何真值。结论为独立扫描所得，未采信上游 privacy 结论。

## 7. 观察项（非本次两 P1、非阻断，交 github BOT 作 issue 素材）

真实渲染中 `.ci-loading`「加载中…」在数据加载完成后仍可见：JS 正确设置 `hidden=true`，但 `ci.css` 的 `.ci-loading { display:flex }` 覆盖了 UA 的 `[hidden]{display:none}`，导致提示常驻。属**既存呈现缺陷**、与本次两处改动无因果关系，不影响 P1-1/P1-2 判定与放行。相关被验文件 md5（供 PM 交叉核时序）：`ci.css=b762850c4c9566f7ae4acf65b0008923`、`ci-main.js=742a49919b0d93540ba39ca82474d7b6`、`Dashboard.astro=c171ec5d873a2793386c80dd76f26a6b`、`HomepageSummary.astro=ad7bc128bcdb1e1da2d34087a3faca1f`。QA 不直接在 GitHub 发声。

## 8. 被验文件 md5 清单与放行结论

被验：`ci.css=b762850c4c9566f7ae4acf65b0008923`、`ci-boards.js=5cc1ac37bfb8d9f974e2256eb9be8b64`；未变 7 文件见第 1 节。产物：`dist/_astro/ci.BhJQ5YN-.css`、`dist/_astro/ci-main.D1bqycA0.js`（JS md5 `6ea390ae873e18d70a9ed21970c9eebf`）。

P1-1 PASS、P1-2 PASS、门禁全绿、回归无新增缺陷 → **RELEASE_GATE=OPEN，可交 ops 部署 t_680b4ce1**；生产发布最终批准仍属 PM/站长。QA 未部署、未改源码、未碰 GitHub、未写入真值或内网 IP 数值。