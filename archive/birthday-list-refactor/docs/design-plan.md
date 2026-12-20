# 生日提醒 · 列表页 — 视觉与结构重构设计规范 v1.0

> 文档类型：设计规范 / 令牌与组件落地清单（纯文档，零实现代码改动）
> 目标页面：`生日提醒 · 列表.html`（路由 `/birthday/`，Flask/Jinja 服务端模板渲染）
> 关联资源：`/birthday/static/style.css`、`/birthday/static/app.js`
> 基线环境：2560×1440（主）、1920×1080（次）、≤768px 窄屏（含 375px）
> 上游需求：`生日提醒界面重构任务.md`（任务单 t_b40e21a9）；本卡 t_f9adc202 为 designer 审计与令牌产出
> 下游消费：frontend 实施卡 t_93341338（等本规范落地后开始）

---

## 0. 权威源与证据（可追溯）

### 0.1 本次读取的源码（已拉到本工作区副本）

| 角色 | 权威路径（gz） | 本地副本 | md5 | 字节 |
|---|---|---|---|---|
| 目标主样式 | `<APP_ROOT>` | `birthday_src/static/style.css` | `c4fff67afcb108986f5e816c75f5a190` | 36232 |
| 目标交互脚本 | `<APP_ROOT>` | `birthday_src/static/app.js` | `c440e994600a5ac9cdea8aeeea771954` | 2069 |
| 列表模板 | `<APP_ROOT>` | `birthday_src/templates/index.html` | `a9328e4d39ea8d61592766746ee8de89` | 7956 |
| 基模板 | `<APP_ROOT>` | `birthday_src/templates/base.html` | — | 3059 |
| 列表行模板 | `<APP_ROOT>` | `birthday_src/templates/_person_row.html` | — | 3269 |
| 外层「编辑索引」页面令牌（concert-tracker v2） | `<APP_ROOT>` | `outer_src/concert-tracker.css` | `6e5e9a3dcafefbd7654ad48b0e95ad63` | 22852 |
| 外层全站页头组件 | `<APP_ROOT>` | `outer_src/SiteHeader.astro` | — | 445 |

线上实测：`http://<INTRANET_HOST>/birthday/` → HTTP 200；`/birthday/static/style.css` → HTTP 200 / 36232 字节（与 gz 源字节一致）。

### 0.2 真实浏览器渲染证据（非仅审代码）

浏览器实测（Chrome CDP，页面标题「生日提醒 · 列表」）：

| 视口 | 测点 | 实测值 | 结论 |
|---|---|---|---|
| 2560×1440 | 搜索框 / 排序 / 分组 / 复选框 / 应用按钮 `getBoundingClientRect().cy` | 全部 `319`，高度均 `44px` | 中轴线共线 ✅ |
| 1440×900 | 同上（截图 `shot_birthday_1440.png`） | 控件中心约 y=281.5，标签共享基线 | 共线 ✅ |
| 1440×900 | `document.body.scrollWidth` vs `innerWidth` | 1440 / 1440 | 无横向滚动 ✅ |
| 375×812（截图 `shot_birthday_375.png`） | `scrollWidth / innerWidth / documentElement.scrollWidth` | 375 / 375 / 375 | 无横向滚动 ✅ |
| 375×812 | 工具栏换行 | 搜索/排序/分组全宽堆叠；复选框与应用同排（cy 均 550） | 折行后仍等高对齐 ✅ |
| 375×812 | FAB vs 底部「全部记录 · 0」行 | FAB 位于 x=307,y=740,w=52,h=52，压住右侧 meta 文字 | **需修**（见 §10） |

截图落盘：
- `shot_birthday_1440.png`（58264 字节）
- `shot_birthday_375.png`（38668 字节）

### 0.3 对比度实测（WCAG，按 §2 令牌计算）

| 前景 / 背景 | 比值 | 等级 |
|---|---|---|
| `#F2F0EA` text / `#0B0C0F` bg | 17.16:1 | AAA |
| `#F2F0EA` text / `#12141A` panel | 16.15:1 | AAA |
| `#A8A6A0` muted / bg | 8.03:1 | AAA |
| `#A8A6A0` muted / panel | 7.56:1 | AAA |
| `#8A929E` faint / bg | 6.23:1 | AA |
| `#8A929E` faint / panel | 5.86:1 | AA |
| `#FF7A45` accent / bg | 7.56:1 | AAA |
| `#FF7A45` accent / panel | 7.12:1 | AAA |
| `#0B0C0F` accent-ink / `#FF7A45` accent | 7.56:1 | AAA |
| `#4ADE80` ok / bg | 11.22:1 | AAA |
| `#EAB308` warn / bg | 10.20:1 | AAA |
| `#F87171` danger / bg | 7.07:1 | AAA |
| `#626775` border-input / panel | 3.26:1 | UI 组件 ≥3:1 ✅ |

---

## 1. 审计结论（先说清楚现状，避免重复诊断）

### 1.1 已确认「已对齐」的部分（直接采用，不重做）

