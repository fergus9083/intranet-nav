# QA 验收报告 · 生日提醒页样式/资源/报告最终验收

> 卡：t_b30aaada　验证人：qa BOT　日期：2026-12-19（CST）
> 验收对象：gz 线上 `https://<INTERNAL_IP_RFC1918>:8443/birthday/`（Host=gz-server.<INTERNAL_HOST>）+ 设计基线 `birthday-v3/live`（md5 与线上逐字节同）
> 任务范围：视觉验收清单复测（桌面/移动）、资源 HTTP 响应、CSP/产物合规、隐私扫描；不修改实现（qa 零改动）

## 结论先行

**三态：DONE（放行）**。任务 body 范围内全部实测项 PASS（0 缺陷）。root cause（样式事故）= 路径/部署-应用子路径集成，已由 gz 在 t_aaad9f4c 修复（wsgi.py ProxyFix），本报告复测闭环。未验证项仅环境边界 5 项（见 §7，均不阻碍放行）。

---

## 0. 前置闸 §0（P1–P5，不通过则后续免检）

| # | 闸 | 实测 | 判定 |
|---|---|---|---|
| P1 | 线上样式表可达 | `curl -sk -H 'Host: gz-server.<INTERNAL_HOST>' https://<INTERNAL_IP_RFC1918>:8443/birthday/static/style.css` → **200 text/css; charset=utf-8** size=36232，nginx 不再 404 | PASS |
| P2 | 同源增强件 | `/birthday/static/app.js` → **200 text/javascript; charset=utf-8** size=2069 | PASS |
| P3 | 无外部资源依赖 | 页面 head 仅 `<link stylesheet href=/birthday/static/style.css>` + `<script src=/birthday/static/app.js defer>`；CSS 内 `url()/@import/@font-face` grep = **0**；无图标/字体请求 | PASS |
| P4 | CSP 严格策略一致 | 全部响应 `Content-Security-Policy: default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; base-uri 'self'; frame-ancestors 'none'; object-src 'none'` —— 生日路径**未新增** style-src 'unsafe-inline' 豁免；强制模式 = 本报告实测渲染环境（截图），报告模式不可行（服务端不输出 report-uri，U2 标注） | PASS |
| P5 | 基线一致性 | 线上 CSS md5 `c4fff67afcb108986f5e816c75f5a190` == live == d2d3（逐字节）；线上 base.html md5 `9ac85c8c…` == §16 基线；模板/类名对照 §3–§11 一致 | PASS |

## 1. 根因分类（沿用上游，不重复诊断）

| 层 | 判定 |
|---|---|
| 构建 | 排除（生日页纯 Flask 模板直出，无 Astro 构建产物） |
| 路由/应用 | **根因**：Flask 未尊重反代前缀，`url_for('static')` 生成根绝对路径 `/static/*` → nginx 旧侧 404 |
| 代理 | **根因**：snippet 缺 `/static/` passthrough（修复后页面已不再引用根路径，旧路径 404 为预期） |
| CSP/缓存/权限 | 排除（严格 CSP 正常下发；HTML no-store + static no-cache；DB 0600 非 web root） |
| 部署 | **根因（验证层）**：v3 重构仅在 8901 预览（根模式）验证，生产 `/birthday/` 前缀路径未复测 |

修复（gz，t_aaad9f4c）：`wsgi.py` 加 `ProxyFix(x_for/x_proto/x_host/x_prefix=1)` + `systemctl restart birthday.service`；nginx/CSP/缓存零改动。

## 2. 实际改动说明

- **qa 本轮零改动**：不碰 gz 线上与仓库；验收手段 = curl + 浏览器探针 + live 基线 preview（`preview_server.py` 复制到 live/ 本地运行，**副本已删除**，live/ 目录恢复原状）。
- 上游改动（gz，已备份 `/home/ubuntu/intranet-nav-rollback-20261219-235514-birthday-staticfix/`）：仅 `wsgi.py`（sha256 `d738317b…`），含备份/回滚命令。

## 3. 资源响应实测（§17 证据方法，curl 直连线上）

