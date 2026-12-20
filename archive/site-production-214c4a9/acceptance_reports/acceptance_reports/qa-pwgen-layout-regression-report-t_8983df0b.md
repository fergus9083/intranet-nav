# QA 验收报告 — 密码生成器界面布局修复（本地/预发功能与响应式回归）

> 卡片：`t_8983df0b`（执行本地功能与响应式回归，assignee=qa）
> 上游：`t_4ea9e740`（CSS 修复实现）、`t_f933f56b`（验收矩阵与线上证据模板）
> 下游：`t_bcd6dc5a`（ops 部署上线并贴线上证据）；**生产发布最终批准归 PM/站长**
> 执行时间：2026-12-20 23:04–23:12 CST　执行人：qa（独立复核，未采信实现方自报数值）
> nonce：`t8983df0b-20261220T150616Z-88f831e3`

---

## 0. 三态回报（写死口径）

- **状态：DONE**（本卡范围内全部检查项通过，无未完成项）
- **放行结论：RELEASE_GATE = OPEN（站点侧放行，可交 ops 部署）**
  - 含义：本地/预发产物功能、响应式、可访问性、构建门禁、隐私门禁全部通过；**不等于已上线、不等于生产发布已批准**。
  - 线上部署与双端口 curl 证据由 `t_bcd6dc5a`（ops）完成；部署后 hash 相对旧基线 `1f6dd1d8…75a6` 应变化（见 §6 交接）。
- 报告绝对路径：`/Users/fergus/workspace/concert-tracker/qa-pwgen-layout-regression-report-t_8983df0b.md`
  - size / sha256 见旁车文件 `qa-pwgen-layout-regression-report-t_8983df0b.md.sha256`（自引用 hash 不写入报告本身）。
- 证据目录：`/Users/fergus/workspace/concert-tracker/qa-evidence-t_8983df0b/`（截图、boundingBox/几何 JSON、功能/可访问性 JSON、构建与门禁日志、隐私扫描日志、被验文件 hash 清单）。

---

## 1. 口径与方法（独立复核，非自报采样）

1. **锚定权威源**：对本地 git main 与 gz 权威源分别重取并计算 hash，确认与 `t_4ea9e740` 声明一致（见 §2）。gz 通过只读 ssh 校验（`BatchMode`，未改任何线上文件）。
2. **隔离重建**：把权威源复制到隔离目录（软链 node_modules），自己跑 `npm run build` + `npm run check:dist`，记录 rc，不采信实现方 exit code。
3. **从产物重算**：重建产物的 sha256 与 `t_4ea9e740` 快照 `sha256sums.txt` 逐字节比对（4/4 一致）。
4. **真浏览器实测**：用重建 `dist` 起 loopback 静态服务（带生产同款 CSP 头），CDP `getBoundingClientRect`/`getComputedStyle` 取几何，四档视口逐一截图；视觉项按「几何自检 → 看图笔录 → 硬 FAIL 规则」判定。
5. **功能实测**：在真浏览器操作 UI，注入剪贴板捕获桩读取复制载荷；**只输出长度/哈希前缀/布尔一致性，绝不输出密码真值**。
6. **隐私门禁**：对重建产物 10 个文件跑 13 类探测器，每类先用虚构 dummy 自检证明探测器有效；私有 IP 判定用**显式网段集合**（RFC1918/CGNAT/ULA/环回/链路本地等），**不用 `ipaddress.is_private` 单判**；真值只输出文件名/类型/行号/计数，不打印值。

---

## 2. 被验文件 md5/sha256 清单（本卡独立重算）

### 2.1 权威源（与任务2记录一致）

| 文件 | 角色 | md5 | sha256 |
|---|---|---|---|
| `/Users/fergus/Documents/opencode/广州服务器内网化改造/src/styles/base-v2.css` | 本地 git main 权威源（CSS 修复落点） | `1143529076b438532c4705ef06d2370b` | `d3bfd84b363c7a9c45090835dc328fc8854c95bade9da21b1ed1eb6e62692542` |
| `/home/ubuntu/intranet-nav-sandbox-repo/src/styles/base-v2.css`（gz，只读 ssh） | gz 权威源（同一修复，逐字节一致） | `1143529076b438532c4705ef06d2370b` | 与本地同 md5、size 13491 B |
| `/Users/fergus/Documents/opencode/广州服务器内网化改造/src/pages/password-generator.astro` | 恢复已上线 password 星号修复 | — | `023d0b9c397a30d761700ead2b18bb1142b92bf0fec143ca545977263b1c9cad` |

