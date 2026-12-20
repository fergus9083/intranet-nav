# 生日提醒 · 列表页重构 — B7/A1/A6 修复后 QA 门禁复测报告（t_6eb5b882）

## 0. 三态与放行结论（首段固定）

**三态：DONE** — 复测项全部实跑，无未完成项；未复用 t_8e11c29d 任何旧结论。
**被验对象结论：GO（release_gate=OPEN）** — 原 NO-GO 的 3 项 FAIL（B7 阻断、A1/A6 HIGH）已全部由独立实测确认闭合；保回归/硬约束/线上实测全部 PASS。可解锁 ops 部署卡 t_08031852（生产发布最终批准仍属 PM/站长）。

- 报告绝对路径：`<LOCAL_PATH><KANBAN_PATH>`
- 报告 size/sha256：见同目录 `birthday-retest-FINAL-QA-report.md.sha256`（报告不自含哈希）
- 证据根目录：`<LOCAL_PATH><KANBAN_PATH>`
- run_id/nonce：`qa-t6eb5b882-r20261220T161938Z-de21be64`
- 执行时间：2026-12-21 00:19–00:27 CST；QA 会话：独立 Chrome 159 空 profile（独立 CDP 端口 9333/9334/9335）、独立 nonce；未采信 frontend 自报作为判定输入。
- 原始 NO-GO 依据：t_8e11c29d 47 项 PASS39/FAIL3，报告 sha256 前缀 `22923328…bfa0`。

---

## 1. 被验文件与哈希清单（只读核验，无值输出）

| 文件 | 来源 | size(B) | md5 | sha256 | 判定 |
|---|---|---|---|---|---|
| `<APP_ROOT>` | gz 权威源 | 47292 | `2b8efeee8443077bf6ca466296d189d9` | `900be86448b65f9ded58e62dcf5ceaa29822661b8715a023f9eeef914f176b92` | 与 t_9ea20b92 交付值一致 |
| 同上（线上 80 / 8443 `/birthday/static/style.css`） | 线上双端口 | 47292 | `2b8efeee8443077bf6ca466296d189d9` | `900be864…f176b92` | 与磁盘字节一致 |
| `<APP_ROOT>` | gz 权威源 | 2069 | `c440e994600a5ac9cdea8aeeea771954` | `fe668ba8…e7b1fba` | 未改动（= QA 基线锚点） |
| 线上 app.js（双端口） | 线上 | 2069 | `c440e994600a5ac9cdea8aeeea771954` | — | 一致 |
| `base-v2.css` / `scripts/check-dist.mjs`（同步源） | gz repo | — | `71907fb0578a327391094a47b6c6a73d` / `b261d3c05607c7d512692a8cffd18d46` | — | 与原始基线一致 |
| rollback 备份 | gz | — | — | — | `style.css.bak.*` 计数 3，存在可回滚 |

**diff-set**：仅 `style.css` 为 rework 变更；`app.js` 哈希未变；`app/templates/*.html` 与 `app/static/app.js` 在 style.css 变更时刻（00:13:37）之后的新文件计数 **0**；GET 参数 `q/sort/group/pinned` 在模板中计数 8/12/7/3，路由与模板钩子未改。备份 3 份，回滚 `cp <APP_ROOT><tag> <APP_ROOT>`。

---

## 2. 硬性复测项逐项判定

### 2.1 B7 — ≤720px 列漂移（原阻断）→ **PASS**

- 查询口径：独立 Chrome 注入 4 条长短徽标混合合成行（徽标文案「今天 / 3 天后 / 还有 120 天 / 超出范围」，实测徽标盒宽 40 / 53.25 / 66.36 / 62px，证明内容宽度确有差异），在 390/375/600/720/721 五档用 `Emulation.setDeviceMetricsOverride` 定宽，逐行取 `.person-name`/`.group-tag`/`.row-actions`/`.person-countdown`/`.badge` 的 `getBoundingClientRect().left`，求 `max−min`。
- 实测：五档三字段 left 极差全部 **0px**（≤1px）。390/375：`grid-template-columns=72px …`；600/720：`72px …`；721：`88px …`（桌面三列）。各档 `scrollWidth ≤ innerWidth`（375≤390、360≤375、585≤600、705≤720、706≤721），无横向溢出。
- 修复方案核验（结构）：`--badge-slot:72px`；≤720px `.person-row` 为 `grid-template-columns: var(--badge-slot) minmax(0,1fr)`，**首列固定槽、非 max-content**。CSS 中残留的 `max-content` 位于工具栏栅格与 ≥721px 的桌面行第三列（原始即 PASS），不在 ≤720px 的漂移首列。
- 证据：`bbox/RETEST-ALL.json`（sections.B7）、`bbox/SHOTS.json`、`shot/t6-rows-{390,375,600,720,721}.png`、`verify/cdp_qa_t6.py`。
- 看图笔录：`t6-rows-390.png` 四行的姓名/分组/编辑删除均在三条直列上，无重叠/截断/溢出；`t6-rows-721.png` 四行徽标槽/姓名/分组/操作全列对齐，长分组省略但不溢出。**视觉误报已换方法复核**：初看「首行徽标左缘偏左」经 DOM 复核为假阳性——四枚徽标盒 left 全为 29px、`.person-countdown` left 全为 29px、margin 全 0；差异来自徽标变体填充/描边不同（实心 lime vs 透明描边）及 `.badge-later` 的 `padding:4px 0px`，属视觉观感非几何漂移。按硬 FAIL 规则无塌陷/遮挡/比例失真/文字图形冲突。

