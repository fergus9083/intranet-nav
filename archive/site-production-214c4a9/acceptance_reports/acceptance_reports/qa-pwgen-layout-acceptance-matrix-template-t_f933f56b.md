# QA 验收矩阵 + 线上证据模板 — 密码生成器界面布局修复

> 卡片：`t_f933f56b`（准备验收矩阵与线上证据清单，assignee=qa，**不改代码**）
> 上游任务单：`t_236e2f79`（密码生成器 · 界面布局修复任务单）
> 下游执行卡：`t_8983df0b`（执行本地功能与响应式回归）— 本模板供其及 ops 部署卡直接套用
> 生成时间：2026-12-20 22:48 CST　生成人：qa
> 本文件性质：**模板 + 已实测锚点**。带 `<<...>>` 的字段为待复测/部署时粘贴的实际输出；不带者为本次已实测的真实值。

---

## 0. 本卡回报（三态）

- **DONE** — 验收矩阵与线上证据模板已落盘；线上实际路径、稳定关键字串、双端口可达性、配套资源状态码、CSP 头、零内联/零外链均已实测并写入下列锚点。未改任何代码，未发布，未操作 GitHub。
- 交付物绝对路径：`/Users/fergus/workspace/concert-tracker/qa-pwgen-layout-acceptance-matrix-template-t_f933f56b.md`（size/sha256 见同名 `.md.sha256` 旁车文件，自引用 hash 不写入文件本身）
- 未完成的项：**无**（本卡仅要求准备模板，不要求执行布局修复的验收；执行归 `t_8983df0b`，上线归 ops，生产发布最终批准归 PM/站长）。

---

## 1. 已确定的线上锚点（本次实测，非推测）

### 1.1 路径判定：从首页 `/` 的 href 列表反查
对 `http://<INTERNAL_IP_RFC1918>/` 与 `https://<INTERNAL_IP_RFC1918>:8443/` 分别取 body，正则抽 `href="…"`：

```
/_astro/BaseLayout.CpTC8AJz.css
/password-generator/       <== 指向本工具（唯一命中）
/birthday/
/concert-tracker/
/go-quota/
/ai-radar/
/bot-context/
```

**结论：线上实际路径 = `/password-generator/`**（首页可达、用户可点入，非仅子页 URL 裸访问）。

### 1.2 稳定关键字串（证明功能真实存在）
| 候选字串 | 页面正文命中数（80 / 8443） | 采用 |
|---|---|---|
| `密码生成器` | 2 / 2 | ✅ **采用**（≥1，双端口一致） |
| `LOCAL·OFFLINE`（无空格中点） | 0 / 0 | ❌ 不采用 |
| `LOCAL · OFFLINE`（中点两侧有空格） | 1 / 1 | ⚠️ 可作辅助，勿用无空格写法 grep |

> **易错点（务必按此执行）**：页面 badge 实际文本是 `LOCAL · OFFLINE`（中点两侧各有 1 个空格，U+00B7）。按任务书字面的 `LOCAL·OFFLINE`（无空格）grep 会得到 **0**，属"规格语义类结论"，必须换方法复核（已用 Python `s.count()` 与 repr 上下文确认），不得据此判 FAIL。**统一采用 `密码生成器` 作为证据关键字**，命中数要求 ≥1。

### 1.3 目标资源清单（正文实际引用，双端口状态码已实测 200）
| 资源 | 用途 | 80 | 8443 | 下载字节 |
|---|---|---|---|---|
| `/password-generator/` | 工具页 | 200 | 200 | 4180 |
| `/_astro/BaseLayout.CpTC8AJz.css` | **主布局样式入口**（宽度/居中规则在此） | 200 | 200 | 9959 |
| `/_astro/PointerOverlay.astro_astro_type_script_index_0_lang.Dh6PacAj.js` | pointer-overlay 装饰层脚本 | 200 | 200 | 1975 |
| `/password-generator/crypto.js` | 生成算法（禁改） | 200 | 200 | 12683 |
| `/password-generator/app.js` | 交互逻辑（禁改） | 200 | 200 | 7343 |

