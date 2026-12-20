# A1/A6 生日页 token 对齐落地报告（frontend / t_9ea20b92）

## 0. 三态

**DONE**（实现 + 构建 + 自验；**不代表放行/部署**）。发布门 = QA 独立复测卡 `t_6eb5b882`（go/no-go），部署归 ops。
执行时间：2026-12-20 23:10–00:17 CST（UTC 2026-12-20T15:10Z–16:17Z）。

---

## 1. 落盘文件与哈希（数据口径：命令 + 执行时间 + 结果条数）

| 项 | 值 | 查询（可复核） | 执行时间 | 结果条数 |
|---|---|---|---|---|
| gz 权威源（改前，含 B7 修复） | md5 `d8acef90baa1024107084a49f9077510` | `ssh gz 'md5sum <APP_ROOT>'` | 00:12 UTC | 1 |
| gz 备份（改前） | `<APP_ROOT>` | `ssh gz 'cp -p … && echo BACKUP_OK'` | 00:12:57 UTC | 1 |
| gz 权威源（改后） | md5 `2b8efeee8443077bf6ca466296d189d9`, sha256 `900be86448b65f9ded58e62dcf5ceaa29822661b8715a023f9eeef914f176b92`, size 47292 B, mode 664 ubuntu:ubuntu | `ssh gz 'md5sum …; stat -c "%a %U:%G %s" …'` | 00:13 UTC | 2 |
| 本地副本（同字节） | `<LOCAL_PATH><KANBAN_PATH>` md5 同上 | `md5 -q ./style.css.token` | 00:13 UTC | 1 |
| 线上 `/birthday/static/style.css` | md5 `2b8efeee8443077bf6ca466296d189d9`（= gz 权威源，已即时生效） | `curl -s http://<INTRANET_HOST>/birthday/static/style.css \| md5 -q` | 00:13 UTC | 1 |
| `app.js`（未改） | md5 `c440e994600a5ac9cdea8aeeea771954`（= QA 基线锚点） | `curl … \| md5 -q` | 00:15 UTC | 1 |

**写集**：仅 `style.css`。`app.js`、模板钩子、GET 参数、路由均未改（哈希/内容对比）。

---

## 2. 改动内容（10 同名 token 复用外层值 + 派生 + scoped 保护）

| token | 改前 | 改后（= 外层权威值） |
|---|---|---|
| `--bg` | `#0B0C0F` | `#050506` |
| `--text` | `#F2F0EA` | `#f4f4f2` |
| `--accent` | `#FF7A45` | `#d6ff4b` |
| `--panel` | `#12141A` | `#0a0a0b` |
| `--space-1` | `4px` | `8px` |
| `--space-2` | `8px` | `13px` |
| `--space-3` | `12px` | `21px` |
| `--radius` | `0` | `10px` |
| `--font-sans` | PingFang 优先栈 | 外层 Segoe UI 优先栈（整串、单行） |
| `--font-mono` | 带引号 `"SFMono-Regular"` | 外层无引号栈（整串、单行） |

派生色同步：`--accent-tint rgba(214,255,75,0.10)`、`--accent-soft rgba(214,255,75,0.12)`；
新增 `--muted:#8b8b88` 并令 `--text-muted:var(--muted)`；硬编码橙 spotlight 渐变改绿 `rgba(214,255,75,…)`。
**scoped 保护（本页专属，非外层同名）**：`--badge-pad-inline:12px`、`--badge-pad-inline-narrow:8px`、`--tag-pad-inline:8px`，
用于冻结 badge/group-tag 横向 padding，防止 space 重映射改变 B7 徽标槽/B8 徽标几何。
**保留未动**：`--field-label-h:16px`、`--field-gap:4px`、`--control-h:var(--tap)`(44)、`--control-h-sm:40px`、`--tap:44px`、
`--badge-slot:72px`（B7 修复）、`--border-input:#626775`、`--accent-ink:#0B0C0F`、`--danger-ink:#0B0C0F`、`--space-4…9`、fs/lh/ls、ease/dur/z、border/danger/ok/warn。

**关键坑（已修复）**：初版把字体栈按源码多行写入，raw CSS 的计算值含换行 `\n`，而外层 Astro 产物被 minify 后计算值无换行；精确字符串比对会误判 FAIL（10 项中 2 项）。已改为**单行**写入，实测复归 10/10 一致。此点请 designer/QA 复核时以浏览器 `getComputedStyle` 计算值为准，不要以源码换行判定。

---

## 3. 实测结果（真实浏览器，命名会话 tokverify / tokverify2）

### 3.1 A1/A6 三页同名 token 计算值一致
- 查询：3 页逐页 `getComputedStyle(document.documentElement).getPropertyValue(t).trim()`，t = 上表 10 项；
  逐项判 `home[t]==concert[t]==birthday[t]`。
- 执行时间：00:14 UTC；结果条数：10 检查 / **10 完全一致** / 差异列表 `[]`。
- 实测值：`--bg #050506`、`--text #f4f4f2`、`--accent #d6ff4b`、`--panel #0a0a0b`、`--space-1/2/3 8/13/21px`、`--radius 10px`，
  两字体栈整串一致；`--muted` 三页同为 `#8b8b88`。