### 2.2 A1/A6 — 外层 token 同轨（原 HIGH）→ **PASS**

- 查询口径：三页（`/`、`/concert-tracker/`、`/birthday/`）逐页 `getComputedStyle(document.documentElement).getPropertyValue(t).trim()`，比较 10 个同名 token（任务要求 8 个，实取 10 个）；判据为**计算值逐字相等**，不以「对比度达标」替代。
- 实测：**10/10 完全一致**，差异列表 `[]`。`--bg=#050506`、`--text=#f4f4f2`、`--accent=#d6ff4b`、`--panel=#0a0a0b`、`--space-1/2/3=8/13/21px`、`--radius=10px`，两字体栈整串一致。三页 console error 均 0。
- 证据：`bbox/RETEST-ALL.json`（sections.A1_A6）、`shot/t6-{home,concert,birthday}-1280.png`、`verify/cdp_qa_t6.py`。
- 看图笔录：首页与演唱会页为近黑底+柠檬绿点缀；生日页同为近黑底+柠檬绿点缀、圆角控件、**无橙色残留**，并排切换无「换站点」割裂。视觉判读只作补充，同轨判定以计算值为准。

### 2.3 保回归 BLK-1~4 / C8 / G1~G5 → **PASS**

| 编号 | 判定 | 查询口径与实测 |
|---|---|---|
| BLK-1 中轴线共线 | PASS | 1920：`#q/#sort/#group/.check-label/.btn` cy 全 337.56，极差 0px；390/375 整组纵向折行，逐行内（`.check-label` 与 `.btn` cy 均 610.16）极差 0px。跨行 cy 差系堆叠，非错位 |
| BLK-2 控件等高 | PASS | 控件盒（input/select/`.check-label`/`.btn`）h 全 44px，极差 0px；bottom 极差 0px（1920） |
| BLK-3 label 基线 | PASS | 各字段 `label.bottom − control.cy = −26px` 恒定，跨字段极差 0px（1920/390/375） |
| BLK-4 无横向滚动 | PASS | 1920/390/375：`scrollWidth ≤ innerWidth`（1905≤1920、375≤390、360≤375） |
| C8 暗色双路径 | PASS | `prefers-color-scheme:dark` 下 `color-scheme=dark`、bg `rgb(5,5,6)`；对比度 正文/bg **18.50**、muted/bg **6.49**、accent/bg **17.72**、输入框边框/panel **3.72**、徽标 ink/bg **17.01**（:1），均达 AA 门槛（正文 4.5 / UI 3.0） |
| G1 check:dist | PASS | 隔离目录从 gz 权威源 rsync 重建：`npm run build` rc=0（21 页）、`npm run check:dist` rc=0（29 文件：21 HTML/5 CSS/3 JS；无内联无外链；核心 gzip 94.2KB≤200KB；六 href）；`npm test` rc=0（43/43）。生日产物 3 文件另跑 `check-dist.mjs` rc=0 |
| G2 CSP | PASS | 80 与 8443 两端口 `/birthday/` 均返回严格 CSP：`default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; base-uri 'self'; frame-ancestors 'none'; object-src 'none'`，零 unsafe-inline/eval |
| G3 零内联 | PASS | 线上 HTML：`<style>` 0、`on*` 0、`style=` 0；CDP `document.querySelectorAll('[style]').length=0` |
| G4 零外链 | PASS | HTML/CSS/JS 的 `https?:\/\/`/`//cdn`/`@import`/`url(http` 命中 0；唯一 `<script src="/birthday/static/app.js" defer>` 为同源资源（200），非外链 |
| G5 隐私双方法 | PASS | 32 份构建产物（dist 29 + 生日 3）、14 类检测器构造假样本自检 **14/14 命中**；实际命中 **0**；IPv4 显式网段集合（RFC1918/CGNAT/ULA/回环/链路本地/this-net/文档/组播/保留）双方法 A(正则+CIDR 成员) 与 B(分词+ip_address 解析) 分桶均空，A/B 总数 0；`is_private` 仅交叉核对（explicit=PUBLIC 且 is_private=True 差异计数 0），未作单判；**真值零输出** |

证据：`bbox/RETEST-ALL.json`、`reports/{build_stdout,check_dist_stdout,npm_test_stdout,birthday_check_dist,dist_inventory,privacy_scan}.*`、`verify/{cdp_qa_t6,privacy_scan_t6}.py`。

### 2.4 硬约束复核 → **PASS**