1. **风格语言已是「编辑索引」**：当前 `/birthday/static/style.css` 顶部令牌已经是 `--bg:#0B0C0F / --panel:#12141A / --text:#F2F0EA / --accent:#FF7A45 / --radius:0`，与外层 concert-tracker v2 的 `--ct-*` 同色同值。任务单中的 A1/A6「风格脱节」在**当前线上版本已基本消除**——无需再换配色。
   - 注意：`/var/www/html/assets/css/base.css`（旧导航页 `#0f1115`/`#5b9dff`）与 `src/styles/base-v2.css`（B 精密光栅 `#d6ff4b` 柠檬绿）属于**历史/其他作用域**，不是本页对齐目标。对齐目标是 `intranet-nav-sandbox-repo` 的编辑索引页头 + concert-tracker v2。
   - 两栈不同（Astro 构建产物 vs Flask 静态），无法物理共享同一个 CSS 文件；“对齐”的落地定义 = **名称相同 + 取值逐字节一致 + 本文件 §12 对照表受控**。
2. **顶栏结构已存在且正确**：`.site-header` / `.brand-mark` / `.brand-sub` / `.header-date` / `.header-nav` / `.is-active` / `.header-rule` 齐全；active 态为 accent 文字 + 下划线，与外层气质一致。
3. **按钮体系已收敛**：`.btn` / `.btn-primary` / `.btn-ghost` / `.btn-danger` / `.btn-danger-outline` / `.btn-sm` 共用 `min-height:44px`、`border-radius:0`、同一 padding 体系。
4. **B1 现象当前未复现**：三档视口实测控件共线（§0.2）。但**实现机制是脆弱的**（见 §1.2），本规范给出根治结构。
5. **列表行已是 grid**：`.person-row` 为 `88px minmax(0,1fr) auto` 三列，数值已 `tabular-nums`，行分隔为 1px 分割线，hover/focus-within 态齐全。

### 1.2 仍需修正的结构性问题（本规范的重点）

| 编号 | 现象 | 根因 | 本规范处理章节 |
|---|---|---|---|
| B1-root | 中轴线靠 `align-items:flex-end` + `min-height:44px` “碰巧”对齐 | `.field-label` 无固定行高（继承 1.6，实测 18px，跨字体/浏览器会变）；控件用 `min-height` 而非 `height`；`.field-check`/`.field-actions` 无 label 行，靠底边对齐兜底 | §3 双固定行结构 |
| B2 | `.toolbar-row` 用 flex + 各 `flex-basis`，列宽是“弹性凑出来”的 | 缺少显式列定义 | §4.1 工具栏栅格 |
| B7 | `.person-side` 内 pin/分组标签/操作按钮是 flex-wrap，字段多时列会漂移 | 没有固定槽位 | §4.2 列表行列网格 |
| B9 | 空状态 375px 下 `text-align:left`，视觉重心偏左；桌面居中样式与窄屏规则不一致 | 断点规则未统一 | §5.3 |
| B11 | 375px FAB 压住底部 meta 文字 | 页面未给固定定位按钮预留底部空间 | §10 |
| C-loading | 无加载态样式 | 规范缺失 | §5.4 |
| C-print | 无打印 / forced-colors 策略 | 规范缺失 | §8 |
| 排版 | 375px 页头 lead “为准。”两字孤立成行；1440px 内容列偏窄（x≈300–1124） | 无 `text-wrap:pretty` / 最大宽度节奏未统一 | §2.4 / §4.0 |

> 以上为“规范层待办”，不改动 `app.js` 的业务逻辑、name/id/class 钩子、GET 参数（`q`/`sort`/`group`/`pinned`）与路由。

---

## 2. 令牌表（首要产出，全部可直接落成 CSS 变量）

命名策略：**沿用外层现有变量名**（`--bg/--panel/--border/--text/--text-muted/--text-faint/--accent/--accent-ink/--radius/--font-sans/--font-mono/--tap`），只补齐外层有而本页缺的 `--border-strong`、`--border-input`，以及新增的尺度/几何令牌。作用域保持 `:root, .br-page`（本页独立静态文件，不污染外层）。

### 2.1 色彩（暗色方案为唯一方案，不提供浅色）

