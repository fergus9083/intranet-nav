# go-quota P2/P3 修复复验报告（t_cc3554a0 · qa）

**三态结论：DONE（放行）**

- 验收对象：`/Users/fergus/Documents/opencode/广州服务器内网化改造/.worktrees/t_aea73b12/go-quota/`
- 被验文件 md5/sha256 见第 4 节；与父任务交付 t_aea73b12 的 md5 完全一致。
- 缺陷清单：**无 P0/P1/P2/P3 遗留**（Q1–Q5 全部 PASS）。
- 证据目录（durable）：`/Users/fergus/Documents/opencode/广州服务器内网化改造/.worktrees/t_aea73b12/.qa-verify/`（本地静态服务 fixture、隐私扫描脚本）。
- 结论依据：真实浏览器（headless Chromium，1440×900 与 375×812 两档）+ DOM 断言 + 门禁 + 静态 CSP/隐私审计。

## 1. Q1–Q5 逐项复验（独立测量，不采信自报）

| 项 | 结果 | 复现证据（本次实测） |
|---|---|---|
| Q1 KPI 成本变化率覆盖不等长标 ≈ | **PASS** | 不等长 fixture（2026-11-10 起含成本行，30 天基期仅 9/29 天）：KPI 成本 `≈+306.3% · +$122.50（覆盖不等长，近似值）`，周期表 30 天同为 `≈+306.3%（+$122.50）`、覆盖 `本期 29/29 · 基期 9/29 · 覆盖不等长`；KPI 请求 `≈+253.6%` 与周期表一致。等长场景（7 天 6/6 vs 6/6）不出现 ≈（`+58.1%`），未误标。node 口径复核：KPI rate=3.0625/rateApprox=true，周期表 rate=3.0625/rateApprox=true。 |
| Q2 图表可访问名 | **PASS** | 1440/375 两档：`#chart-trend`、`#chart-rank` 均为 `role=img` 且 `aria-label` 非空（描述性文案），ApexCharts `svg` 已渲染。 |
| Q3 促销复选框命中域 ≥24px | **PASS** | 1440：`只看促销` label 命中域 `80×24.92px`；375：`321×24.92px`（高度均 ≥24px）。computed `min-height:24px; padding-block:2px`。 |
| Q4 1440 周期表无横向滚动截断 | **PASS** | 1440：`.table-wrap` `scrollWidth=1198 = clientWidth=1198`（overflow-x:auto 但无溢出）；375：`321 = 321`；页面级 `scrollWidth - innerWidth = -15`（无横向溢出）。 |
| Q5 总览刷新忙碌/禁用态 | **PASS** | 点击瞬间 `{disabled:true, text:"刷新中…", aria-busy:"true"}`，数据落地后恢复 `{disabled:false, text:"刷新", aria-busy:null}`；1440/375 两档一致，重复点击被 disabled 拦截。 |

## 2. 无回归

| 项 | 结果 | 证据 |
|---|---|---|
| 三视图可达（tab + 哈希） | PASS | `#view=usage`、`#view=quota` 直达并正确切换面板；tab `aria-pressed` 同步。 |
| 筛选 | PASS | 模型筛选 alpha → 仅 alpha + 合计，KPI 成本同步 `$130.00`。 |
| 排序 | PASS | `usage-sort=requests` → 397/180/12 降序；`cost` → $130/$30/$12。 |
| 刷新（用量页） | PASS | 点击 `{disabled:true,text:"刷新中…"}` → 恢复。 |
| 抽屉/详情对话框 | PASS | 行点击打开 `#model-dialog`（标题/模型 id/provider），关闭后 `open=false`。 |
| 明细合计 = KPI | PASS | 明细（不含合计行）请求 589、成本 $172.00 = KPI `589 / $172.00`；合计行 1178/$344 为显示行两倍，属预期含合计行。 |
| ApexCharts 渲染 | PASS | 总览/用量图表容器均有 svg；额度页无 .chart（设计如此），catalog 0 行（fixture sources 为空）、tier 3 行、history 11 行正常渲染。 |
| 四态 | PASS（加载态为结构验证） | 空态 `#overview-empty` 可见；异常态 `#overview-error` + 告警可见；过期态 `#overview-stale` 可见（43.3h > 26h 阈值）；加载态 `#overview-loading` 元素存在且加载后隐藏（延迟网络下未捕获到瞬时可见帧，标记为结构验证）。 |
| JS 错误 | PASS | 三视图 × 两档 `window.__errs=[]`。 |

## 3. 门禁与合规

| 门禁 | 结果 |
|---|---|
| `node --check` app.js / analytics.js | PASS |
| `node --test go-quota/analytics.test.js` | PASS 46/46 |
| `node --test go-quota/app.test.js` | PASS 5/5（合计 51） |
| `npm run build` | PASS rc=0（3 pages） |
| `npm run check:dist` | PASS 干净（10 文件，无内联/外链，核心 gzip 159.1KB ≤ 200KB） |
| CSP 静态审计 | PASS：交付 index.html 0 个 `style=` 属性、0 个 `<style>`、全部 `<script>` 带 src；deploy/nginx 未改动，`/go-quota/` 仅保留历史 `style-src 'self' 'unsafe-inline'` 豁免，`style-src 'self'` 未再放宽，无新内联。 |
| 隐私扫描（显式网段集合） | PASS：go-quota 源码 0 命中；dist 2 命中经脱敏上下文判定为 `0.999…` 数值字面量（cn-id 正则误报，concert-tracker vendor 代码，非本次交付）；探测器自测可命中内网/公网 IP、token、email、AWS key。 |

## 4. 被验文件（md5 / sha256）

| 文件 | md5 | sha256 |
|---|---|---|
| analytics.js | 7c24060a013fe5ac258ebd4740186e80 | 23097d9a5e725bb67b8292b2c5b44ed3ce359c26f93675e8be476ac58268aa9e |
| analytics.test.js | a640180bbf16414f9d05042ed7c230ef | 0128e88b04920972e80619384f03177a3ca4acc954e1161e08f29f0c67b4a8a3 |
| app.js | d6bf29018e20e088c4fc71f51fc33422 | f10efbb6d4fc90b2c058e337d8bb143bf403b9613f6bf6f8715d24443b1a67fb |
| app.test.js（未改） | 8c9264e97e58fd11265e2d7c4b311359 | — |
| index.html | 2415033f8521d7ef44c161adc56b8e4e | e9ce860a6dc4964369a1e18d57bc15aef56f00b6ffbe021df71b3680950e871f |
| style.css | b7d88b65e969d9d32900f1a530e8073c | a45e70167f4758a83a12709237fc6c8e53684ff92f2a6c6686a431cef9c9dc9d |
| ANALYTICS.md | edcc414464530d83e0629ab653920b1d | 8a510a52805af966a0cfe4b4c7fbf5004553895cfd8cdf3dd14007f344c23412 |

diff 复核：相对上一版（t_f97304b1 交付）仅 analytics.js/app.js/index.html/style.css/analytics.test.js/ANALYTICS.md 有改动，且改动点严格对应 Q1–Q5 与对应测试/文档；app.test.js、vendor/、deploy/ 未改动。

## 5. 说明与风险

- 浏览器为 headless Chromium + QA fixture 数据（本机无生产数据），非真实移动设备；375 为设备模拟视口。
- Q4 采用换行降级：极窄列宽下行高增加，属可接受降级，不横向溢出。
- 未触碰线上数据、部署与 GitHub；发布仍由 PM 批准、ops 执行。
