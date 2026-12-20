# QA 验收报告 · 生日提醒页渲染修复最终验收（发布候选）

> 卡：t_411b57ac　验证人：qa BOT　日期：2026-12-19（CST）
> 验收对象：gz 线上生产路径 `https://<INTERNAL_IP_RFC1918>:8443/birthday/`（自托管生日提醒 Flask 应用，nginx `/birthday/` 代理 → 127.0.0.1:8001）
> 结论先行：**生产路径实测 CSS/JS 全链 404，页面处于无样式回退状态；skip link 直接可见、链接/按钮/select 全部原生默认、导航与筛选栏未分栏。判定 FAIL，不放行，打回 frontend 修复后复测。** 验收执行本身完成（见下），视觉深项（对比度/分栏排版/skip focus 深色态）因样式缺失无法评估，列为修复后复测项。

---

## 0. 被验文件 md5 / sha256（gz 线上为权威源，先核指纹再认定）

| 文件（gz） | md5 | sha256 |
|---|---|---|
| /home/ubuntu/birthday/app/templates/base.html | 9ac85c8c8304a1f97e2a34ac627eec0d | 96a81bd3d5e04f606729051ef5f3b573fc6222802557e973b50a8f0dc0530ea1 |
| /home/ubuntu/birthday/app/web/__init__.py | 126493e7d9914fa629e83dc82ff8b8a3 | bdb0e14c992a7dcd27bee5c3455561918d0609a30d854e0f5cfba0e3f55b3554 |
| /home/ubuntu/birthday/app/config/__init__.py | 6224469c97ee246a64bf00c207b52db5 | eddd903ad510aa2038d2298a98562efea4bb0e1aee5dd8d2403ac9d70ce89e2e |
| /home/ubuntu/birthday/app/static/style.css | c4fff67afcb108986f5e816c75f5a190 | 7b4c777c987ad0ea2191157b1f89fd9ad4271e03854cf12df5dafaa425f71318 |
| /home/ubuntu/birthday/app/static/app.js | c440e994600a5ac9cdea8aeeea771954 | fe668ba8cc607f256290eef4e58ebd6e14dbae526c40cd99f5467b321e7b1fba |
| /home/ubuntu/birthday/app/web/routes.py | c70cf142768e419248785a411c2fa0a0 | 06e4b3f8f32542431a3f92c9a46562447341655ae8f0055d467657bb5c290683 |
| /etc/nginx/snippets/birthday-v2.1-location.conf | 6825107955c9c37a402df48920d385e7 | 080fdd727d0c51cc1164148bc909ec23b471d0b0e9a2f976e120d5e574bdc73d |
| /etc/nginx/sites-enabled/intranet-nav | eb442df751f15c41ae052f52bbe3436b | f624c144edcc0fbe1448868c011b210c4f47c6ad445dd692372bf515219ffca0 |

浏览器侧证据（本机 qa-evidence，截图即无样式回退实况）：
- shot-birthday-desktop-unstyled.png md5=7d4c0f47…（本报告落盘时复核）
- shot-birthday-mobile-unstyled.png md5=5626cc3f467b9859707eaee2c55d4f7d

## A. 根因分类（构建 / 路由 / 代理 / CSP / 缓存 / 部署）

| 层 | 判定 | 证据 |
|---|---|---|
| 构建 | **排除** | 生日页非 Astro 构建链路，纯 Flask 模板直出；无构建产物门禁项 |
| 路由 | **根因（应用层）** | Flask 未做前缀适配：无 SCRIPT_NAME、无 ProxyFix；`url_for('static', …)` 与反向链接全部生成根绝对路径（`/static/style.css`、`/calendar`、`/settings`、`/persons/new`），置于 `/birthday/` 代理后全部错位 |
| 代理 | **根因（nginx 层）** | `birthday-v2.1-location.conf` 仅含 `/birthday/*` 片段：`rewrite ^/birthday/(.*)$ /$1 break` + `proxy_pass 127.0.0.1:8001`；无 `/static/`（或其他根绝对路径）兜底 location；浏览器对根绝对路径请求落到 `location /`（root `/var/www/html`）→ 404 |
| CSP | **排除** | server 级严格 CSP（`default-src 'self'; style-src 'self'; script-src 'self'`）随响应正常下发；CSS failure 是 404 不是 CSP 拦截；`style-src 'self'` 与同源样式表语义一致 |
| 缓存 | **排除** | HTML `Cache-Control: no-store`（Flask after_request）+ nginx `no-cache`；静态 `no-cache, max-age=0` + ETag 正常；无代理缓存层，无 stale 现象 |
| 部署 | **根因（验证层错误 + 未提交）** | 修复（v3 重构 UI）在预览服务 8901（根模式）验证通过——根模式下根绝对路径恰好成立；生产代理路径未做等价验证；v3 重构代码未提交 git（HEAD `dcb0246` v2.2.0 vs 工作树 v3.0.0，85 条脏/未入文件） |