| 语义 | CSS 变量 | 值 | 用途 |
|---|---|---|---|
| 页面背景 | `--bg` | `#0B0C0F` | html/body、input 底、sticky 底 |
| 表面 | `--panel` | `#12141A` | toolbar / spotlight / 空状态 / 弹层 |
| 边框（默认） | `--border` | `#2A2C33` | 分割线、卡片描边 |
| 边框（强） | `--border-strong` | `#3A3D46` | 按钮描边、弹层描边 |
| 输入框边框 | `--border-input` | `#626775` | **仅 input/select** 使用（对 panel 3.26:1，满足 UI 3:1） |
| 主文字 | `--text` | `#F2F0EA` | 标题、正文、值 |
| 次文字 | `--text-muted` | `#A8A6A0` | lead、meta、次要按钮 |
| 弱文字 | `--text-faint` | `#8A929E` | field label、eyebrow 辅助、分隔点 |
| 强调（仅紧急/主操作） | `--accent` | `#FF7A45` | 主按钮、active 导航、今天徽标、焦点环、eyebrow |
| 强调油墨 | `--accent-ink` | `#0B0C0F` | accent 底上的文字 |
| 强调柔化 | `--accent-soft` | `rgba(255,122,69,0.12)` | 今天行背景 |
| 强调淡染 | `--accent-tint` | `rgba(255,122,69,0.10)` | 行 hover/focus-within |
| 成功 | `--ok` | `#4ADE80` | 成功 flash/status（不混用 accent） |
| 警告 | `--warn` | `#EAB308` | 农历夹逼、越界徽标、notice-warn |
| 警告淡染 | `--warn-tint` | `rgba(234,179,8,0.10)` | 警告底色 |
| 危险 | `--danger` | `#F87171` | 删除、notice-danger |
| 危险油墨 | `--danger-ink` | `#0B0C0F` | danger 底上的文字 |
| 危险淡染 | `--danger-tint` | `rgba(248,113,113,0.10)` | 危险 hover 底色 |

**语义色规则**：accent 只表达“紧急 + 主操作”，不表达“成功/普通信息”；状态永远“形状 + 文字”，颜色不可作为唯一区分（对齐 concert-tracker 的规则）。`color-scheme: dark` 必须保留，原生控件（日历/下拉箭头）跟随暗色。

### 2.2 字阶（系统字体，零外链）

| 令牌 | 值 | 用途 |
|---|---|---|
| `--font-sans` | `-apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Noto Sans CJK SC", "Microsoft YaHei", "Segoe UI", Arial, sans-serif` | 正文/标题/按钮 |
| `--font-mono` | `ui-monospace, "SFMono-Regular", "SF Mono", Menlo, Consolas, "Liberation Mono", monospace` | eyebrow、label、日期、计数、徽标、meta |
| `--fs-11` … `--fs-32` | 11 / 12 / 13 / 14 / 15 / 16 / 18 / 20 / 22 / 28 / 32 px | 阶梯（下表给出映射） |
| `--lh-tight` / `--lh-snug` / `--lh-normal` | 1.2 / 1.3 / 1.6 | 标题 / 名称 / 正文 |
| `--lh-label` | `16px`（固定） | field label 固定行高（B1 关键） |
| `--ls-wide` / `--ls-wider` / `--ls-mono` | 0.04em / 0.12em / 0.18em | 小字距 / label / eyebrow |

字阶映射：
- eyebrow / brand-sub / section-meta / field-label：`--fs-11` mono + `--ls-wider`
- header-date / group-tag / section-count / badge：`--fs-12` mono
- 按钮 / input / select / person-meta / check-label / page-lead：`--fs-13`（lead 可用 14）
- section-title / group-title / today-empty-title：`--fs-13` sans 600
- empty-title / spotlight-eyebrow / page-lead(宽屏)：`--fs-14~15`
- 正文 body：`--fs-16`，`--lh-normal`
- person-name：`--fs-18` 600 `--lh-snug`
- count-num：`--fs-20` mono 700
- spotlight-name：`--fs-22` 600
- page-title(≤720) / 外层标题档：`--fs-28`
- page-title(宽屏)：`--fs-32` 700 `--lh-tight`

### 2.3 间距（4 基数阶梯）

| 令牌 | 值 | 典型用途 |
|---|---|---|
| `--space-1` | 4px | meta 内 item 间距 |
| `--space-2` | 8px | btn gap、icon gap |
| `--space-3` | 12px | input/btn 横向内边距、紧凑栏 gap |
| `--space-4` | 16px | 页面左右 gutter、section-head gap |
| `--space-5` | 20px | 顶栏下间距 |
| `--space-6` | 24px | toolbar/page-head gap、group-block 上间距 |
| `--space-7` | 32px | 标题与工具栏间距 |
| `--space-8` | 40px | section 上间距 |
| `--space-9` | 48px | 页面底部留白 |

> 现状中 `6px`（field gap）、`10px`（header-nav gap / btn-add gap）、`14px`（toolbar gap/padding）等零散数值收敛到上表：6→4 或 8、10→8 或 12、14→12 或 16。同类关系只允许一个数值。

### 2.4 几何与控件