### 1.4 线上现状基线 sha256（2026-12-20 22:48 CST 实测，port 80）
| 资源 | sha256 |
|---|---|
| `/password-generator/` | `1f6dd1d832b92f3ae3cd2b513cba3e87e13b59ee381f94a019c6d13dd34075a6` |
| `/_astro/BaseLayout.CpTC8AJz.css` | `071aa3216df4fe0c2e3bf79912065cfe7f5921412657837c1ea872748e771243` |
| `/password-generator/crypto.js` | `28bae3d8fe3138272a92f468937e179f5fa3ff9d26f7a7627cfe1117d6061bae` |
| `/password-generator/app.js` | `df72daadd03fe02f5f0b79b7a95aedb36f5186283dbefa37f6391e2477487b5a` |

> 注：`/password-generator/` 当前线上 hash `1f6dd1d8…75a6` 与 `t_015ac217`（输入框星号显示修复）放行产物一致——即**当前线上仍是上一版产物**，布局修复尚未上线。布局修复部署后此 hash 应变化；模板第 4 节要求重新比对。

### 1.5 CSP / 内联 / 外链 结构基线（实测）
- 双端口均返回 `Content-Security-Policy: default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; base-uri 'self'; frame-ancestors 'none'; object-src 'none'`（存在且严格）。
- 工具页结构扫描：inline `<script>`=0、`on*=` 事件=0、`<style>` 标签=0、`style=` 属性=0、绝对外链 URL=0、`nonce=`=0 → **零内联、零外链**成立。
- 配套头：`X-Content-Type-Options: nosniff`、`Referrer-Policy: strict-origin-when-cross-origin`（port 80/8443 同）。

---

## 2. 验收矩阵（供 t_8983df0b 逐格填写；判定列留空待填）

> 判定口径：每格须填 **PASS / FAIL / BLOCKED** + 证据（截图文件名 / boundingBox JSON / curl 输出段 / CSS 抽取值）。
> 视觉项：先用截图 + boundingBox 做几何自检，再写看图笔录；**硬 FAIL 规则**：出现布局塌陷 / 重叠遮挡 / 比例失真 / 文图冲突，无论数值是否达标一律 FAIL。
> 结构证据只能作为辅助，标"structural / 非像素实测"，不得单独放行视觉改动。

### 2.1 响应式 / 布局（四档）

| # | 档位 | 检查项 | 通过标准 | 方法/证据 | 判定 |
|---|---|---|---|---|---|
| L1 | **2560×1440（主基线，必过）** | 面板水平真正居中 | 左右 margin 像素级相等（浏览器"检查"读计算值） | 截图 + boundingBox（`.pg-panel` x/width vs viewport） | `<<PASS/FAIL>>` |
| L2 | 2560×1440 | 面板宽度舒展不偏窄 | 内容不贴边、不拥挤；`max-width` 在合理区间（约 1100–1280px 或按视口比例） | CSS 抽取 + 截图 | `<<>>` |
| L3 | 2560×1440 | 垂直重心合理 | 不贴顶，整体重心居中/合理偏移 | 截图 + boundingBox y/height | `<<>>` |
| L4 | **1920×1080** | 居中 / 比例 / 无溢出 | 同 L1 且不溢出 | 截图 + boundingBox | `<<>>` |
| L5 | **>2560 超宽屏**（建议 3440×1440 实测） | 仍居中且不过度拉伸 | 有合理最大宽度上限，内容不无限拉宽 | 截图 + boundingBox | `<<>>` |
| L6 | **≤768px 窄屏**（建议 768 + 375 两宽） | 单列堆叠、无横向滚动条 | `.pg-grid` 等两列元素改单列；`scrollWidth<=clientWidth`；功能可用 | 截图 + `document.documentElement.scrollWidth` | `<<>>` |

关键容器（用于 boundingBox / CSS 抽取）：`.page`、`main#main`、`section.pg-page`、`.pg-panel`、`#versionGroup`、`#memory`、`#key`、`.pg-grid`、`.pg-check`、`.pg-output`。主布局样式入口：`/_astro/BaseLayout.CpTC8AJz.css`。

### 2.2 功能回归（全分辨率，脚本 `crypto.js`/`app.js` 禁改）

| # | 检查项 | 通过标准 | 证据 | 判定 |
|---|---|---|---|---|
| F1 | 旧版校验 ↔ 花密 v2 切换 | 两种算法切换正常，生成结果随算法变化且可逐例校验 | 操作录屏/截图 + 结果串长度与内容 | `<<>>` |
| F2 | 主记忆串 + 区分代号生成 | 输入两值 → 生成正确；相同输入可复现，改代号结果变化 | 两次生成对比（只给长度/一致性，真值不入日志） | `<<>>` |
| F3 | 长度输入 + 12/16/20/24/32 预设 | 手动输入与五个预设联动，结果长度准确 | 每个预设结果长度实测值 | `<<>>` |
| F4 | 复制完整密码 | 复制按钮输出完整密码（不受"遮挡"影响） | 剪贴板长度 == 真实结果长度 | `<<>>` |
| F5 | 遮挡仅影响显示 | 勾选/取消遮挡只改显示层，不改变 F2–F4 的真实值与复制结果 | 遮挡前后复制结果一致性比对 | `<<>>` |