**根因一句话**：v3 前端修复把 UI 重写了一遍，但没解决「应用运行于 `/birthday/` 前缀代理之后、URL 全部根绝对生成」这一代理适配问题；开发/预览环境（根模式）下问题不可见，修复只在预览路径验证过，生产路径从未复测。

## B. 实际受影响文件与配置改动

- `app/templates/base.html`（M，v3 重写）— `<link href="{{ url_for('static','style.css') }}">`、导航锚点同；资产内容本身正确（`.skip-link{position:absolute;left:-9999px}` 等规则齐全）
- `app/web/__init__.py`（M）— `create_app()` 无 ProxyFix / SCRIPT_NAME 适配
- `app/config/__init__.py`（M）— 无 URL 前缀相关配置
- `app/static/style.css`、`app/static/app.js`（新文件，未入 git）
- `app/web/routes.py`（M vs HEAD）— 无 static/prefix 相关改动
- `/etc/nginx/snippets/birthday-v2.1-location.conf` + `sites-enabled/intranet-nav` — `/birthday/` 代理（rewrite 剥前缀）+ 5 个安全头；**无 `/static/` location**；`server root /var/www/html`（无 `/var/www/html/static` 目录）
- 运行环境（进程 environ，密钥已打码）：`BIRTHDAY_ENV=production`、`BIRTHDAY_HOME=/home/ubuntu/birthday`、`BIRTHDAY_AUTH_DISABLED=1`、`BIRTHDAY_DB=/home/ubuntu/birthday/data/birthday.db`；**无 SCRIPT_NAME/前缀项**
- gunicorn 进程：自 2026-12-19 15:56 运行于 127.0.0.1:8001（systemd `birthday.service`，EnvironmentFile=/etc/birthday/env）

## C. HTTP 状态码与响应头实测

| 请求 | 状态 | Content-Type | Cache-Control | ETag / Last-Modified | CSP / 其他安全头 |
|---|---|---|---|---|---|
| GET /birthday/ （页） | 200 | text/html; charset=utf-8 | `no-store`（Flask）+ `no-cache`（nginx server 级）——**双 Cache-Control 头，小缺陷** | — | 严格 CSP + nosniff + X-Frame DENY + Referrer-Policy |
| GET /birthday/static/style.css | 200 | text/css; charset=utf-8 | `no-cache`（nginx）+ `no-cache, max-age=0`（Flask，双头） | ETag `"1797661433.0-36232-1488916527"` + Last-Modified | 严格 CSP 继承 |
| GET /birthday/static/app.js | 200 | text/javascript; charset=utf-8 | 同上双头 | ETag | 同上 |
| **GET /static/style.css（浏览器真实路径）** | **404** | text/html; charset=utf-8 | — | — | 安全头继承（404 亦带 CSP） |
| GET /static/app.js | **404** | text/html | — | — | 同上 |
| GET /favicon.ico | 404 | text/html | — | — | 同上（页面无图标引用，纯体验项） |
| GET /birthday/birthday.db | 404 | — | — | — | 数据未暴露 |
| GET /birthday/logs、/birthday/settings | 403 | text/html | — | — | CGNAT 白名单外正常拒绝（allow 127.0.0.1 + <INTERNAL_IP_CGNAT>/10） |