| 令牌 | 值 | 说明 |
|---|---|---|
| `--radius` | `0` | 编辑索引语言：控件/卡片/徽标/弹层一律直角，不引入圆角梯度 |
| `--border-w` | `1px` | 全站唯一描边宽度 |
| `--tap` | `44px` | **统一控件高度**（input/select/btn/check-label/icon-btn/小按钮 ≥720 均此值） |
| `--control-h` | `var(--tap)`（=44px） | B1 固定高度令牌（见 §3） |
| `--field-label-h` | `16px` | B1 固定 label 行高令牌 |
| `--field-gap` | `4px` | label 行与控件行的固定间距 |
| `--fab-size` | `52px` | 仅窄屏 FAB 边长 |
| `--page-max` | `880px` | 内容列最大宽度（整列 `margin-inline:auto`） |
| `--col-countdown` | `88px` | 列表行倒计时列宽（≤720 用 `minmax(56px,max-content)`） |
| `--ease` | `cubic-bezier(0.22, 1, 0.36, 1)` | 与 concert-tracker `--ct-ease` 一致 |
| `--dur` | `160ms` | hover/focus/背景过渡；`200ms` 仅 FAB transform |
| `--z-skip` / `--z-formbar` / `--z-pop` / `--z-fab` / `--z-skip-link` | 20 / 20 / 30 / 50 / 999 | z-index 层级表 |
| 阴影 | **无**（`box-shadow:none`） | 唯一例外：`.person-row.is-today` 的 `inset 3px 0 0 var(--accent)` 作为状态条，不是投影 |

### 2.5 动效

- 过渡统一 `var(--dur) var(--ease)`，只动 `border-color / color / background-color / filter / transform`。
- 不使用 blur / glow / 渐变铺底；唯一渐变是本页 spotlight 的 radial 点缀（已存在，保留克制）。
- `prefers-reduced-motion: reduce` 时全部 `animation/transition/scroll-behavior` 归零（现有规则保留并纳入验收）。

---

## 3. B1 根因方案（一票否决项，必须按本节实现）

### 3.1 根因

```
现状 DOM（每个 .field）：
  .field ─┬─ .field-label   ← font-size:11px，line-height 继承 1.6 → 实测 18px，跨环境可变
          └─ .input/.btn   ← min-height:44px，内容变多时会长高
  .field-check / .field-actions 没有 .field-label → 只有 44px 一行
  .toolbar-row { align-items:flex-end }  ← 靠“底边齐”间接求共线
```

只要（a）label 行高因字体/系统变化、（b）某个控件因 placeholder/长文本/`select` 原生内高超过 44px、（c）换行后字段高度不一致——中轴线立刻漂移。当前线上恰好没触发，但属于“碰巧对齐”。

### 3.2 根治结构：`.field` = 两行固定网格

```css
:root, .br-page {
  --field-label-h: 16px;   /* 固定，不随字体变 */
  --control-h: var(--tap); /* 固定 44px */
  --field-gap: 4px;
}

.field {
  display: grid;
  grid-template-rows: var(--field-label-h) var(--control-h);
  row-gap: var(--field-gap);
  align-items: center;
  min-width: 0;
}

/* 第一行：固定行高 + 固定 line-height，禁止换行 */
.field > .field-label {
  grid-row: 1;
  height: var(--field-label-h);
  line-height: var(--field-label-h);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* 第二行：所有控件同一高度，盒模型锁死 */
.field > .input,
.field > .check-label,
.field .btn {
  grid-row: 2;
  height: var(--control-h);   /* 用 height，不用 min-height */
  min-height: var(--control-h);
  padding-block: 0;           /* 垂直居中交给 flex/inline-flex */
  box-sizing: border-box;
}
.field > .input { display: flex; align-items: center; } /* select 原生也保持 44px */

/* 无 label 的两个字段：用 ::before 占满第一行，控件落到第二行（纯 CSS，不改模板） */
.field-check,
.field-actions {
  display: grid;
  grid-template-rows: var(--field-label-h) var(--control-h);
  row-gap: var(--field-gap);
  grid-auto-flow: column;
  grid-auto-columns: max-content;
}
.field-check::before,
.field-actions::before {
  content: "";
  grid-row: 1;
  height: var(--field-label-h);
}
.field-check  > .check-label,
.field-actions > .btn { grid-row: 2; }
```

### 3.3 为什么这样能严格共线

1. 每个 `.field` 总高恒为 `16 + 4 + 44 = 64px`，与有无 label 无关。
2. 控件行在每行中的起点恒为 `field.top + 20px`，高恒 44px → 中轴线恒为 `field.top + 42px`。
3. `.toolbar-row` 只需 `align-items: stretch`（或 `end`），所有字段顶部/底部同高 → 所有控件中轴线**数学上共线**，不依赖浏览器字体度量。
4. 复选框（16×16）用 `.check-label{display:inline-flex;align-items:center}` 在 44px 行内垂直居中，与按钮/输入框中心重合（B3）。
5. 「应用」按钮：`height` = `--control-h`（B4），底边与输入框底边同线。
6. `select`/`input[type=search]` 用 `appearance:none` + 自定义箭头/清除按钮；`::placeholder` 用 `--text-faint`，避免原生内高差。

### 3.4 验收

- 2560/1920/1440/768/375 五档，取 `#q`/`#sort`/`#group`/`.check-label`/`.field-actions .btn` 的 `getBoundingClientRect()`，`cy` 差 **≤1px**、`height` 相等（44px）。
- 人工目视：一行内无上下浮动感；换行时整组 `.field` 折行，不出现半个控件掉行。