### 2.2 重建产物（隔离副本，独立重建）

| 产物 | size | sha256 | 与任务2声明 |
|---|---|---|---|
| `dist/_astro/BaseLayout.CHsdyc4D.css` | 10611 B | `b710f462cdad54d80d5661d80595bdf7b592f2ea2e4b74b50207c410707ce68c` | 一致（cmp 字节级相同） |
| `dist/password-generator/index.html` | 4180 B | `98597f5fbe6e0b877961f56091cccbe7996f29e9a08dcbe0490a6594864d0107` | 一致（cmp 字节级相同） |
| `dist/password-generator/app.js` | 7343 B | `df72daadd03fe02f5f0b79b7a95aedb36f5186283dbefa37f6391e2477487b5a` | 一致（与 QA 基线同） |
| `dist/password-generator/crypto.js` | 12683 B | `28bae3d8fe3138272a92f468937e179f5fa3ff9d26f7a7627cfe1117d6061bae` | 一致（与 QA 基线同） |

> 证据：`qa-evidence-t_8983df0b/built-artifact-sha256.txt`、`source-hashes.txt`、`build.log`、`check-dist.log`。
> `npm run build` rc=0（3 pages）；`npm run check:dist` rc=0（10 文件：3 HTML/3 CSS/4 JS，零内联零外链、JS 无网络，核心 gzip 159.3KB ≤ 200KB，六 href 合规）。

---

## 3. 验收矩阵逐项判定

### 3.1 响应式 / 布局（L1–L6）

| # | 档位 / 检查项 | 判定 | 证据（查询口径） |
|---|---|---|---|
| L1 | 2560×1440 面板水平真正居中 | **PASS** | CDP：`.page` x=720/w=1120 → left=720、right=720（像素级相等）；`.pg-panel` center=1280=viewport center(1280) |
| L2 | 2560×1440 宽度舒展不偏瘦 | **PASS** | `.pg-panel` w=1056px、`max-width:100%`；两栏 520.27/470.72、gap 21px；看图笔录：面板视觉居中饱满、内容不贴边不拥挤 |
| L3 | 2560×1440 垂直重心合理 | **PASS** | main y=250.91、panel y=423.81…914.38，panel 中心≈669 < 视口中心720（不贴顶、重心合理）；看图笔录确认 |
| L4 | 1920×1080 居中/比例/无溢出 | **PASS** | left=right=400px，panel center=960=viewport center；w=1056、两栏同 2560；scrollW=clientW=1920（溢出差0） |
| L5 | >2560 超宽（实测 3440×1440）仍居中且不过度拉伸 | **PASS** | left=right=1160px，panel center=1720=viewport center；panel w 仍 1056px（`.page max-width:min(1120px,92vw)` 封顶，无无限拉宽）；溢出差0 |
| L6 | ≤768 单列堆叠、无横向滚动（实测 768×1024 + 375×667） | **PASS** | `.pg-panel` display=**block**（主面板单列）；375 时 `.pg-grid` gridCols=269px（单列）；两档 scrollW=clientW（溢出差0）；左右 margin 768≈30.72/30.73、375=15/15；看图笔录确认无重叠/裁切/横向滚动条 |

> 说明：768 档主面板已单列；其内部「长度输入 + 预设 chips」为局部控件行（140px + 445px），并非第二内容列，且无碰撞、无溢出——符合「≤768 单列堆叠」要求。375 档该行进一步降为单列。媒体查询实存：`@media (width>=960px)` / `(width<=959px)` / `(width<=480px)`。

### 3.2 功能回归（F1–F5，脚本 `app.js`/`crypto.js` 逐字节未改）

| # | 检查项 | 判定 | 证据（只给长度/哈希前缀/一致性） |
|---|---|---|---|
| F1 | 旧版校验 ↔ 花密 v2 切换 | **PASS** | 切旧版结果 len=12、hash 前缀 `6ca854178255` ≠ 新版 `9977dbf1d9f0`；切回新版结果复原；aria-pressed=[old:false,new:true] |
| F2 | 主记忆串 + 区分代号生成 | **PASS** | 输入后结果 len=12、hash 前缀 `9977dbf1d9f0`、占位清除；改代号结果变化；改回同值结果可复现（hash 一致） |
| F3 | 长度输入 + 12/16/20/24/32 预设 | **PASS** | 五预设结果长度依次 12/16/20/24/32，输入框同步，aria-pressed 唯一命中；手输 7→len 7；下夹到 4、上夹到 32 |
| F4 | 复制完整密码 | **PASS** | 未遮挡时点复制：剪贴板载荷 len=20、hash 前缀 `c4669de60806` == 完整结果；status=已复制 |
| F5 | 遮挡仅影响显示层 | **PASS** | 勾选遮挡后显示 len=20 但含 `•`、hash 前缀 `685e856f819c` ≠ 完整；再次复制载荷 hash 仍为 `c4669de60806`（与完整一致）；取消遮挡显示复原 |

