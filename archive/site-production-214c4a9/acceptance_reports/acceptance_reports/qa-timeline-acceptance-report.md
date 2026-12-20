# QA 验收报告 · 「全部艺人」总时间线视图（多艺人泳道 + 联动日程流）

> 卡：t_257f6226　父：t_63b526a8（扇入）　验证人：qa BOT　日期：2026-12-20（CST）
> 验收对象：`/all-artists/`（父任务 t_a9174699 交付的完整页；t_3b05dcd7 的 `/concert-timeline/` 上半部分页面已被其取代，见 §7 合并风险）
> 权威源：gz 仓库 HEAD `8cb780e`（`/Users/fergus/Documents/opencode/广州服务器内网化改造`）
> 验收方式：浏览器实站探针（Browser Use / CDP）+ 构建门禁 + 单元测试；qa 零代码改动，不修实现。

## 0. 结论先行

**三态：PARTIAL（不放行，打回修复）**。共 7 项缺陷：1 高 / 3 中 / 3 低。

任务 body 中**通过**的验收点：11 泳道整齐、左侧名称固定、跨年月份刻度连续、泳道 Hover 信息完整、点击方块高亮定位下方日程、图例筛选同时作用于泳道图与日程流、底部列表日期正序 + 月份吸顶 + 撞期/连场提示、页面无横向溢出、键盘可访问性基本项、零内联零外链、check:dist 干净、旧工具回归。

**未通过**的验收点：84 场节点「清晰无重叠」（D1/D2）、「今日标线」（D4）、断点四档（D3）、焦点态 Tooltip（D5）、标尺标签互不遮挡（D6）、skip link 焦点（D7）。

## 1. 环境与溯源锚定（先核指纹再构建）

- gz HEAD `8cb780eab9f1932a6424d27e9f511d0ea3baf770`（wt/t_257f6226 工作区 git 干净，无未跟踪文件）。
- 共享文件逐一核对（gz HEAD vs 父工作区 t_a9174699 / t_3b05dcd7）：`src/styles/base-v2.css`、`src/components/*`、`src/layouts/*`、`src/pages/{index,concert-tracker,password-generator}.astro`、`scripts/*.mjs`、`package.json`、`astro.config.mjs` **全部一致**（`git show HEAD:<f> | md5sum` 与工作区 md5 比对，0 处差异）。
- 构建/验收沙箱 `~/intranet-nav-ct-verify/`：按 gz HEAD 重新同步 `src/ scripts/ package.json astro.config.mjs`（原目录 base-v2.css md5 `9dbb1c13…` 为过时镜像，gz HEAD 为 `6f81e691…`），再叠加被验新增文件，`pnpm install` 补齐 `vis-data@8.0.6` 与 `moment@2.31.0`（仅沙箱，不改仓库）。
- 被验新增文件指纹（md5）：

| 文件 | md5 |
|---|---|
| `src/pages/all-artists.astro` | `386952730bbb4092562970136da500f4` |
| `src/scripts/concert-tracker/lanes.mjs` | `2cde5d4597a08d6803444f73098aa96a` |
| `src/scripts/concert-tracker/all-artists-page.mjs` | `caa42add37a374ec0249a9744ea2715a` |
| `src/scripts/concert-tracker/stream.mjs` | `d1227903de2812988b8a7c78e02e247e` |
| `src/scripts/concert-tracker/filter-state.mjs` | `5bb8e34c81a77c896523b87da34e14db` |
| `src/scripts/concert-tracker/events.mjs` | `fcbcb82ef1692f86d710c6ab49ab2602` |
| `src/scripts/concert-tracker/sample-events.mjs` | `ab3d75d273d7c5fdd53f21add8950fef` |
| `src/styles/concert-tracker/all-artists.css` | `10ead82dca6c62086371d3b77ba02938` |
| `dist/all-artists/index.html`（构建产物） | `cef0f4de8feec24bb510eaff68f45d59` |
| `dist/_astro/all-artists.Clc5upBF.css` | `21d223d57b5234c3c9b855f792c3f0f3` |

`events.mjs` / `sample-events.mjs` 与父任务交付 md5 一致，溯源未漂移。

## 2. 产物合规（P 闸，全 PASS）