页面资源清单（实测）：仅 `/static/style.css` + `/static/app.js` + 导航锚点；**字体 0 请求、图标 0 请求**（资产本身无第三方字体/图标）。

## D. 桌面 / 移动端截图与无样式回退确认

- 桌面 1920×1080（证据 `shot-birthday-desktop-unstyled.png`）：完整无样式回退——skip link「跳到主要内容」直接可见于 page 顶部；全部内容纵向单列堆叠；原生 select/checkbox/按钮未装饰；「全部记录 · 0」空状态以原始文本呈现；页脚 `birthday-v3 · 0 条记录 · 今日判定 Asia/Shanghai`
- 移动 390×844@dpr3（证据 `shot-birthday-mobile-unstyled.png`）：同源无样式回退；无横向溢出（docScrollWidth=390=innerWidth，未样式页面 trivial）
- **结论：样式未生效确认（CSS 未应用），非样式文件缺失而是路径 404**

## E. 逐项验收判据

| ID | 判据 | 实测 | 判定 |
|---|---|---|---|
| AC-V01 页面可达 | /birthday/ 200 | 200 text/html | **PASS** |
| AC-V02 CSS 请求状态码 | CSS=200 text/css | 浏览器真实路径 `/static/style.css` → **404 text/html**；仅前缀路径 `/birthday/static/style.css` → 200 | **FAIL** |
| AC-V03 JS 请求状态码 | JS=200 text/javascript | `/static/app.js` → **404**；`/birthday/static/app.js` → 200 | **FAIL** |
| AC-V04 字体/图标 | 记录请求 | 页面 0 字体、0 图标引用 | PASS（无此层风险） |
| AC-V05 响应头 Cache-Control/ETag/CSP | 记录 | 页 no-store+no-cache 双头（小缺陷）；CSS/JS ETag+no-cache；严格 CSP 下发正常 | **FAIL**（CSS/JS 404 使头证据失去意义；双 Cache-Control 记遗留） |
| AC-V06 样式生效 | 计算样式 ≠ UA 默认 | styleSheets 实际生效规则 0（sheet 跨域不可读 + 内容型为 404 HTML）；截图像素级无样式 | **FAIL** |
| AC-V07 链接/按钮/select 非原生 | 计算样式 | select appearance=auto 直角 1px；a.btn display:inline padding:0 bg:transparent；纯 UA 外观 | **FAIL** |
| AC-V08 导航分栏 | 计算样式 | header/site-header display:block；nav-link 3 个纵向堆叠 | **FAIL** |
| AC-V09 筛选栏分栏 | 计算样式 | toolbar/toolbar-row display:block、grid-template-columns=none | **FAIL** |
| AC-V10 响应式 | 多视口 | 未样式页面 trivial 无溢出；分栏/触控目标无法评估 | **BLOCKED**（待样式恢复后复测） |
| AC-V11 skip link 默认隐藏 | 计算样式 | `.skip-link` position=static、可见矩形 96×22 @ top=8；CSS 内规则正确（left:-9999px）但未加载 | **FAIL** |
| AC-V12 skip focus 可见 | :focus-visible | CSS 内 `:focus-visible` outline=2px accent 且 `.skip-link:focus{left:8px;top:8px}` 规则齐备；无样式态无法演示 | **BLOCKED**（待样式恢复后复测） |
| AC-V13 深色主题对比度 | 计算颜色 | meta color-scheme=dark 存在；实际前景/背景无法评估（无样式） | **BLOCKED**（待样式恢复后复测） |
| AC-V14 「全部记录 · 0」空状态卡片 | DOM+样式 | `.empty-state/.today-empty` 及「全部记录 · 0」文本在 DOM 正常；卡片排版无法评估 | **BLOCKED**（待样式恢复后复测） |
| AC-V15 深色/夜间模式切换 | JS | app.js 404，交互不可验 | **FAIL** |
| AC-B01 DB 非 web root | 路径 | `/home/ubuntu/birthday/data/birthday.db`，nginx root `/var/www/html`，无 alias 指向数据目录 | **PASS** |
| AC-B02 DB 文件权限 | stat | 0600 birthday:birthday（目录 0700） | **PASS** |
| AC-B03 日志无真实姓名 | journal | GET 参数检索中文姓名命中 0 | **PASS** |
| AC-B04 无数据 alias 直取 | nginx | 无 birthday 数据 alias；`/birthday/birthday.db` 404 | **PASS** |

