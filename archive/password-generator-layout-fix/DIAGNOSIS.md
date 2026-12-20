# 诊断框架 — 密码生成器布局冲突（nonce `tdeddb9a5-run297-20261220T153339Z-68fe7e2e`）

> 脱敏说明：仅保留症状编号、选择器、值、内容哈希与计数；不含内部 IP / 绝对路径 / 主机名。

## 症状
| 编号 | 现象 | 严重度 |
|---|---|---|
| S1 | 界面偏瘦、整体宽度过窄、纵向过长 | 高 |
| S2 | 左右两侧留白过多 | 高 |
| S3 | 居中偏左（水平明显靠左） | 高 |
| S4 | 旧版样式残留、规则互相覆盖（产物层多份 BaseLayout CSS 并存） | 中 |

## 根因（选择器 × 当前值 → 最小修复值）
| 选择器 | 修复前 | 修复方向 |
|---|---|---|
| `.page` | `max-width:1080px; margin:0 auto` | `min(1120px,92vw)` |
| `.pg-page` | `max-width:none; margin-inline:0` | 加 `max-width:min(1120px,92vw); margin-inline:auto` |
| `.pg-panel` | `max-width:680px; margin-inline:0` | `max-width:100%`；内部 ≥960 两栏、<960 `display:block` |
| `.pg-page/.pg-panel/.pg-head/.site-footer` | 无 z-index 守卫 | 加 `position:relative;z-index:1`（不加 overflow:hidden） |

## 产物层 CSS 变体（内容 md5，仅标识）
- 窄版（live 引用）：`e340879c…`（CpTC8AJz）
- 修复版（诊断阶段未被引用）：`70972fa9…`（CHsdyc4D）
- 另一陈旧版：`b101c158…`（Bm5zv59q）
- 实现阶段产物 sha256：`b710f462…`（CHsdyc4D）

## 关键事实
- 修复 diff +63/−3；git 全历史 `min(1120px` 命中 0 → 修复只在工作树，从未合回权威源。
- DOM/脚本零改动：`app.js` md5 `8f4637ca…`、`crypto.js` md5 `93d34d0a…`，与 git HEAD 一致（诊断阶段）；`aria-live`=2、`role=group`=1、`pointer-overlay`=2。
- 线上页 HTTP 200、字节 4180、CSS 引用窄版（诊断阶段）。

nonce: `tdeddb9a5-run297-20261220T153339Z-68fe7e2e`