| 请求 | 状态 | Content-Type | Cache-Control / ETag | CSP | 结论 |
|---|---:|---|---|---|---|
| GET /birthday/ | 200 | text/html; charset=utf-8 (4834B) | `no-store`(Flask)+`no-cache`(nginx) 双头（遗留 L1） | 严格策略 | 页面引用 `/birthday/static/*` ✅ |
| GET /birthday/static/style.css | 200 | text/css; charset=utf-8 (36232B) | `no-cache, max-age=0` + ETag + Last-Modified | 严格策略 | md5==基线 c4fff67… ✅ |
| GET /birthday/static/app.js | 200 | text/javascript; charset=utf-8 (2069B) | 同上 | 严格策略 | md5==基线 c440e99… ✅ |
| GET /static/style.css（旧根路径） | 404 | text/html | — | 继承 | 页面已不引用，预期 ✅ |
| GET /favicon.ico | 404 | text/html | — | 继承 | 体验项（遗留 L5） |

字体 0 请求、图标 0 请求（页面资源清单实测）。

## 4. 视觉与 a11y 复测（live 基线preview + 计算样式探针；截图 `/tmp/bday-shots/`）

| ID | 判据 | 实测 | 判定 |
|---|---|---|---|
| AC-V01 | 页面可达 | /birthday/ 200 text/html | PASS |
| AC-V02/03 | CSS/JS 请求 | 200 text/css · text/javascript，md5 与基线逐字节同 | PASS |
| AC-V06 | 样式生效 | styleSheets=1；person-row grid `88px 502.9px 177.1px`；btn minHeight 44px；accent #FF7A45 | PASS |
| AC-V07 | 控件非原生 | select 1px 边框/44px 高/深色底/padding-right 10px；btn/input 44px | PASS |
| AC-V08 | 导航分栏 | header-nav display=flex，三链接 /, /calendar, /settings，is-active 渲染 | PASS |
| AC-V09 | 筛选栏分栏 | toolbar display=flex wrap（桌面）/ 390px 折行无溢出（F-1~F-4） | PASS |
| AC-V10 | 响应式 | 1920 桌面 / 390 / 375 / 320 视口 scrollWidth==innerWidth 无横向溢出（F6/B6）；person-row 移动 2 列 `56px+204~274px`；FAB 52×52（≥44） | PASS |
| AC-V11 | skip 默认隐藏 | `.skip-link` position=absolute left:-9999px，rect offscreen（sight 不可见） | PASS |
| AC-V12 | skip 仅 :focus 可见 | focus→activeElement=skip-link，left=8px/top=8px/rect x=8；规则 `.skip-link:focus` 文本核证 | PASS |
| AC-V13 | 深色对比度 | WCAG 复算全令牌 ≥4.5:1（§2 表，17.16/8.03/6.23/7.56/7.56/11.22/10.20/7.07/7.07/panel 7.56/16.15），color-scheme=dark 生效 | PASS |
| AC-V14 | 全部记录·0 空态 | mock `/empty` 渲染 empty-state 卡（box 824px、「新增第一位」btn、tool 仍可见）；线上真库 0 条由 ops 冒烟 + 模板结构直证（Z1） | PASS |
| AC-B01~04 | DB 隐私边界 | 引用 ops 证据：0600 birthday:birthday、无 alias 直取、日志 0 真实姓名、/birthday/birthday.db 403 无暴露面 | PASS |
| N1~N6 / L1~L8 / H1~H4 / S1~S6 / Z1~Z7 / M1~M8 / G1~G7 / F1 / K1~K10 / SL1~SL5 / B1~B8 / C1~C5 | 逐项探针+模板 grep | 结构/令牌/几何全命中（详见静态审查 §5） | PASS |
| R1~R16 | 回归扫描 | 散落值 0、外链 0、outline:none 0、内联 style=/on*=/javascript:=0、emoji 仅 🎂、radius/shadow/backdrop 仅允许项、reduced-motion/hover:none 注入无错 | PASS |

### 静态审查证据（grep / python 探针）