---

## 4. 栅格与对齐规则

### 4.0 页面外壳

```css
.page { max-width: var(--page-max); margin-inline: auto; padding: 28px var(--space-6) var(--space-9); }
```
- 全页横向 gutter 统一 `--space-4`（≤720 为 16px，≤480 为 14px）；section 上间距统一 `--space-8`。
- 1440 实测内容列 x≈300–1124（宽约 824px），符合 `--page-max:880px`；不要再加外层包裹把列拉宽。

### 4.1 工具栏列栅格（≥721px）

```css
.toolbar-row {
  display: grid;
  grid-template-columns: minmax(200px, 1fr) 160px 160px max-content max-content;
  gap: var(--space-4);
  align-items: stretch;
}
/* 顺序：搜索(主) | 排序 | 分组 | 只看置顶 | 应用(/清空) */
```
- 搜索为主列 `1fr`（设下限 200px，防止被挤没）；排序/分组固定 160px；置顶/操作按内容宽度。
- `gap` 全行统一 `--space-4`；`flex-wrap` 不再使用，改用 grid 自动换行时按整组折行。
- ≤480px：`grid-template-columns: repeat(2, minmax(0,1fr))`；搜索/排序/分组 `grid-column:1/-1`（独占整行），置顶在列 1、操作在列 2（与 375 实测一致）。折行后每个 `.field` 仍保持 §3 双行结构，控件等高、左对齐节奏不变。

### 4.2 列表行列网格（≥721px）

沿用现有 DOM 顺序，锁定为三列＋列内槽位：

```css
.person-row {
  display: grid;
  grid-template-columns: var(--col-countdown) minmax(0, 1fr) minmax(200px, max-content);
  gap: var(--space-4);
  align-items: center;          /* 从 flex-start 改为 center，跨行视觉重心稳定 */
  padding: var(--space-4) var(--space-3);
  border-bottom: var(--border-w) solid var(--border);
}
/* 列1 .person-countdown：徽标固定槽位，右对齐或左对齐二选一并全表一致 */
/* 列2 .person-main：姓名行 + meta 行，min-width:0 防溢出 */
/* 列3 .person-side：pin-mark(16px 固定槽) + group-tag(单槽) + row-actions(2×44+gap 固定宽) */
.pin-mark { flex: 0 0 16px; text-align: center; }
.row-actions { flex: 0 0 auto; min-width: calc(var(--tap)*2 + var(--space-1)); justify-content: flex-end; }
```
- 缺失字段**留空占位**，不允许列漂移：非置顶行 `.pin-mark` 槽位仍存在但内容为空；无分组的 `group-tag` 保留空槽。
- 数值类（天数、周岁、日期）统一 `font-variant-numeric: tabular-nums`，避免相邻数字视觉抖动。
- 行分隔只用 1px 分割线（现有规则保留），hover/active 态统一（`background:var(--accent-tint)`；`is-today` 加 `inset 3px 0 0` 状态条）。
- ≤720px：`grid-template-columns: minmax(56px,max-content) minmax(0,1fr)`，`.person-side{grid-column:2;justify-content:flex-start}`，字段顺序固定为「倒计时 → 姓名+meta → 标签/操作」，不因折行乱序。

### 4.3 页头与区块头

- `.page-head`：`display:flex; justify-content:space-between; align-items:center`（左 eyebrow→title→lead，右新增按钮），gap `--space-6`；≤720 堆叠时右块整行、保持左对齐节奏。右侧按钮与左侧标题组**中线对齐**（B5）。
- `.section-head`：`display:flex; justify-content:space-between; align-items:baseline; gap:var(--space-4)`；标题/`.section-count`/`.section-meta` 共享基线，meta 右对齐并与标题中线成组（B6）。`.section-count` 用 mono + `--text-faint`，不放大字号。
- `.spotlight-main`：倒计时计数列固定 `--col-countdown`，与列表行同列宽；`spotlight-name` 与 `person-name` 同字阶档位（22/18）。

---

## 5. 组件规范（按状态矩阵）

### 5.1 顶栏 `.site-header`

| 元素 | 规范 |
|---|---|
| `.site-header-inner` | flex，`justify-content:space-between; align-items:center; gap:var(--space-6); flex-wrap:wrap`；品牌块、副标题、日期、导航垂直中线对齐（A2） |
| `.brand-mark` | sans 14px/700，`letter-spacing:.18em`，uppercase；`.brand-home` hover → accent |
| `.brand-sub` | mono 11px，`.16em`，`--text-faint` |
| `.header-date` | mono 12px，`--text-muted`，tabular-nums |
| `.header-nav` | flex gap `--space-4`，`justify-content:flex-end`（≤720 改 flex-start） |
| `.nav-link` | mono 12px，`min-height:var(--tap)`，inline-flex align-center，底边 1px 透明；hover→`--text`；`focus-visible`→2px accent 环；`.is-active`→accent 文字 + accent 下划线（A3，与外层完全一致） |
| `.header-rule` | `border-bottom:1px solid var(--border)`，`margin-top:var(--space-2)`；与 `.footer-rule` 同规格（A4） |