| # | 判据 | 实测（查询口径） | 判定 |
|---|---|---|---|
| P1 | 构建 | `npm run build` rc=0，`4 page(s) built`，生成 `dist/all-artists/index.html`（49373B） | PASS |
| P2 | 产物门禁 | `npm run check:dist` → 干净：13 文件（4 HTML / 4 CSS / 5 JS），核心 gzip **172.3KB** ≤ 200KB，无内联、无外链、JS 无网络 | PASS |
| P3 | 零内联 | `grep -cE '<script[^>]*>[^<]'`、`<style`、`\son[a-z]+=`、`javascript:`、`style="` 于 `dist/all-artists/index.html` 均 = **0** | PASS |
| P4 | 零外链 | `grep -oE '(src|href)="https?://[^"]*"'` = 0；CSS `url()/@import` 由 check:dist 覆盖 | PASS |
| P5 | CSP | 静态预览无 CSP 头（生产 nginx 下发）；页面未新增内联脚本/样式/内联事件 → 不破坏 `style-src 'self'` 严格策略（见 U2） | PASS（口径内） |
| P6 | 样式作用域 | `base-v2.css` 与 gz HEAD 逐字节同；仅新增 `all-artists.css`（`html:has(.all-artists-page)` 落根） | PASS |

## 3. 功能验收（A 组）

| # | 判据 | 实测（查询口径：浏览器探针） | 判定 |
|---|---|---|---|
| A1 | 页面可达 | `/all-artists/` 200 text/html，title「演唱会行程 · 全部艺人总时间线」 | PASS |
| A2 | 11 泳道 | `.aa-lane` = 11；行高 48px；`.aa-lane-name` = 11 | PASS |
| A3 | 84 节点 | `.aa-node` = 84；各泳道场次与左列 `· n` 合计 84 | PASS |
| A4 | 节点尺寸 | 宽 10–12px（`.aa-node--double` 12px） | PASS |
| A5 | **节点无重叠** | 同泳道两两 rect 相交检测：1440 档 **2 对相交**（1 同日、1 相邻日），详见 D1/D2 | **FAIL** |
| A6 | 左列固定 | `.aa-lane-left` `position:sticky`、`left:0`，横向滚动后 left 恒 0（实测 144px 宽） | PASS |
| A7 | 跨年月刻度 | 标尺标签 `2026.12 / 2027.01 / 2027.02 / 2027.03 / 2027.04 / 2027.05` 连续 6 个 | PASS |
| A8 | **今日标线** | `.aa-ruler-today` 高 **0**、宽 0；仅 chip「今日」+ 12×2px 橙条；泳道体 528px 内无今日竖线；`.aa-node--today` 规则存在但 0 节点带该 class | **FAIL**（D4） |
| A9 | Hover Tooltip | mouseenter 后 120ms 弹出 `.aa-tip`，4 段内容 = 艺人名 \| YYYY.MM.DD \| 城市 · 场馆 \| 状态；`pointer-events:none`；Esc 关闭 | PASS |
| A10 | 点击联动 | 节点 click → `aa:locate-event`（detail.eventId）→ 目标行加 `aa-row--locate` + `history.replaceState` `#ev:…`；1.6s 后移除 | PASS |
| A11 | hash 深链 | 打开 `#ev:a01:2026-12-20:01` → `已深链到 …`，目标行高亮 | PASS |
| A12 | 图例 5 chip | `×39 / ×14 / ×14 / ×7 / ×10`，合计 84；`aria-pressed`；默认关「已结束」 | PASS |
| A13 | 图例双向筛选 | 关「已开售」→ 39 节点 `.aa-node--off` + 39 行 `.aa-row--folded`；再开 → 0；开「已结束」→ 0/0 | PASS |
| A14 | 日程流正序 | 84 行日期升序（逐对比较 0 逆序），月份 `2026-12 → 2027-05` 升序 | PASS |
| A15 | 月份吸顶 | `.aa-month-head` `position:sticky`、`top:44px` | PASS |
| A16 | 撞期/连场 | 撞期菱形 10 枚、连场琥珀杠 67 枚；月份标题含「撞期 ×n · 连场 ×n」 | PASS |
| A17 | 单艺人聚焦 | 点左列艺人名 → 该行 `.aa-lane--focus`（1）+ 其余 `.aa-lane--dim`（10，opacity .4）；再点恢复 | PASS |
| A18 | 平滑滚动 | headless 下 smooth 不产生动画（见 U1）；同一行 `scrollIntoView({behavior:'auto'})` 从 y=259 → 2091；reduced-motion 下点击即时到位（y 0→1113，行进入视口，动画 `none`） | PASS（逻辑）/ 动画见 U1 |