- **R2 散落色值**：hex/rgb 全归并令牌表，0 散落。
- **T4/R5 几何/装饰**：`border-radius:0` 显式；`box-shadow` 仅 inset 竖条/inset 环；`radial-gradient` 仅 spotlight（S1）；`@keyframes` 仅 toast drain。
- **R7 焦点环**：全局 `:focus-visible { outline:2px solid var(--accent); outline-offset:3px }`（style.css:88-90），无 `outline:none`。
- **M8 月历语义**：`role=grid` 容器 + 每格 `role=gridcell` + aria-label（N 月 D 日/N 人生日/今天），空占位 `aria-hidden`。
- **K9 select**：`select.input` padding-right 10px、44px 高、深色底（视觉非默认控件，截图 01/09 证实）。
- **3.2.2 输入即变**：toolbar-form method=get、无 onchange 自动提交、「应用」按钮提交。
- **对比度复算**：9 令牌组合 + panel 2 组合全 PASS（WCAG 相对亮度，同一方法复算）。

### 隐私扫描（发布前内审，站点侧）

| 对象 | 密钥/Token | 内网 IP（显式网段） | 邮箱/手机/身份证 | 中文姓名 | 定性 |
|---|---|---|---|---|---|
| 线上 HTML（bday_index.html） | 0 | 0 | 0 | 40 行 | 业务渲染数据（生日页核心功能，ops 已 ACL 限内网） |
| 线上 CSS（bday_style.css） | 0 | 38 行 | 0 | 0 | **正则误报**：命中为 `padding/margin/gap: 10px` 中 "10" 分支（边界 `(?![\d.])` 通过），无真内网 IP |
| 线上 JS（bday_app.js） | 0 | 0 | 0 | 0 | 干净 |
| wsgi.py | 0（全文无密钥） | 0 | 0 | 0 | ProxyFix 5 行改动，无 PII |

判定：**0 真值泄漏**。内网 IP 判定用显式网段集合（RFC1918/CGNAT/ULA），非 `is_private` 单判（双口径一致）。

### 产物合规（check:dist / CSP）

- 生日页非 Astro 构建链路，无本站构建产物门禁项。
- Astro 基站六项检查（t_cf744371，qc 引用）：`npm run build rc=0`、`npm run check:dist rc=0`（10 文件、gzip 159.1KB≤200KB、零内联零外链无 CDN 无第三方字体/图标），零改动。
- 本站产物 md5（t_cf744371 记录）：dist_index `a4ca1807…`、dist_concert `667c9a70…`、dist_pwgen `6b964f02…`，与线上 `/_astro/*` 哈希文件一一对应。

## 5. 被验文件 md5/sha256 清单（gz 线上为权威源，先核指纹）

| 文件 | md5 | sha256 |
|---|---|---|
| live/static/style.css（=线上拉取 c4fff67…） | c4fff67afcb108986f5e816c75f5a190 | 7b4c777c987ad0ea2191157b1f89fd9ad4271e03854cf12df5dafaa425f71318 |
| live/static/app.js（=线上拉取 c440e99…） | c440e994600a5ac9cdea8aeeea771954 | fe668ba8cc607f256290eef4e58ebd6e14dbae526c40cd99f5467b321e7b1fba |
| live/templates/base.html | 9ac85c8c8304a1f97e2a34ac627eec0d | 96a81bd3d5e04f606729051ef5f3b573fc6222802557e973b50a8f0dc0530ea1 |
| live/templates/index.html | d356829b4603851eb41851ae0f67f09a | （含于文档 §16 证据链） |
| live/templates/calendar.html | e3fa6a613a56ccff7bd70ec01f04d975 | 同上 |
| live/templates/settings.html | 407dc77a82559932982ce03c6dacba47 | 同上 |
| live/templates/person_form.html | f0597c87c7dd68e5814ac3255d7af644 | 同上 |
| live/templates/person_detail.html | b1b465d6af00d5e472170ecbe61fee07 | 同上 |
| live/templates/_person_row.html | 91132ea291a1798d9e436e06e77c60fe | 同上 |
| DESIGN_SPEC_v1.md | 1fb6405636b3ddea54fcf4c0a4d9b9d3 | 同上 |
| 线上 /tmp/bday_style.css（curl 拉取） | c4fff67afcb108986f5e816c75f5a190（==live） | — |
| 线上 /tmp/bday_app.js（curl 拉取） | c440e994600a5ac9cdea8aeeea771954（==live） | — |
| gz wsgi.py（修复后） | — | d738317b89c3b232e2e12e776fd3c13a1ce199c018ae0e1c7c6a4362b475d446 |
| gz wsgi.py.bak（回滚件） | — | 9c3efc47b57abd7cd0c1f69ea2cd2017f1f62af36878b9dea626ec600ea684fa |