> 外层 `SiteHeader.astro` 是极简品牌条（`/` + 内网导航 + ONLINE 点），本页顶栏是 Flask 独立导航；两者“气质一致”的判据 = 同一套色彩/字阶/分割线/active 样式，不是逐元素复制。

### 5.2 页头 `.page-head`
见 §4.3。eyebrow（mono 11、accent、`.18em`）→ title（32/700/1.2）→ lead（14、`--text-muted`、`max-width:640px`、`text-wrap:pretty`）三级层次分明（A7/B12）。

### 5.3 按钮体系

| 变体 | 规范 | 用在哪 |
|---|---|---|
| `.btn`（基类） | inline-flex center，gap `--space-2`，`min-height/height:var(--control-h)`，padding `10px 16px`（垂直由 flex 接管），`border:1px solid var(--border-strong)`，`radius:0`，sans 13px，`white-space:nowrap` | 全部 |
| `.btn-primary` | 底/描边 accent，字 `--accent-ink`，600；hover brightness 1.08；active .94 | 页头「新增生日」、空状态「新增第一位」 |
| `.btn-ghost` | 字 `--text-muted`，透明底；hover→`--text` + `--text` 描边；`.is-current`→accent 描边/字 | 应用、清空、取消、编辑 |
| `.btn-danger` / `.btn-danger-outline` | 语义色 `--danger`，不混 accent；hover tint | 确认删除 / 危险次操作 |
| `.btn-add` | 即 `.btn.btn-primary.btn-add`，`.btn-plus` mono 16 行高 1 | 仅 ≥721px 页头显示 |
| `.fab` | 见 §10 | 仅 ≤720px |
| `.btn-sm` / `.input-sm` | 40px 档；≤720 回落到 `var(--tap)` | 次要密集区 |

全变体 `:disabled/[aria-disabled=true]`：描边 `--border`、字 `--text-faint`、透明底、`cursor:not-allowed`，并覆盖 hover 态。

### 5.4 工具栏 `.toolbar`
面板：`padding:14px 16px`（收敛为 `var(--space-3) var(--space-4)`），`border:1px solid var(--border)`，底 `--panel`，`margin-bottom:var(--space-6)`。控件与原生重置见 §3.3 第 6 条；聚焦态统一（§6）。

### 5.5 列表行与徽标

| 徽标 | 规范（尺寸统一，B8） |
|---|---|
| `.badge` | mono 12px/1.2，padding `6px 10px`（窄屏 `4px 6px`），`radius:0`，tabular-nums，`white-space:nowrap`，固定行高 |
| `.badge-today` | accent 实底 + `--accent-ink` 字，700 |
| `.badge-soon` | accent 描边透明底 + accent 字 |
| `.badge-later` | 无描边，`--text-muted` 字，≤720 允许折行（`overflow-wrap:anywhere`） |
| `.badge-out` | `--warn` 虚线描边 + warn 字（形状+文字双编码） |
| `.group-tag` | mono 11px，`.14em`，padding `3px 8px`，`--border` 描边，`--text-faint` 字，单行省略 |
| `.pin-mark` | 16px 固定槽，accent，`role=img aria-label=已置顶` |

**今天聚光卡 `.spotlight`**：仅此一处允许径向柔光点缀（`::before` radial，已有规则保留）；eyebrow→条目列表→总数右对齐，条目间 1px 分割线；与列表行共用 `--col-countdown` 列宽。

### 5.6 空 / 加载 / 错误态

| 状态 | 规范 |
|---|---|
| `.today-empty` | `padding:16px 18px`，border panel 底；标题 mono 14、副文 13 muted；内容整体居中（对齐 §4 中线），`role=status` 保留 |
| `.empty-state` | 居中（`text-align:center`），垂直节奏：`empty-mark → 12px → title → 8px → lead → 18px → btn`；`.empty-mark` 为带 accent 点的方框（保留，建议后续换成日历/蛋糕语义形，不在本规范内改 DOM） |
| `.empty-state-search` | 无 icon，title/lead/清空按钮居中；窄屏不改为左对齐（修 B9） |
| `.empty-inline` | 单行 `padding:16px 0`，muted 13px，居中 |
| **加载态（新增）** | `.state-loading`：panel 底 + border，`padding:var(--space-6)`，居中；`::before` 为 1px accent 细条（不用旋转动画；reduced-motion 下静止）；文案 mono 12 muted；`role=status aria-live=polite` |
| **错误态（新增）** | `.state-error`：border-left 3px `--danger` + `--danger-tint` 底，mono 13，`overflow-wrap:anywhere`；文案含“重试/返回”ghost 按钮；与 500/404 模板同语言 |

> 三种状态共享同一容器内边距与对齐中枢，切换时容器高度变化不破坏相邻 section 间距。

