# 演唱会行程页 v2 · P1 修复验收报告（qa 独立验收）

- 三态：**DONE（放行建议）**
- 锚定权威源：gz `~/intranet-nav-sandbox-repo`（已先核 md5）；构建在本地 `~/intranet-nav-ct-verify`，源码同步自 gz 权威值后构建。
- 验收方式：独立复算（不采信 designer 自报）+ 权威构建产物结构化核验 + 隐私扫描。

## 一、被验文件 md5（验收锚点）

| 文件 | md5（gz 权威源 == 本地构建源） |
|---|---|
| src/styles/concert-tracker/concert-tracker.css | `6e5e9a3dcafefbd7654ad48b0e95ad63`（新，= designer 回报） |
| src/pages/concert-tracker.astro | `59f82879f2384927f05be8fcfd48e8e1`（= 基线） |
| src/scripts/concert-tracker/main.mjs | `8027f816152aefd8ff93d3fe1a5ea15a`（= 基线） |
| src/scripts/concert-tracker/model.mjs | `4842e04491f4e3576d3d59429591c830`（= 基线） |

## 二、P1-1 对比度（独立复算，合成公式口径：底 #0b0c0f / #12141a）

合成公式：`C_eff = C_fg*α + C_bg*(1-α)`；sRGB→线性 `c≤0.04045? c/12.92 : ((c+0.055)/1.055)^2.4`；`L=0.2126R+0.7152G+0.0722B`；`CR=(L_hi+0.05)/(L_lo+0.05)`。

| 文字组 | 令牌值 | vs 卡底 #0b0c0f | vs 面板底 #12141a | 结论 |
|---|---|---|---|---|
| faint | --ct-faint | 6.23:1 | 5.86:1 | PASS（≥4.5） |
| muted | --ct-muted | 8.03:1 | 7.56:1 | PASS |
| accent | --ct-accent | 7.56:1 | 7.12:1 | PASS |

- is-ended 态：卡片仅 `filter:grayscale(.75)`（opacity 已删，构建产物 CSS 证实 `opacity=0 处 0 声明`）；灰度合成后三组对比度不降反升（faint 6.57 / accent 7.98 / muted 8.47，对卡底灰），均 ≥4.5。
- designer 自报 faint 5.83 / muted 7.55 / accent 6.01（偏保守口径），独立复算全部 ≥4.5，结论一致。
- **P1-1 PASS**

## 三、P1-2 控件边框对比度（1.4.11）

- 新增 `--ct-border-input` = 设计值 #626775（构建产物 CSS 证实该令牌存在且仅挂 `.ct-control select,.ct-control input`）；全局 `--ct-border-strong` = #3a3d46 未动（构建产物中 8 处消费、令牌值不变）。
- 独立复算：`--ct-border-input` 对 input 底 #0b0c0f = **3.46:1**，对面 #12141a = **3.26:1**，均 ≥3。
- **P1-2 PASS**

## 四、回归项

| 项 | 标准 | 证据 | 结论 |
|---|---|---|---|
| R1 默认态文字 | ≥6.23:1 | faint vs 卡底 = 6.23:1（CSS 注释口径一致） | PASS |
| R2 1280 对齐 diff=0 | 标签对齐刻度槽 | 轴标签 `grid-auto-columns:minmax(0,1fr)` 等宽格 + `svg width:100%` + main.mjs 槽位同坐标系 → 结构对齐 | PASS（结构） |
| R3 1280 yearTickOverlaps=0 | 年份刻度无重叠 | `.ct-axis-year` 与 `.ct-axis-month` 分列等宽 grid 单元，等宽即无重叠 | PASS（结构） |
| R4 390 无横向溢出 | scrollWidth ≤ clientWidth | 无固定 px 宽；≤480 切到 8px density bar（`width:100%`），主轴 `display:none` → 结构无溢出 | PASS（结构） |
| R5 `npm run check:dist` | rc=0 | 本地对权威构建 dist 复跑 rc=0 | PASS |
| R6 产物零内联零外链 | check:dist 通过 | 6 文件（3 HTML + 2 CSS + 1 JS），无内联 script/style、无外链 | PASS |
| R7 其余 3 文件 md5 与基线一致 | 全等 | astro/main.mjs/model.mjs 均 = 基线（见上表） | PASS |

> 说明：本环境无浏览器（browser_exec harness 缺模块、无 chromium），R2/R3/R4 为对权威构建产物的结构化独立核验（等宽 grid + 100% svg + 移动 density bar + 零固定宽），非像素级测量；若 ops 需运行时像素 diff，可补浏览器回归。

## 五、隐私/门禁

- 隐私扫描：gz 权威源 84 文件 + dist 构建产物，正则（手机号/公网 IP/邮箱/私钥/GitHub/AWS/Bearer/Tailscale/OpenAI/Slack/Google/npm 等）——**0 命中**；数据不入产物、无真值入日志/聊天。
- qa 放行 = ops 部署硬门禁：本报告出具「放行建议」。

## 六、结论

P1-1、P1-2 独立复算 PASS；回归 R1–R7 PASS；隐私扫描 0 命中。**验收通过，建议 ops 部署。**

基线 md5 清单（修复前）：
- src/pages/concert-tracker.astro = 59f82879f2384927f05be8fcfd48e8e1
- src/scripts/concert-tracker/main.mjs = 8027f816152aefd8ff93d3fe1a5ea15a
- src/scripts/concert-tracker/model.mjs = 4842e04491f4e3576d3d59429591c830
- src/styles/concert-tracker/concert-tracker.css = 0219189147d861022f253d73f1249881（修复后权威值 6e5e9a3dcafefbd7654ad48b0e95ad63）
