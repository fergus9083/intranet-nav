# impeccable 六步正式执行记录 — 统一页脚规范 v1.0

任务：t_671c12d9 ｜ 模式：**Operate / Read**（页脚是元数据，不是营销面）｜ 目标物：`design/footer-mock*.html` + `design/footer.css`
视觉权威：负责人明确指定的「编辑索引」语言（近黑 #0B0C0F + 米白 #F2F0EA + 电光橙 #FF7A45 + 系统字体 + 克制分割线）。

## 0. context（每会话一次）

命令：`impeccable context --target design/footer-mock.html`，rc=0，原始输出存 `design/impeccable-context.txt`。
输出要点（原文摘录）：
```
NO_PRODUCT_MD: No PRODUCT.md or visual authority found ... label explicit-brief assumptions if no answer mechanism exists
RESOLVED_CONTEXT: {"targetPath":"design/footer-mock.html","targetExists":true,...,"hasVisualImplementation":false}
MANUAL_DETECTOR_REQUIRED: ... run impeccable detect --json --changed once (without git, pass changed files instead of --changed).
```
处置：按 skill 规则，视觉权威来自 SOUL.md + 任务书（显式 brief），不做 `init`（本单是既有站点的 scoped 规范，不新建品牌）；detect 在下方第 6 步以「显式文件列表 + 临时 git 快照 `--changed`」双路执行。

## 1. typeset（排版）

- 基线实测（1440×900）：页脚 `font-size:13px`、`line-height:20.8px`（=1.6）；375×812：`12px`；`document.scrollWidth == innerWidth`（1440/375 均无横向溢出）。
- CJK 规则：所有标签 `letter-spacing:0`（汉字自带全角侧边距，禁止负字距）；时间戳用系统等宽字体栈 + `font-variant-numeric:tabular-nums`，避免 `：`/`-`/数字跳动。
- 分隔符 `·` 与标签/值之间用 `0.8em` 外边距，不用空格硬拼；移动端 `display:none` 隐藏分隔符，改 6px 网格行距。
- 字段顺序固定：`最后更新：…（上海） · 下次预计更新：… · 负责人：…`；失败态在「最后更新」之后插入 `更新失败：<原因>`。
- 判定：功能文本 ≥12px（检测下限安全），无 kicker-above-heading（页脚无标题层级）。

## 2. colorize（色彩与对比度）

实测（`wcag_contrast.py`，前景/背景，桌面渲染同值）：

| 用途 | 色值 | 对比度 | 判定 |
|---|---|---|---|
| 主文本/值 | `#F2F0EA` on `#0B0C0F` | 17.16:1 | AAA |
| 标签/次要 | `#A8A6A0` on `#0B0C0F` | 8.03:1 | AAA |
| 分隔符 | `#9A9890` on `#0B0C0F` | 6.77:1 | AA |
| 电光橙（仅成功态主标签） | `#FF7A45` on `#0B0C0F` | 7.56:1 | AAA |
| 失败红 | `#FF6B57` on `#0B0C0F` | 6.98:1 | AA |
| 分割线（非文本装饰） | `#2A2B2E` on `#0B0C0F` | 1.38:1 | 仅作 1px hairline，不作字形 |

- 旧基线：现网页脚实测 `rgb(139,139,136)` = `#8B8B88`，on `#050506` 为 5.96:1（AA）。vision 主观判为「很暗、难读」，但实测已过 AA；以实测为准，新方案仍把标签提到 8.03 以增强可读性。
- 失败态颜色语义：红色只属于「更新失败：<原因>」；不做纯颜色区分，同时有中文文字标签。

## 3. quieter / bolder（强度取舍）

- 取 **quieter**（克制）。理由：页脚是 Operate/Read 型元数据，视觉质量集中在页面主体；按实测墨量，页脚仅 13px × 单行，若加徽章/ glow/大写宽字距会在底部形成第二视觉重心。
- 反 slop 扫描（逐项定位，非空口）：紫色渐变=无；glow/bloom=无；渐变文字=无；emoji 图标=无；"New ✨" 式徽章=无；大写宽距标签=无；玻璃态/装饰模糊=无；不等间距=无（统一 0.8em / 6px / 18–28px）。
- 动效：无。元数据不需要动画，且减少 motion 依赖。