> 空态亦验证： inputs 空 → 占位文案、复制按钮无动作。全程 console error=0。

### 3.3 可访问性（A1–A4）

| # | 检查项 | 判定 | 证据 |
|---|---|---|---|
| A1 | `aria-*` | **PASS** | 15 处：aria-hidden×2、aria-label×1、aria-labelledby×3（全部可解析）、aria-pressed×8、aria-live×2；`lang=zh-CN` |
| A2 | `label for` | **PASS** | memory/key/length/mask 四个 label[for] 目标均存在且为 INPUT |
| A3 | `role` | **PASS** | `div#presets role=group` 保留，`aria-labelledby=presets-label` 可解析 |
| A4 | `aria-live` | **PASS** | `code#result` 与 `p#status` 均 `aria-live=polite`；生成/复制触发时 `#result`/`#status` 文本更新（F2/F4 已观测） |

### 3.4 合规 / 构建门禁 / 隐私（C1–C9）

| # | 检查项 | 判定 | 证据 |
|---|---|---|---|
| C1 | CSP 头 | **PASS** | loopback 重建服务与线上双端口（80/8443）均返回严格 `Content-Security-Policy`（default-src 'self'; script-src 'self'; …; frame-ancestors 'none'），HTTP 200；重建页无内联脚本故 CSP 不阻断 |
| C2 | 零内联 | **PASS** | 产物 HTML：inline `<script>`=0、`on*=`=0、`<style>`=0、`style=`=0、`nonce=`=0 |
| C3 | 零外链 | **PASS** | `https?://`=0；唯一 CSS link=`/_astro/BaseLayout.CHsdyc4D.css`（修复版），旧窄版 CpTC8AJz/Bm5zv59q 引用=0 |
| C4 | 无 console error | **PASS** | CDP 控制台钩子全程 `window.__qa_errors=[]`，四档视口 + 功能操作后均 0 error |
| C5 | `check:dist` 独立重跑 | **PASS** | 隔离副本自跑 rc=0（evidence/check-dist.log），非采信 frontend 自报 |
| C6 | 产物 sha256 复现 | **PASS** | 4/4 产物 hash 与任务2声明逐字节一致（§2.2） |
| C7 | 站点侧隐私扫描 | **PASS** | 10 文件 × 13 探测器，全部 dummy 自检 PASS；显式网段集合自检 PASS（10/8、172.16/12、192.168/16、100.64/10、fd00::/7 判 internal，8.8.8.8 判 global）；**全探测器零命中**；真值未打印、产物未改 |
| C8 | 视觉风格保留 | **PASS** | 看图笔录：暗色主题、青柠强调色、边框/圆角、`LOCAL · OFFLINE` 徽标、pointer-overlay 点阵装饰层均在；源内 pointer-overlay×3、border-radius×11、prefers-reduced-motion×2、focus-visible×9 |
| C9 | 无残留冲突 CSS | **PASS** | 源内 `max-width:680px`=0、`max-width:1080px`=0，`min(1120px`=3；产物仅引用修复版 CSS；逐选择器唯一生效 |

---

## 4. 四档视口几何汇总（真浏览器 CDP 实测）

| 视口 | `.page` left/right | panel center vs viewport | panel 宽 | `.pg-panel` display | 溢出差 |
|---|---|---|---|---|---|
| 2560×1440（主） | 720 / 720 | 1280 = 1280 | 1056 | grid（两栏 520.27/470.72） | 0 |
| 1920×1080 | 400 / 400 | 960 = 960 | 1056 | grid（同上） | 0 |
| 3440×1440（>2560） | 1160 / 1160 | 1720 = 1720 | 1056（封顶，未拉伸） | grid（同上） | 0 |
| 768×1024 | 30.72 / 30.73 | 383.99 ≈ 384 | 642.55 | **block（单列）** | 0 |
| 375×667 | 15 / 15 | 187.5 = 187.5 | 313 | **block（单列，`.pg-grid` 亦单列）** | 0 |