### 5.7 Toast / 删除确认 / 通知
保留现有 `.toast` / `.delete-pop` / `.notice` / `.flash` 结构；仅约束：语义色使用 §2.1、圆角 0、阴影无、focus 环统一、z-index 用 §2.4 层级表。`.toast` 出现时 FAB 上移（现有 `body:has(.toast) .fab{transform:translateY(-64px)}` 保留）。

---

## 6. 长文本省略、焦点与可访问性

### 6.1 长文本策略

| 内容 | 策略 |
|---|---|
| 姓名 `.person-name` / `.spotlight-name` | `min-width:0; overflow-wrap:anywhere;` 最多 2 行后省略：`display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden` |
| 分组名 `.group-tag` | `max-width:16ch; white-space:nowrap; overflow:hidden; text-overflow:ellipsis`，`title` 提供全文 |
| meta 行 | 允许 flex-wrap，不省略；超长农历/日期用 `overflow-wrap:anywhere` |
| 页面 lead | `max-width:48em; text-wrap:pretty`（修 375px “为准。”孤行） |
| 任何断点 | 文本容器一律 `min-width:0`，grid 列用 `minmax(0,…)`；禁止横向滚动条 |

### 6.2 焦点态

- 全局 `:focus-visible{outline:2px solid var(--accent); outline-offset:3px}`（accent 对比 7.56:1，达标）。
- `.input:focus-visible{outline-offset:1px}`；checkbox/radio 用 `accent-color:var(--accent)` 且保留原生焦点环。
- 焦点顺序：skip-link → 品牌 → 日期 → 导航 → 新增按钮 → 搜索 → 排序 → 分组 → 置顶 → 应用 → 列表行内链接 → 操作 → FAB（窄屏）。顺序由 DOM 决定，不因视觉重排改变。
- `role=status` / `aria-live` / `aria-label` / label-for 关联全部保留；图标（🎂/★/+）`aria-hidden`。

---

## 7. 响应式断点（与外层一致）

| 断点 | 规则 |
|---|---|
| ≥721px（桌面/宽屏） | 工具栏 5 列网格（§4.1）；列表 3 列（§4.2）；`.btn-add` 显示、`.fab` 隐藏 |
| ≤900px | 仅日历布局降为单列（现有规则保留） |
| ≤720px | 页面 gutter 16px；工具栏折行、字段全宽（§4.1）；列表 2 列卡片式（§4.2）；页头左右堆叠；`.header-nav` 左对齐；`.fab` 显示、`.btn-add` 隐藏；小按钮回到 44px |
| ≤480px | gutter 14px；工具栏 2 列（搜索/排序/分组独占整行）；徽标紧凑；表格降为带标签行卡；空状态居中不左对齐 |
| ≤375px | 仅徽标/标签字距微调；不得出现横向滚动 |

所有断点：控件高度恒 `--control-h`，字段内部双行结构不变；无横向滚动；无内容截断丢失。

---

## 8. 环境适配

### 8.1 打印
```css
@media print {
  .header-nav, .toolbar, .fab, .row-actions, .delete-pop, .toast, .notice, .flash { display:none !important; }
  .page { max-width:none; padding:0; }
  body { background:#fff; color:#000; }
  .person-row, .spotlight-item { break-inside:avoid; border-color:#999; }
  a[href]::after { content:" (" attr(href) ")"; font-size:9pt; }
}
```
目标：不破版、正文可读、保留姓名/日期/分组。

### 8.2 高对比度 `forced-colors: active`
- 用系统色：`body{background:Canvas;color:CanvasText}`；按钮/输入描边 `1px solid CanvasText`；focus 环 `Highlight`。
- 装饰性 `::before`（spotlight 柔光、status-dot）`forced-color-adjust:none` 或隐藏；状态仍由文字承载。
- 徽标 today/soon/out 保留边框 + 文字，不依赖底色区分。

### 8.3 `prefers-reduced-motion: reduce`
现有全局规则（全部 animation/transition/scroll-behavior 归零、`.toast-timer` 隐藏）保留为权威实现；新增加载态不得使用旋转/呼吸动画。

---

## 9. 决策：`.fab` 与页头「新增生日」按钮（B11）

**结论：保留两者，按断点明确分工，任何时刻只有一个是主入口。**

| 断点 | 主入口 | 隐藏 |
|---|---|---|
| ≥721px | 页头 `.btn-add`（`.btn-primary`，用户视线自然落点） | `.fab{display:none}` |
| ≤720px | `.fab`（fixed 右下，52×52，`--accent` 实底 + `--accent-ink` `＋`） | `.btn-add{display:none}` |

这与当前线上实现一致，直接固化为规范即可，无需增删 DOM。

**必须补的修复**：375px 实测 FAB 压住底部「全部记录」行右侧 meta。落地时给页面底部预留空间：
```css
@media (max-width:720px){
  .page { padding-bottom: calc(var(--space-9) + var(--fab-size) + var(--space-4) + env(safe-area-inset-bottom,0px)); }
}
```
验收：375px 下滚动到底部，末行/页脚不被 FAB 遮挡；FAB 的 `focus-visible` 环完整可见。