## 4. 响应式 / 可访问性 / 隐私 / 回归

| # | 判据 | 实测 | 判定 |
|---|---|---|---|
| R1 | 无横向溢出 | 1920/1440/1024/640/390/375/320 七档 `documentElement.scrollWidth ≤ innerWidth` 全成立 | PASS |
| R2 | **断点四档** | 1920/1440/1024 视口实测均 `leftW=144, ppd=2.0, rulerH=40`（= 640–1023 档）；CSS matchMedia 却报 `>=1600 / 1024–1599`。390/375/320 → 96/1.4/36 正确 | **FAIL**（D3） |
| R3 | 键盘 | 节点 `<button>` tabIndex=0；←→/↑↓ 同泳道移动；Home/End；focus-visible `2px solid var(--accent)`；Esc 关 tooltip | PASS |
| R4 | **焦点 Tooltip** | 真实 focus / FocusEvent 后 `.aa-tip` = 0（hover 正常）；无 console 错误 | **FAIL**（D5） |
| R5 | 语义 | 泳道行 `role=listitem`；日程流 `role=table`；今日 `role=img` + `aria-label=今日` | PASS |
| R6 | skip link | `.aa-skip` → `#aa-stream` 存在且可聚焦；点击后焦点落 **BODY**（目标无 `tabindex="-1"`） | **FAIL（低）**（D7） |
| S1 | 隐私扫描 | 产物密钥/token/密码/Authorization 模式 0 命中；内网 IP（显式网段 RFC1918/CGNAT/ULA）0 命中；无邮箱/手机/身份证模式 | PASS |
| V1 | 旧工具回归 | `/`、`/concert-tracker/`、`/password-generator/` 均 200 | PASS |
| V2 | 单元测试 | `node --test` → **107/107 pass**（含 lanes/stream/events 契约/既有图表与视觉回归） | PASS |

## 5. 问题清单（按严重程度排序）

### D1 ·【高】同日多场节点完全重叠，第二个不可达
- **现象**：`ev:a04:2027-05-08:01` 与 `ev:a04:2027-05-08:02` 两节点 rect 完全相同（dx=0，12×12）。后一个被完全遮挡：无法 hover 出 Tooltip、无法鼠标点击、键盘 Tab 也停在同一视觉位置。
- **期望**：design §3.3「同日≥2 场用 12px twin 节点并按出现序水平紧凑 3px」；父任务验收「84 场节点清晰可辨、无重叠堆叠」。
- **复现**：1440px 打开 `/all-artists/` → 第 04 条泳道 → 2027-05 段 → 同日 2 场只见 1 个方块。
- **证据**：重叠探针 `sameDayPairs=1`（examples: a04 2027-05-08 两 id，dx=0）；截图 `qa-timeline-shots/02-1440-overlap.png`。
- **代码位置**：`lanes.mjs:281-299` —— `x = monthX + dayIndex*ppd`，同日无水平偏移；`y` 仅按 `index` 分排。

### D2 ·【中】相邻日期节点几何相交
- **现象**：`ev:a01:2027-02-13:01` 与 `ev:a01:2027-02-15:01` dx=4px（节点 10px 宽），相交 6px。
- **根因**：节点按日历日线性定位，`ppd` 最大 3.2 < 节点宽 10px → 同日/近几日必然相交；派单要求的「贪心横向避让」在 t_3b05dcd7 纯函数版存在，t_a9174699 最终版 `lanes.mjs` 已无该逻辑（也无几何单测，故 107 项测试全绿仍未捕获）。
- **复现**：1440px → 01 号泳道 2027-02 段。
- **证据**：`adjacentDayPairs=1`；截图 `02-1440-overlap.png`。

### D3 ·【中】断点四档解析错误：1920/1440/1024 全部落到 640–1023 档
- **现象**：`leftW=144 / ppd=2.0 / rulerH=40`（应为 1920→200/3.2/48，1440/1024→176/2.6/44）。
- **根因**：`lanes.mjs:53-54` 以 `host.parentElement`（`.aa-lanes-scroll`，被内容撑到约 438px）的 `clientWidth` 作为档位依据，而非视口宽度；`tierOf()` 本身正确。
- **证据**：七档视口探针表（§4 R2）。
- **影响**：大屏反而更拥挤，与 design §5 不符。