**三档断点结论（任务单 §7.3 口径）**
1. `2560×1440`（主基线）：**PASS** —— 左右 margin 像素级相等、面板真正居中、宽 1056px 舒展不偏瘦、不贴顶、无溢出。
2. `1920×1080`：**PASS** —— 同主基线，无溢出。
3. `≤768px`：**PASS** —— 主面板单列堆叠、无横向滚动、功能可用（375 档需纵向滚动属正常移动端行为）。

> 补充档：`>2560`（3440×1440）**PASS** —— 仍居中且封顶 1120px，不过度拉伸。

---

## 5. 看图笔录（仅依据截图，先描述后判定）

- `screenshots/vp-2560x1440.png`：深色点阵背景，内容列左右留白近乎相等；面板约 1056px 宽，左控制栏（算法/记忆串/代号/长度/预设/遮挡）与右输出栏分列，间距均衡；页头、徽标、页脚与面板共用左缘；复制按钮不压占位文字。**判定：居中/宽度/垂直重心 PASS；无重叠、无失真、无横向滚动。**
- `screenshots/vp-1920x1080.png`：同布局等比缩放，居中、无裁切。**判定 PASS。**
- `screenshots/vp-3440x1440.png`：超宽屏下面板宽度未随视口拉伸，左右大留白对称。**判定 PASS（不过度拉伸）。**
- `screenshots/vp-768x1024.png`：主面板为一条全宽纵向栈，非两栏；长度输入与 5 个预设同排且不碰撞；「长度」标签折行但未被裁切；页脚完整。**判定 PASS（单列堆叠）。**
- `screenshots/vp-375x667.png`：单列纵向表单，所有可见标签/输入/按钮可读可达，无横向滚动；表单向下延伸超出 667px 视口，需纵向滚动（正常移动行为）。**判定 PASS。**

**硬 FAIL 检查**：四档均无布局塌陷、重叠遮挡、比例失真、文图冲突 → 无硬 FAIL，视觉项不因数值达标而误放。

---

## 6. 问题清单 / 交接

### 6.1 本卡发现的问题
- **阻断项：无。** 全部 24 项检查（L1–L6 共6、F1–F5 共5、A1–A4 共4、C1–C9 共9）PASS。
- **低severity（非本修复缺陷、不阻断）**：`README.md:32` 仍写「五张工具卡是示例条目」，与 `README.md:51` 及 `scripts/check-dist.mjs`（六条目，含 bot-context）不一致，属模板文案遗留。**作为 issue 素材交 github BOT 记录**（本卡不改仓库、不在 GitHub 发声）。

### 6.2 交 ops（`t_bcd6dc5a`）
- 可部署产物（已验证）：`dist/_astro/BaseLayout.CHsdyc4D.css`（sha256 `b710f462…07ce68c`）、`dist/password-generator/index.html`（sha256 `98597f5f…d0107`）、`app.js`（`df72daad…7487b5a`）、`crypto.js`（`28bae3d8…6061bae`）。
- 部署后须贴：80/8443 双端口 curl 原文+HTTP 码、`密码生成器` 命中≥1、首页 href 含 `/password-generator/`、配套 JS/CSS 200、CSP 头、零内联零外链、console 0 error、产物 hash 三方比对；**布局修复后工具页 hash 应相对旧基线 `1f6dd1d8…75a6` 变化**。
- 清理旧窄版残留 `CpTC8AJz`/`Bm5zv59q`（S4 残留实体），勿整包 `rsync --delete` 覆盖、勿动 `/var/www/html` 旧侧。

### 6.3 issue 素材（交 github BOT，非本卡执行）
1. 本地 `main` 曾落后多个已完成且已上线的 worktree 修复（password 星号 `t_48be0dc4`、bot-context `t_24e014ff`）；从 main 直接构建会静默回退 —— 建议 CI 门禁断言 main 与线上关键 sha256 一致（上游 `t_4ea9e740` 亦提出）。
2. `README.md:32` 工具卡数量文案与 §Design constraints / check-dist 不一致（见 6.1）。

---

## 7. 明确结论

**放行 / 打回：放行（RELEASE_GATE=OPEN）。** 密码生成器布局修复在本地/预发环境的功能、四档响应式、可访问性、构建门禁与隐私门禁全部通过，未发现阻断性缺陷；站点侧允许交 ops 部署。生产发布仍须 ops 完成线上部署与双端口证据、并由 PM/站长最终批准。

**声明**：本报告真值（密码/密钥/个人信息）只出现长度、哈希前缀与一致性布尔，未打印任何值本身；隐私扫描真值零命中；未修改任何仓库文件、未部署、未发布、未操作 GitHub（GitHub 侧归 github BOT）。