## 4. normalize（令牌与间距归一）

- 全部颜色/字体走 `var(--token)`，组件内零裸色值；token 使用计数：`footer-bg:1, footer-text:2, footer-muted:5, footer-dim:1, footer-line:2, footer-accent:1, footer-danger:1, font-sans:1, font-mono:1` —— **无死令牌**。
- 间距只用两档：桌面 `padding:18px 0 28px` + `margin-top:64px`；移动 `16px 0 24px` + 行网格 `gap:6px`；分隔线固定 1px。
- CSP 卫生：`grep -nE '<style|style=|<script|https?://|@import|cdn|googleapis'` → 无匹配（零内联、零外链、同源单 CSS）。

## 5. polish（终检，发现并修复一处真实缺陷）

- **vision 实测缺陷**：初版失败态里 `最后更新：` 用橙色 `#FF7A45`、失败文案用红色 `#FF6B57`，两种暖色相邻，vision 判定「成功时间戳看起来和错误关联」。DOM 实测确认两值确实接近（rgb 255,122,69 vs 255,107,87）。
- **修复**：新增 `.site-footer--failed .f-label--primary{color:var(--footer-muted)}` 并在失败态 `<footer>` 加 `site-footer--failed`，使失败态只有失败信息是暖色。
- **复验**：重渲染 + 重 vision → 红色精确为 `更新失败：数据源 401，未刷新`；`最后更新：` 为 muted，时间戳 `#F2F0EA` 保留；结论「none visible」缺陷。
- 另一处判读校正：vision 说桌面页脚「不贴底、下方约 30px 空白」；实测 `footerBottom=900=innerHeight`、`docH=900`，页脚元素盒确实贴页面底，30px 是内部 `padding-bottom:28px`，符合「位置=页面最底部」，不是缺陷。

## 6. audit（0–4 × 5 维 = 19/20，换算 95/100）

| 维度 | 分 | 依据 |
|---|---|---|
| 可访问性 | 4 | 语义 `<footer aria-label>`、`<time datetime>`、≥12px、全文本 AA+、分隔符 `aria-hidden`、失败有文字标签非纯色 |
| 性能 | 4 | 单同源 CSS、零 JS、零外部请求、无字体下载 |
| 主题化 | 4 | 全令牌化、dark-first、失败态独立作用域、成功/失败/未排期三态齐 |
| 响应式 | 4 | 1440/375 实测无溢出，移动端三行网格、分隔符隐藏 |
| 实现完整性 | 3 | 样稿与规范覆盖三态；生产接入（真实配置回写）由 frontend 卡 t_41846515 承担，本单不实现 |

**总分 19/20（×5 = 95/100）；扣分点为下游实现未完成，非样稿缺陷。**

### detect 原始输出（清零）

```
$ impeccable detect --json design/footer-mock.html design/footer-mock-failure.html design/footer-mock-noschedule.html design/footer.css
rc=0
[]
```
```
$ impeccable detect --json --changed   # 临时 git 快照 reports/detect-snapshot
rc=0
[]
```
检测器有效性反证（canary）：`reports/canary/bad-probe.html` 注入 `style="font-size:9px;color:#777"` + emoji → `rc=2`，返回 `low-contrast`、`undersized-ui-text` 等发现，证明检测器可触发、上面的 `[]` 不是「检测器失灵」。原始输出：`reports/detect-explicit.json`、`reports/detect-changed.json`、`reports/detect-canary.json`。

> 说明：`--changed` 在临时快照中只覆盖当次改动文件（footer.css 追加换行）；完整 4 文件由显式列表扫描覆盖。两路均 rc=0/[]，合并即「detect 问题清零」。