### D4 ·【中】今日标线缺失（无贯穿泳道的垂直虚线；今日节点无橙环）
- **现象**：只有标尺里的「今日」chip + 12×2px 橙条；`.aa-ruler-today` 高 0；泳道区内无任何今日竖线；`.aa-node--today` CSS 规则是死代码。
- **期望**：design §2.1「橙色虚线 1px + 顶部芯片标签」；父任务「刻度线贯穿下方所有艺人泳道」；任务 body「今日标线位置准确」。
- **证据**：`todayHeight=0, lanesBodyH=528`；类名枚举无 today 节点；源码注释写「今日线（标尺 + 泳道共用一条竖线位置）」但只绘制了标尺部分。

### D5 ·【低】键盘 focus 不弹 Tooltip
- **现象**：真实 `focus()` 与 `dispatchEvent(FocusEvent('focus'))` 后 `.aa-tip` 均不存在；同样节点 mouseenter 可正常弹出。无 console 错误。
- **期望**：design §3.4「悬停/焦点任意节点触发」；§6 键盘可访问。
- **证据**：`FOCUS_TIP tipCount=0` vs `HOVER_EVENT_TEST tipCount=1`。

### D6 ·【低】标尺月份标签在 ppd=2.0 时互相重叠
- **现象**：`2027.02` 与 `2027.03` 标签盒相交（1440 实测 1 对）。
- **证据**：`monthLabelOverlaps=1`；截图 `01-1440-full.png`。

### D7 ·【低】skip link 点击后焦点不落到目标
- **现象**：`跳至日程流` 指向 `#aa-stream`，但 `#aa-stream` 无 `tabindex="-1"`，点击后 `document.activeElement` 为 BODY，键盘用户继续 Tab 从文首开始。
- **证据**：`SKIP_LINK {focused:true, afterClickActive:"BODY"}`。

## 6. 未验证项（明确标注，不计入缺陷）

- **U1 平滑滚动动画**：headless Chrome 中 `behavior:'smooth'` 不产生动画（scrollY 不变），而同目标 `behavior:'auto'` 正常位移，reduced-motion 分支实测即时到位。定位逻辑已验证，动画观感需生产浏览器人工确认。
- **U2 生产 CSP 响应头**：静态预览不下发 CSP，生产 nginx 配置不在本机；只验证页面未新增会违反严格 CSP 的内容。
- **U3 真实触控 / hover:none / 44px 命中域**：headless 无法真机触控（CSS 中 `.aa-node::before` 命中域规则存在，未实测）。
- **U4 真实 DB 数据的极端密度**：仅 84 场样例数据验证。

## 7. 合并风险（hotspot）

`src/scripts/concert-tracker/lanes.mjs` 与 `src/styles/concert-tracker/all-artists.css` 被 **t_3b05dcd7** 与 **t_a9174699** 双双新增且互不兼容：
- t_3b05dcd7 的 `concert-timeline.astro` 依赖 `LANE_HEIGHT` 等导出，而 t_a9174699 的 `lanes.mjs` 无该导出；
- 两页同仓构建实测报 `[MISSING_EXPORT] "LANE_HEIGHT" is not exported by "lanes.mjs"`；
- 两个分支对 `all-artists.css` 的版本也不同（`aca4b142…` vs `10ead82d…`）。

合入前需二选一（建议以 t_a9174699 最终页为准并删除 t_3b05dcd7 页面）或做接口合并，否则构建失败。

## 8. 证据路径

- 本报告：`/Users/fergus/workspace/concert-tracker/qa-timeline-acceptance-report.md`
- 验收清单：`/Users/fergus/workspace/concert-tracker/qa-timeline-acceptance-checklist.md`
- 截图：`/Users/fergus/workspace/concert-tracker/qa-timeline-shots/01-1440-full.png`、`02-1440-overlap.png`、`03-1440-stream.png`、`04-390-stream.png`
- 构建/测试/探针原始输出：本轮 qa 会话终端记录（见 §2–§4 各表「实测」列）

## 9. 放行判定

- **不放行（打回）**。D1 必须先修（同日多场节点不可达，属功能缺陷）；D2/D3/D4 需修；D5/D6/D7 可随后修。
- 修复后请复测：重叠探针（同日/相邻日相交对数应为 0）、四档断点（1920/1440/1024/640/390 的 leftW/ppd/rulerH）、今日竖线与节点橙环、focus Tooltip、标尺标签不重叠、skip link 焦点。
- qa 本轮零代码改动，未触碰仓库与线上；沙箱 `~/intranet-nav-ct-verify` 的依赖与 `dist/` 为验收临时产物。