---

## 10. 旧魔法数值 → 令牌 对照（清理清单）

| 现状数值 | 出现位置 | 收敛为 |
|---|---|---|
| `6px` | `.field` gap | `--field-gap`(4) 或 `--space-2`(8) |
| `14px` | `.toolbar-row` gap / `.toolbar` padding-x | `--space-3`(12) / `--space-4`(16) |
| `10px` | `.header-nav` gap / `.page-head-side` gap | `--space-2`(8) 或 `--space-3`(12) |
| `20px` | `.site-header` margin-bottom / spotlight padding-x | `--space-5`(20) |
| `28px` | `.page` padding-top / `.page-head` margin | `--space-7`(32) 或保留为 shell 常量并令牌化 |
| `40px` | `.section` margin-top | `--space-8`(40) |
| `88px` | `.person-row` 倒计时列 | `--col-countdown`(88) |
| `52px` | `.fab` 尺寸 | `--fab-size`(52) |
| `6px 10px` / `3px 8px` / `8px 10px` | badge / group-tag / icon-btn padding | 各自统一为固定档位，同类只允许一个值 |
| `transition:…160ms ease` | 多处 | `var(--dur) var(--ease)` |
| `z-index:50/30/20/999` | fab / pop / formbar / skip | §2.4 层级令牌 |

清理原则：删除被覆盖/重复规则，无 `!important` 堆叠（`[hidden]{display:none!important}` 与 reduced-motion 的 `!important` 为既有合理用法，可保留）。

---

## 11. 验收要点（设计侧 + 技术侧）

### 11.1 审美（逐条核对）
- [ ] 与外层编辑索引页头/concert-tracker 并排切换，配色/字阶/间距/按钮/边框/分割线同轨（本页已是同值令牌，重点核对不回退到蓝/柠檬绿/黄绿）。
- [ ] **工具栏搜索/排序/分组/只看置顶/应用中轴线完全共线**：五档视口 `cy` 差 ≤1px、控件等高 44px（一票否决项）。
- [ ] 页头左右成组对齐；`.section-head` 三者共享基线。
- [ ] 列表字段跨行同列，无列漂移；pin/分组/操作有固定槽。
- [ ] 全页间距来自 §2.3 标尺，同类关系只有一个数值。
- [ ] 四级色彩层级可读（对比度见 §0.3，全项 ≥AA，多数 AAA）。
- [ ] 字阶 h1/h2/正文/辅助一眼可辨（§2.2）。
- [ ] 徽标/标签/分割线/空状态同语言；状态“形状+文字”双编码。
- [ ] hover/focus/active/disabled 齐全统一。
- [ ] 空/加载/错误态不破坏留白与对齐。
- [ ] 250% 缩放 / 375px / 长文本 / 零记录四种极端不破版。

### 11.2 技术
- [ ] 页面内不再有零散魔法数值（§10 对照表逐项收敛）。
- [ ] 无重复规则、无新增 `!important` 堆叠。
- [ ] GET 参数 `q`/`sort`/`group`/`pinned` 与路由不变；`app.js` 钩子不变。
- [ ] 无外部请求；控制台无报错；CSP 保留；零内联零外链。
- [ ] 2560×1440 / 1920×1080 / ≤768px（含 375）三档无横向滚动、无错位（已用真实浏览器实测基线，改后复测）。
- [ ] 键盘可完成主要操作，焦点可见，语义标签完整。
- [ ] 375px FAB 不遮挡末行/页脚（§9 修复）。
- [ ] 打印 / forced-colors / reduced-motion 三态不破版。

---

## 12. 交接

- **→ frontend（t_93341338）**：按 §3 双固定行结构改 `.field`（B1 根治）、§4 栅格、§2 令牌逐项替换；只改 `生日提醒 · 列表.html` / `style.css` / 必要时 `app.js`，不动业务逻辑与钩子。落地后跑 `check:dist`，并给出 2560/1920/375 三档截图 + 工具栏 `cy` 实测值。
- **→ qa**：以 §11 为验收清单；必测一票否决项（工具栏共线 ≤1px）、FAB 遮挡修复、三档无横向滚动、对比度、CSP/零内联零外链。
- **→ github BOT（issue 素材，不在此直接发声）**：
  1. 外层 `/var/www/html/assets/css/base.css`（蓝 `#5b9dff`）与 `base-v2.css`（柠檬绿 `#d6ff4b`）与现行编辑索引语言不一致，跨页跳转仍有潜在断层，建议统一迁移路线；
  2. 空状态图标语义不明确（空方框+点），建议后续换日历/蛋糕语义形；
  3. 顶栏 active 下划线与 `.header-rule` 间距过近（1440 实测），建议加大 `.header-rule` 上间距。

---

> 本规范只描述“要达成什么、怎么验收”，不含实现代码改动。所有数值均来自源码读取与真实浏览器实测，未使用虚构数据。
