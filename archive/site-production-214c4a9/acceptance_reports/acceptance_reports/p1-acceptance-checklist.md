# 演唱会行程页 v2 · P1 修复验收清单（qa 只读准备稿）

- 状态：PREPARE-DONE（只读准备，未执行验收；等 designer 回报新 CSS md5 后执行）
- 锚定基线：gz `~/intranet-nav-sandbox-repo`（非 git 仓），验收以 gz 当前线上文件为准，不使用 workspace/live 镜像。

## 一、修复前基线（gz 当前，仅记录哈希/时间/大小，不记录内容）

| 文件 | md5 | mtime (UTC+8) | size(bytes) |
|---|---|---|---|
| src/pages/concert-tracker.astro | 59f82879f2384927f05be8fcfd48e8e1 | 2026-12-19 00:13:28.038265884 +0800 | 4019 |
| src/scripts/concert-tracker/main.mjs | 8027f816152aefd8ff93d3fe1a5ea15a | 2026-12-19 00:13:28.411267898 +0800 | 24534 |
| src/scripts/concert-tracker/model.mjs | 4842e04491f4e3576d3d59429591c830 | 2026-12-19 00:13:28.764269804 +0800 | 10334 |
| src/styles/concert-tracker/concert-tracker.css | 0219189147d861022f253d73f1249881 | 2026-12-19 00:13:29.144271855 +0800 | 22675 |

- CSS 为唯一写主；修复后 designer 回报新 md5，验收时以 gz 当前 CSS 文件为准。
- 其余 3 个文件 md5 必须与基线一致（不一致须先查明原因）。

## 二、P1-1 验收：`.ct-card.is-ended` 三组文字对比度 ≥4.5:1

- 目标：faint / accent / muted 三组文字在 `.ct-card.is-ended` 态相对其所在底色对比度 ≥4.5:1。
- 底色口径：`.ct-card.is-ended` 底色 `#0b0c0f`；相邻/默认态参考底 `#12141a`。两者均须列明。
- 复算 opacity 合成公式（若元素带 alpha）：
  - 各通道：`C_eff = C_fg * α + C_bg * (1 - α)`，α∈[0,1]，r/g/b 取 0–1。
  - sRGB→线性：分量 `c ≤ 0.04045` 取 `c_lin = c/12.92`，否则 `c_lin = ((c+0.055)/1.055)^2.4`。
  - 相对亮度：`L = 0.2126·R_lin + 0.7152·G_lin + 0.0722·B_lin`。
  - 对比度：`CR = (L_light + 0.05) / (L_dark + 0.05)`，L_light 取两者较大。
- 判定：CR ≥ 4.5 通过；< 4.5 不通过。
- 证据：截图 + 计算记录。

## 三、P1-2 验收：select/input 边框对比度 ≥3:1（1.4.11）

- select 与 input 在默认态与 is-ended 态下边框相对相邻底色对比度 ≥3:1。
- 全局令牌 `--ct-border-strong` 不得被本次修复改值；验收时 diff 确认该令牌保持不变，仅消费侧调整灰阶/透明度。
- 证据：devtools 取 computed border-color + 合成后对比度计算式与结果。

## 四、回归项

| # | 项 | 通过标准 | 证据 |
|---|---|---|---|
| R1 | 默认态文字对比度 | ≥6.23:1 | 计算记录 |
| R2 | 1280 布局对齐 | 对齐 diff = 0 | 截图/像素 diff |
| R3 | 1280 yearTickOverlaps | = 0 | 脚本/断言 |
| R4 | 390 横向溢出 | 无横向溢出（scrollWidth ≤ clientWidth） | 移动端截图/断言 |
| R5 | `npm run check:dist` | rc = 0 | 命令返回码 |
| R6 | 产物零内联零外链 | check:dist 通过即零内联零外链 | 命令输出 |
| R7 | 其余 3 文件 md5 与基线一致 | 全等 | md5 比对 |

## 五、隐私/门禁

- 数据不入产物：构建产物不含行程数据/真值。
- 真值不入日志/聊天：隐私项仅记录文件名/类型/次数/行号。
- qa 放行是 ops 部署的硬门禁：qa 未出具「通过」前，ops 不得部署。

## 六、执行信号

- 准备态：PREPARE-DONE（三态 + 绝对路径 + size/sha256 + 基线 md5 清单）。
- 验收态：等 designer 回报新 CSS md5 后，qa 执行验收并回三态 + 证据路径。

## 附：基线 md5 清单（哈希）

- src/pages/concert-tracker.astro = 59f82879f2384927f05be8fcfd48e8e1
- src/scripts/concert-tracker/main.mjs = 8027f816152aefd8ff93d3fe1a5ea15a
- src/scripts/concert-tracker/model.mjs = 4842e04491f4e3576d3d59429591c830
- src/styles/concert-tracker/concert-tracker.css = 0219189147d861022f253d73f1249881