### 2.3 可访问性（禁破坏）

| # | 检查项 | 通过标准 | 证据 | 判定 |
|---|---|---|---|---|
| A1 | `aria-*` | 原有 aria 标记齐全未被布局改动移除 | DOM 抽取属性清单 | `<<>>` |
| A2 | `label for` | 每个输入控件 label for 与 id 对应 | DOM 配对检查 | `<<>>` |
| A3 | `role` | 控件/分组 role 保留 | DOM 抽取 | `<<>>` |
| A4 | `aria-live` | 状态/结果区 aria-live 保留，动态更新可播报 | DOM + 触发后检查 | `<<>>` |

### 2.4 合规 / 构建门禁 / 隐私（站点侧）

| # | 检查项 | 通过标准 | 证据 | 判定 |
|---|---|---|---|---|
| C1 | CSP 头 | 双端口存在且严格（见 1.5 基线） | curl -D 原文 | `<<>>` |
| C2 | 零内联 | inline script/style=0、on*=0、style=0 | 结构扫描计数 | `<<>>` |
| C3 | 零外链 | 无绝对 http(s)/CDN/第三方字体 | 结构扫描 + grep | `<<>>` |
| C4 | 无 console error | 浏览器 console 0 error | 控制台截图/日志 | `<<>>` |
| C5 | `check:dist` | 从权威源独立重建后仓库自带门禁 rc=0 | 命令 + rc（不采信 frontend 自报） | `<<>>` |
| C6 | 产物 sha256 复现 | 隔离副本重建产物与声明 sha256 字节级一致 | 两侧 shasum 对比 | `<<>>` |
| C7 | 站点侧隐私扫描（发布前内审） | 产物无真值/密钥/个人信息泄漏；**私有 IP 判定用显式网段集合（RFC1918/CGNAT/ULA），不用 `ipaddress.is_private` 单判**；真值只输出文件名/行号/类型/计数，绝不打印值；规格语义类结论换方法复核，不做认同式复核 | 扫描计数表（无值） | `<<>>` |
| C8 | 视觉风格保留 | 暗色主题/边框/圆角/`LOCAL · OFFLINE` 徽标/pointer-overlay 装饰层均在，仅布局变化 | 截图比对 | `<<>>` |
| C9 | 无残留冲突 CSS | 旧版样式块已清理，无重复冲突规则 | git diff / CSS 抽取 | `<<>>` |

---

## 3. 线上证据清单模板（80 与 8443 双端口，缺一不算完成）

> 使用说明：部署后由 ops 在**线上机**执行下列各命令，把「命令原文 + 实际输出」原样粘贴到 `<<...>>` 处；qa 复测时独立再跑一遍核对。真值/密钥只输出长度/HTTP 码/计数/文件名，不打印值本身。

### 3.1 端口 80 — 工具页可达性 + CSP 头
```bash
curl -sS -m 15 -D - -o /dev/null http://<INTERNAL_IP_RFC1918>/password-generator/
```
```
<<粘贴实际输出：须含 HTTP/1.1 200 OK 与 Content-Security-Policy 头原文>>
```

### 3.2 端口 80 — 关键字串计数（≥1）
```bash
curl -sS -m 15 http://<INTERNAL_IP_RFC1918>/password-generator/ | grep -o '密码生成器' | wc -l
```
```
<<粘贴实际输出：期望 >= 1>>
```

### 3.3 端口 80 — 首页 href 列表（证明入口在）
```bash
curl -sS -m 15 http://<INTERNAL_IP_RFC1918>/ | grep -oE 'href="[^"]*"'
```
```
<<粘贴实际输出：须含 href="/password-generator/">>
```

### 3.4 端口 8443 — 工具页可达性 + CSP 头
```bash
curl -sS -m 15 -k -D - -o /dev/null https://<INTERNAL_IP_RFC1918>:8443/password-generator/
```
```
<<粘贴实际输出：须含 HTTP/1.1 200 OK 与 Content-Security-Policy 头原文>>
```