- B1 双固定行：`gridTemplateRows="16px 44px"`、`rowGap=4px`、label h=16px、control h=44px，1920/390/375 三档一致，未被 token 重映射破坏。
- 暗色对比度：见 C8，全 AA；徽标 ink/bg 17.01:1 已按「徽标自身 color vs 自身 background」正确配对复测（非与 body bg 错配）。
- app.js 与模板钩子/GET 参数/路由：app.js md5 未变；模板与静态文件新文件计数 0；q/sort/group/pinned 计数非零；路由未改。
- 零内联零外链：见 G3/G4，仍成立。
- 后端附加项（只读轻查）：DB 位于 `<APP_ROOT>`（mode 700，`birthday:birthday`），非 web root（`/var/www/base`、`/var/www/html`）；`app/repositories/db.py` 含 chmod 0600 逻辑 2 处；当前 nginx 配置中 `alias` 仅指向 go-quota/ai-radar 的**单文件 JSON**（并有 `/data/` deny），无 `/birthday/data` 直取；app 目录 `.log` 文件计数 0。

### 2.5 线上实测 → **PASS**

| 项 | 80 | 8443 |
|---|---|---|
| `/birthday/` HTTP / size | 200 / 4834B | 200 / 4834B |
| 关键字「生日提醒」计数 | 2 | 2 |
| 首页 `/` href 含 `/birthday/` | 1 | 1 |
| CSS / JS HTTP | 200 / 200 | 200 / 200 |
| CSS md5 / sha256 | `2b8efeee…` / `900be864…` | 同左（与权威磁盘一致） |
| JS md5 | `c440e994…` | 同左 |
| CSP 头 | 存在（严格） | 存在（严格） |
| console error | 0 | 0（CDP 三页同会话计 0） |

产物 sha256 与线上一致：`authoritative-style.css` sha256 `900be86448b65f9ded58e62dcf5ceaa29822661b8715a023f9eeef914f176b92` = 线上 CSS 同值；dist 29 文件清单见 `reports/dist_inventory.txt`。

---

## 3. 原始 FAIL 闭合对照

| 原编号 | 原判定 | 复测结论 | 闭合依据 |
|---|---|---|---|
| DEF-01 / B7（阻断） | FAIL，10.36px 列漂移 | **闭合 → PASS** | ≤720px 固定 `--badge-slot:72px`；五档三字段 left 极差全 0px |
| DEF-02 / A1+A6（HIGH） | FAIL，6/8 token 不同轨 | **闭合 → PASS** | 三页 10/10 同名 token 计算值完全一致，含两字体栈 |
| DEF-03 / B11 FAB（MED 观察） | 观察项，不单独卡发布 | 未纳入放行判定 | 本次仅 CSS token 对齐，未改 FAB 结构；末行净空判定沿用原始 PASS，不新增 FAIL |

**汇总**：本轮复测项全部 PASS，0 FAIL，0 PARTIAL，0 BLOCKED。

---

## 4. 通过项清单（可直接引用）

1. B7：390/375/600/720/721 五档、4 条长短徽标混合行、三字段 left 极差全 0px，固定 badge slot 生效，无 max-content 首列。
2. A1/A6：三页 10/10 同名 token 计算值一致；视觉并排同轨、无橙色残留。
3. BLK-1~4：共线/等高/基线/无横向滚动极差全 0px（窄屏逐行口径）。
4. C8/G1~G5：暗色全 AA；build rc=0、check:dist rc=0、npm test 43/43、生日产物 rc=0；CSP 严格；零内联零外链；隐私 14/14 自检 + 0 命中 + 双方法网段空。
5. B1：16px+4px+44px 双固定行未破坏；app.js/模板/GET/路由未改。
6. 线上：双端口 200 + 关键字计数 + 首页入口 + CSS/JS 200 + 哈希一致 + CSP + console 0。
7. 后端附加：DB 非 web root、目录 700、db.py chmod 0600、无生日 data alias、无 app 日志。

---

## 5. 放行与移交

- **站点侧**：`RELEASE_GATE=OPEN`，**GO**。交 ops 部署卡 `t_08031852`；PM 负责最终批准生产发布。QA 本卡只判定，未部署、未改生产数据/密钥。
- **通知**：报告路径、证据目录、通过项清单已同步至 ops 部署卡评论。
- **issue 素材（交 github BOT，未直接发声）**：① 徽标变体填充/描边差异会在缩放截图上造成「左缘参差」视觉误报，建议视觉回归统一量化 DOM left 而非肉眼；② `check-dist` 文件数在并行卡间 9→29 与源码字体栈多行致计算值含换行两坑，建议纳入「按计算值比对 + 单行 token」规范。
- **隐私声明**：全过程真值/密钥/PII 零输出；隐私扫描仅输出文件/类型/次数/行号；网段判定用显式 CIDR 集合 + 双方法，`is_private` 未作单判；未修改任何生产数据/密钥，未发布；仓库未被本卡改动。
- **签署**：QA=`qa`；日期=2026-12-21；证据目录=上示 run_id 绝对路径；报告 sha256=见 sidecar。

**声明**：本报告仅验收与取证；截图均为构建/线上产物在真实浏览器（独立会话）的渲染，无 AI/生成图替代；结论独立得出，未将 frontend 自报作为唯一输入。