## F. 缓存清理与回滚步骤

- **缓存清理**：生产无 nginx proxy_cache；静态由 Flask `send_file` 直出（no-cache+ETag）；HTML no-store。浏览器侧如需硬刷：站数据清空 / Ctrl+Shift+R。**无需服务器端 purge**
- **回滚（ops 执行）**：
  1. 代码：`cd /home/ubuntu/birthday && git checkout dcb0246 -- .`（HEAD v2.2.0）或还原 `_backup_v2_app_20261219/`；**注意工作树 85 条脏文件为未提交重构，回滚即版本级回退**
  2. 配置：`/etc/nginx/snippets/birthday-v2.1-location.conf` 与 `sites-enabled/intranet-nav` 回退至 v2.1 形态（备份见 `sites-available/gz-intranet.bak*`）
  3. 重启：`systemctl restart birthday.service`（EnvironmentFile=/etc/birthday/env）
  4. 数据：`data/birthday.db` 由 birthday-backup.timer 每日 03:15 备份（sqlite .backup+sha256），本次改动零数据写操作，无需 DB 恢复
- **复测准入（frontend 修复后）**：修复须覆盖生产代理路径（应用层 SCRIPT_NAME/ProxyFix 或 nginx 增加根绝对路径 location 兜底），并同步验证 8901 预览与 8443 生产两条路径； QA 复测门槛 = AC-V02/V03/V06/V07/V08/V09/V11 转 PASS 且 AC-V10/V12/V13/V14 完成评估

## G. 遗留问题与明确标注的未确认细节

1. **进程残留**：`preview_server.py`（8901）文件已不在磁盘但进程仍在运行（14:21 启动）——开发残留，需 ops 确认清理
2. **双 Cache-Control 头**：HTML 响应同时含 nginx `no-cache` 与 Flask `no-store`——语义冲突，浏览器行为依赖实现；建议 nginx location 内移除或统一
3. **代码未提交**：v3 重构（85 条脏文件）未入 git——版本管理与回滚风险；本次回滚手册按 HEAD/备份执行
4. **`/etc/birthday/env` 未确认**：systemd EnvironmentFile 引用但文件未读到（cat 为空/缺失），运行环境变量来源未确认——**明确标注的未确认细节**
5. **内网白名单 <INTERNAL_IP_CGNAT>/10**：CGNAT 全段放行，属内网面预期；是否收窄未确认——**明确标注的未确认细节**
6. **onsubmit 既有缺陷**：nginx conf 注释记录在案（script-src 不放宽），不在本轮 scope
7. **验收边界**：任务未指定是否含预览环境；本轮以生产 `/birthday/` 为准，预览仅作根因对照

## H. 证据路径

- 截图（桌面 / 移动无样式回退）：`…/.worktrees/t_411b57ac/qa-evidence/shot-birthday-{desktop,mobile}-unstyled.png`
- 本报告：`~/workspace/concert-tracker/qa-birthday-render-fix-acceptance-report.md`（工作树同副本 `qa-evidence/qa-birthday-render-fix-acceptance-report.md`）
- gunicorn 访问日志（`/static/style.css 200 0` 等佐证）：journalctl `-u birthday.service`
- 在线 CSS 内容核验：`/birthday/static/style.css`（200，36232B）含正确 `.skip-link`/`:focus-visible` 规则——**资产内容合格，问题纯为路径交付**

## I. 三态与放行判定

- **三态：PARTIAL** — 验收执行与证据齐备；视觉深项（AC-V10/V12/V13/V14）因样式缺失 BLOCKED，待修复后复测
- **放行判定：不打回生产**（FAIL 阻断）；修复责任 frontend，ops 配合代理/部署层；复测准入门槛见 §F
- 零改动交付（QA 未触碰 gz 与仓库；不可逆动作双签不适用——本次无写操作）