- 页面 HTTP：`/`、`/concert-tracker/`、`/birthday/`、`/birthday/static/style.css` 均 200（00:12 UTC，4 条）。

### 3.2 B1 双固定行（QA 规范口径）
- 查询：`2560×900` 下 `.toolbar-row .field` 的 `gridTemplateRows/rowGap`，控件盒取 `.check-label`（44px 点击盒）与 input/select 的 `getBoundingClientRect().height` 与 cy，求极差 `max−min`。
- 执行时间：00:14–00:15 UTC；结果条数：5 字段 / 6 控件盒。
- 结果：`gridTemplateRows="16px 44px"`、`rowGap=4px`、labelH=16px、`.check-label` h=44px；**h 极差 0px、cy 极差 0px**。
  原生 checkbox 字形 16px 内嵌 44px 点击盒（其 cy 与同行控件同值），与 QA 双口径披露一致，非布局缺陷。

### 3.3 暗色对比度（WCAG 2.1，sRGB 线性化）
- 查询：从 `:root` 计算值取色，`(Lmax+0.05)/(Lmin+0.05)` 逐配对计算。
- 执行时间：00:14 UTC；结果条数：5 配对。
- 结果：正文/bg **18.50**、muted/bg **5.96**、accent/bg **17.72**、border-input/panel **3.50**、accent-ink/accent **17.01**（:1），
  全部 ≥ 门槛（正文/边界 4.5/3.0），与 designer 规范预测逐项吻合。

### 3.4 B7（≤720px 列漂移）+ B8（徽标几何）
- 查询：在 390×844 与 2560×900 注入 4 条长短徽标混合合成行（今天 / 3 天后 / 还有 120 天 / 超出范围），
  按 `_person_row.html` 结构构造 `.person-row`，比较各行 `.person-main`/`.group-tag`/`.row-actions` 的 `left` 极差，测 `.badge` 高度与 padding。
- 执行时间：00:15 UTC；结果条数：4 行 × 2 视口。
- 结果：**390px**：mainLeft/tagLeft/actionsLeft 极差均 **0px**（≤1px），`scrollWidth 375 ≤ innerWidth 390`（无横向溢出）；
  badge padding `4px 8px`（保留旧值）。**2560px**：badge 高度 4 行全 **28.39px**，padding `6px 12px`（保留旧值），左缘极差全 0px。
- 说明：B7 的 `--badge-slot:72px` 固定首列保持不变；space 重映射只改 gap 数值，跨行统一，不产生跨行漂移。

### 3.5 零内联 / 零外链 / 控制台
- 查询：`document.querySelectorAll('[style]').length`、外链 script 计数、`window.__qa_errors`；CSS 原文 `grep -nE '<style|on[a-z]+=|style=|https?://|@import|url(http' | wc -l`。
- 执行时间：00:15 UTC；结果条数：3 项 + 1 grep。
- 结果：内联 style **0**、外链 script **0**、console error **0**、CSS 违规 grep **0 命中**。

### 3.6 视觉复核
- CDP 原生截图（真实视口，非固定 harness 窗口）：`evidence/token-landing/cdp-{home,concert,birthday}-{1280,2560}.png`、`cdp-birthday-390.png`。
- 执行时间：00:16 UTC；结果条数：7 张。
- vision 判读（cdp-birthday-1280.png）：近黑底、柠檬绿点缀（active 导航/breadcrumb/主按钮）、按钮与输入框约 10–12px 圆角、**无橙色残留** → 与首页/演唱会页同轨。

---

## 4. 构建与门禁（隔离目录，gz 无 node → 本地 rsync 真跑）

- 隔离目录：`verify/astro/`（gz `~/intranet-nav-sandbox-repo` 单向 rsync，排除 dist/node_modules/.git），本地 Node v26.15.1 / npm 12.2.3。
- `npm ci`：added 203 packages（1s）；`npm run build`：**rc=0**，21 page(s) built（00:15:32）。
- `npm run check:dist`：**rc=0**，`clean（29 files: 21 HTML / 5 CSS / 3 JS; no inline, no external, JS no network; core gzip 93.8KB≤200KB; 六 href）`。
  注：文件数 29 与 QA 旧报告 9 的差异来自外层站点并行新增页面（`bot-context/*` 等），非本卡回归。
- 生日产物同款门禁：`node scripts/check-dist.mjs ../birthday-dist`（live HTML+CSS+JS 3 文件）→ **rc=0**，干净。

---

## 5. 协同与风险

- **B7 热点合并**：本卡与 `t_63e93f95` 同改 `style.css`，采用**在 B7 已修复文件之上叠加**（未回退到旧基线、未改 `--badge-slot`/响应式栅格），无互相覆盖；改后 390px B7 左缘极差实测 0px。
- **未部署**：仅落地 gz 权威源并即时被线上静态服务读取；发布/上线仍由 QA 门 `t_6eb5b882` 与 ops 决定。
- **交 designer 精调**：空间/圆角变更后 375/390 卡片态的视觉密度可能需人工微调；证据截图与实测值见 §3/§4，无需重复诊断。
- **issue 素材（交 github BOT，未直接发声）**：`check-dist` 文件数在并行卡之间从 9→29、源码字体栈多行导致计算值含换行的隐性坑，建议纳入「CSS token 单行化 + 按计算值而非源码比对」规范。