### 3.5 端口 8443 — 关键字串计数（≥1）
```bash
curl -sS -m 15 -k https://<INTERNAL_IP_RFC1918>:8443/password-generator/ | grep -o '密码生成器' | wc -l
```
```
<<粘贴实际输出：期望 >= 1>>
```

### 3.6 端口 8443 — 首页 href 列表
```bash
curl -sS -m 15 -k https://<INTERNAL_IP_RFC1918>:8443/ | grep -oE 'href="[^"]*"'
```
```
<<粘贴实际输出：须含 href="/password-generator/">>
```

### 3.7 配套 JS/CSS 资源状态码（双端口逐个）
```bash
for B in http://<INTERNAL_IP_RFC1918> https://<INTERNAL_IP_RFC1918>:8443; do
  for A in /_astro/BaseLayout.CpTC8AJz.css \
           /_astro/PointerOverlay.astro_astro_type_script_index_0_lang.Dh6PacAj.js \
           /password-generator/crypto.js /password-generator/app.js; do
    printf '%s %s -> ' "$B" "$A"; curl -sS -m 15 -k -o /dev/null -w '%{http_code}\n' "$B$A";
  done
done
```
```
<<粘贴实际输出：8 行，全部 200>>
```

### 3.8 产物绝对路径 + sha256 对比（本地产物 vs 线上文件）
```bash
# 本地正确产物（标题栏 t_236e2f79 / ops 部署卡记录的绝对路径）
shasum -a 256 <<产物绝对路径>>
# 线上文件（双端口各取一次，应一致）
curl -sS -m 15 http://<INTERNAL_IP_RFC1918>/password-generator/ | shasum -a 256
curl -sS -m 15 -k https://<INTERNAL_IP_RFC1918>:8443/password-generator/ | shasum -a 256
```
```
<<粘贴实际输出：三个 sha256 须完全一致；当前线上基线为 1f6dd1d8…75a6，布局修复后应变化>>
```

### 3.9 改前备份路径 + 可粘贴回滚命令
```
<<粘贴：备份绝对路径（含时间戳）+ 回滚命令原文；不改 /var/www/html 旧侧>>
```

### 3.10 浏览器 console error
```
<<粘贴：1440 与 375 两视口 console 截图/日志，0 error>>
```

---

## 4. 完成判定（写死，不得打折）

**最终完成 = 线上 `http(s)://<INTERNAL_IP_RFC1918><路径>` 实测同时满足：**
1. HTTP 200（80 与 8443 双端口）；
2. 页面正文含 `密码生成器` 命中数 ≥1；
3. 首页 `/` 的 href 列表含 `/password-generator/`（用户可从导航点入，非仅子页裸访问）；
4. 配套 JS/CSS 资源 200、无 console error、CSP 头存在、零内联零外链；
5. 产物绝对路径 + sha256 与线上文件一致；布局修复后 hash 相对当前基线 `1f6dd1d8…75a6` 已变化。

**以下一律不算完成（即使发生也不得标记 done / 放行）：**
- 只改了源码；
- build 过；
- `check:dist` 过；
- QA 说 PASS；
- 看板标记 done。

必须有 ops 把产物部署上线，并贴出第 3 节线上 curl 的实际输出（双端口），才算完成。本卡（准备模板）完成 ≠ 布局修复任务完成。

---

## 5. 报告头部三态模板（下游 QA / ops 复用）

```
三态：DONE / PARTIAL(列未完成项) / BLOCKED(原因+需谁做什么)
报告绝对路径：<<...>>  size=<<...>>B  sha256=<<...>>
被验文件 md5/sha256 清单：
  /path/file  md5=<<>>  sha256=<<>>
逐项：L1..L6 / F1..F5 / A1..A4 / C1..C9 各 PASS/FAIL/BLOCKED + 查询口径
放行结论：RELEASE_GATE=OPEN(可交 ops) / CLOSED(打回 frontend)
真值/个人信息：只给文件名/类型/次数/行号，值本身不入日志/聊天/报告
```

---

## 6. 证据说明

- 所有锚点值来自本次真实 `curl` / Python `s.count()` / `shasum -a 256` 输出（2026-12-20 22:48 CST），非自报、非推测。
- 双端口首页与工具页均 HTTP 200、CSP 头一致；资源状态码 8/8 为 200。
- 本卡未修改任何仓库文件、未部署、未发布、未操作 GitHub（GitHub 侧归 `github` BOT）。