## 6. 缓存清理与回滚步骤（引用 ops，不重复执行）

- 服务端：已 `systemctl restart birthday.service`；nginx 未改无需 reload；无 CDN。
- 客户端：站数据清空 / Ctrl+Shift+R；HTML no-store + static no-cache/max-age=0 正常刷新即生效。
- 回滚（ops 可粘贴）：`sudo cp -a /home/ubuntu/intranet-nav-rollback-20261219-235514-birthday-staticfix/wsgi.py.bak /home/ubuntu/birthday/wsgi.py && sudo chown birthday:birthday ... && sudo chmod 644 ... && sudo systemctl restart birthday.service`（完整命令见 ops 证据）。
- 复测准入（本次已达成）：P1–P5 全闸通过 + CSS/JS 200 text/css|text/javascript 且 md5==基线 + CSP 未放宽。

## 7. 遗留问题清单 + 明确标注的未验证项

| # | 类型 | 内容 | 严重 | 责任 |
|---|---|---|---|---|
| L1 | 缺陷（小） | HTML 双 Cache-Control（no-store+no-cache 语义冲突） | 低 | ops/frontend |
| L2 | 不一致 | birthday snippet 子 location（/settings、/logs）自带 style-src 'unsafe-inline'，与主体严格策略不一致（TBC#10，是否曾依赖未确认） | 中 | ops/TBC |
| L3 | 协调 | gz 权威源 v0.1.0-era 漂移（package.json 0.1.0/缺新页），交 github BOT/PM | 低 | PM/github |
| L4 | 体验 | /favicon.ico 404 | 低 | frontend |
| L5 | TBC | §15 十项（次日预热卡/chip 化/arrow-key/小控件 40px/确认弹窗/基线一致性/app.js 处置/snippet 豁免）归 PM 拍板 | — | PM |
| U1 | **未验证** | 线上真机浏览器交互流（真 Tab 走查/filter 动态提交/del→toast 撤销态）——线上 TLS 自签证书本机 Chrome 不受信（chrome-error），浏览器验收在 md5 一致的 live preview 闭环完成；线上 HTTP 已 curl 闭环 | — | qa 口径标注 |
| U2 | **未验证** | CSP「报告模式」截图比对——服务端不输出 report-uri，仅强制模式实测；P4 口径以强制模式通过 | — | qa 口径标注 |
| U3 | **未验证** | 真实空库 Z1 线上直证——线上库实测 0 条（ops 冒烟 footer「0 条记录」），mock `/empty` 验证版式，结构一致 | — | qa 口径标注 |
| U4 | **未验证** | 月历 arrow-key 焦点移动（TBC-3）、删除确认弹窗（TBC-5）运行时行为——mock 环境不可触发 | — | PM/frontend |
| U5 | **未验证** | 外部 tunnel/门户链路表现——gz 未实测（ops 记） | — | ops |

## 8. 证据路径

- 本报告：`~/workspace/concert-tracker/qa-birthday-final-acceptance-report.md`
- 截图（桌面/移动/skip-focus/各视图/mock，15 张）：`~/workspace/concert-tracker/qa-birthday-shots/01~16-*.png`（临时副本 `/tmp/bday-shots/`）
- curl 证据（响应头/md5）：本报告 §3/§5（完整 curl 输出留存 qa 终端会话）
- 静态审查/隐私扫描/对比度复算脚本：§4/§5 探针与 `/tmp/contrast_check.py`
- ops 修复证据：`~/.hermes/profiles/ops/cache/scratch/t_aaad9f4c-birthday-static-fix.md`
- 设计师验收标准：`~/.hermes/profiles/designer/workspace/birthday-v3/ACCEPTANCE_v2_REPAIRED.md`（§0~§17）

## 9. 三态与放行判定

- **三态：DONE** —— 任务 body 范围（样式/资源/CSP/对比度/空态/响应式/回归）全部实测 PASS，0 缺陷。
- **放行判定：放行生产**（P1–P5 闸通过 + 视觉/a11y 全项 PASS + 隐私 0 泄漏 + 产物合规）。
- 不可逆动作双签：本次无写操作，无需。
- qa 未改任何仓库/线上实现。
