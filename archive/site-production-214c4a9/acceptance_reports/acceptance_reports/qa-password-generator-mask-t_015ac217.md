# QA 验收报告 — 密码生成器输入框星号显示（frontend t_48be0dc4）+ 输值生成回归

## 首段：三态 / 产物 / 未完成项

- **三态：DONE / PASS**。站点侧五项验收全部通过，`RELEASE_GATE=OPEN`；**允许下游 ops 部署**（生产发布最终批准仍属 PM/站长）。
- **被验产物**：`dist/password-generator/index.html`（worktree 权威源），sha256=`1f6dd1d832b92f3ae3cd2b513cba3e87e13b59ee381f94a019c6d13dd34075a6`，与 frontend 声明一致；隔离副本独立 `npm run build` 重建后字节级完全一致（同 sha256）。
- **未完成项：无**。①②③④⑤ 全 PASS；build / check:dist 门禁 rc=0；严格 CSP 实测 0 违规；隐私扫描双方法均 0 命中。

---

## 一、验收口径与权威源锚定

| 项 | 内容 |
|---|---|
| 权威源 | worktree `/Users/fergus/Documents/opencode/广州服务器内网化改造/.worktrees/t_48be0dc4`（非本地过时镜像） |
| 源码 | `src/pages/password-generator.astro` sha256=`023d0b9c397a30d761700ead2b18bb1142b92bf0fec143ca545977263b1c9cad`（与声明一致） |
| 独立重建 | 只读拷贝权威源至 `verify/`（软链原 `node_modules`），`npm run build` → rc=0，重建产物 sha256 与上表一致 |
| 门禁复跑 | `npm run check:dist` → rc=0：`干净（10 个文件，3 HTML/3 CSS/4 JS；无内联、无外链、JS 无网络；核心 gzip 159.0KB ≤ 200KB；五 href 符合 README 规范）` |
| 浏览器实测源 | `verify/dist` 经 loopback `127.0.0.1:18777` 静态服务（HTTP 200：index/app.js/crypto.js 均 200），非现网、非镜像 |
| 严格 CSP 实测 | 同产物经 `127.0.0.1:18778` 注入 nginx 配置中的 default 严格策略头（无 `unsafe-inline`/`unsafe-eval`） |

> 口径说明：本任务为前端静态改动，无可视化布局变更，故不触发完整截图几何协议；但星号显示属**可见呈现**，已按硬规则用真实浏览器渲染截图 + DOM 双证据验收，未以结构推理代替像素实测。

---

## 二、逐项验收结论

| 编号 | 验收项 | 结论 | 证据与查询口径 |
|---|---|---|---|
| ① | 两输入框 `type=password`、`type=text=0` | **PASS** | 权威源 astro 第 48/61 行均为 `type="password"`；产物 `grep -o 'type="password"' dist/password-generator/index.html \| wc -l` = **2**，`type="text"` = **0**；浏览器 DOM 实测 `memory.type=password`、`key.type=password`。 |
| ② | 星号/圆点显示，非明文（真实截图或 DOM 证据） | **PASS** | 真实浏览器渲染截图两张 + DOM 证据。DOM：`document.body.innerText` 不含所填测试值（`plaintext_visible_in_body=False`），即输入框呈现为非明文；截图 `pg-masked-desktop-1440.png`（1440×900）与 `pg-masked-mobile-375.png`（375×812）经独立视觉复核：两输入框内**均为圆点/星号，无明文字符**；移动端无布局坍塌、重叠或横向溢出。 |
| ③ | 输值仍能正确生成密码（type 改动不影响 app.js 读 `.value`，113/114 行） | **PASS** | `app.js` 第 113/114 行 `memoryInput.value`/`keyInput.value` 未变；`input` 事件仍触发 `regenerate()`（206/207 行）。浏览器输入→生成→复制全链路实测：生成结果长度 12、四类字符齐全，其 sha256 与**独立**用 Node `vm` 载入同一 `crypto.js` 调 `generateNew` 的结果逐字节一致；复制写入值 sha256 与完整结果一致，状态提示为「已复制」。仅比对哈希/长度/字符类，**未在任何日志或本报告打印生成值本身**。 |
| ④ | 严格 CSP / 零内联零外链未被破坏 | **PASS** | 结构：产物 3 个 `<script>` 全为同源 `src`，内联脚本文本长度 0，内联 `<style>`=0，无 `on*` 事件属性、无 `javascript:`；`check:dist` rc=0（零内联零外链、JS 无网络）。行为：注入 nginx default 严格 CSP 头实测 `securitypolicyviolation` **0 次**，`PasswordCrypto` 正常加载、生成结果与无 CSP 时一致、无资源加载失败（仅浏览器默认 `/favicon.ico` 404，nginx 配置明确不放根级 favicon，属既有无害行为）。 |
| ⑤ | `autocomplete=off` / `spellcheck=false` / `placeholder` 保留 | **PASS** | 产物中两输入框完整属性串：`id="memory" … type="password" autocomplete="off" spellcheck="false" placeholder="例如 example.site"` 与 `id="key" … type="password" autocomplete="off" spellcheck="false" placeholder="例如 常用账号"`；浏览器 DOM 逐一回读，四项属性值与预期完全一致。 |

---

## 三、构建产物合规门禁（复跑，非采信自报）

- `npm run build` → **rc=0**，3 页静态直出。
- `npm run check:dist` → **rc=0**，零内联、零外链、JS 无网络；核心 gzip **159.0KB ≤ 200KB**；五个工具卡 id/href 符合 README 规范。
- 严格 CSP 兼容性：`deploy/nginx/intranet-nav.conf` 中 `/password-generator/` 无例外，继承 default 严格策略 `default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; base-uri 'self'; frame-ancestors 'none'; object-src 'none'`；因产物全外链零内联，与该策略相容（实测 0 违规）。

## 四、发布前隐私扫描（站点侧内审）

- 对象：`dist/password-generator/index.html`、`app.js`、`crypto.js` 及源 `password-generator.astro`。
- 探测器自检：PEM 私钥 / GitHub token / AWS AKIA / Bearer / provider key(sk-,glpat-,xox,npm_,AIza) / 邮箱 / 中国大陆手机号 / 点分四段 IP —— **8/8 自检 PASS**（均以伪造 dummy 串验证，非未测即判零）。
- 扫描结果：四文件均 **0 命中**（仅输出文件名/类型/计数，值不落地）。
- 内网 IP 判定：使用**显式网段集合**（RFC1918 10/8、172.16/12、192.168/16；CGNAT 100.64/10；loopback 127/8；link-local 169.254/16；文档/组播/保留段），未使用 `ipaddress.is_private` 单判；分类器自检 7/7 正确。
- **规格语义类结论换方法复核**：第二方法用 shell `grep -E` 独立模式集对全部 **10 个**产物文件复扫，**0 命中**，与第一方法一致；两次为不同实现、非认同式复读。遮挡范围结论（仅显示层遮挡、复制取完整值）另以**行为方法**（复制值哈希 == 完整值哈希）复核，非仅结构推断。

---

## 五、被验文件哈希清单（md5 / sha256 / size）

| 文件（绝对路径） | md5 | sha256 | bytes |
|---|---|---|---|
| `/Users/fergus/Documents/opencode/广州服务器内网化改造/.worktrees/t_48be0dc4/src/pages/password-generator.astro` | `f140ac7120383089518e6f4243b8c2e7` | `023d0b9c397a30d761700ead2b18bb1142b92bf0fec143ca545977263b1c9cad` | 4155 |
| `/Users/fergus/Documents/opencode/广州服务器内网化改造/.worktrees/t_48be0dc4/dist/password-generator/index.html` | `82bd0d92b282455ac99176da18634e97` | `1f6dd1d832b92f3ae3cd2b513cba3e87e13b59ee381f94a019c6d13dd34075a6` | 4180 |
| `…/verify/dist/password-generator/index.html`（独立重建） | `82bd0d92b282455ac99176da18634e97` | `1f6dd1d832b92f3ae3cd2b513cba3e87e13b59ee381f94a019c6d13dd34075a6` | 4180 |
| `…/verify/dist/password-generator/app.js` | `8f4637cad0a1b294ecf97b644cae856e` | `df72daadd03fe02f5f0b79b7a95aedb36f5186283dbefa37f6391e2477487b5a` | 7343 |
| `…/verify/dist/password-generator/crypto.js` | `93d34d0a0634660068ffa286c8833dc4` | `28bae3d8fe3138272a92f468937e179f5fa3ff9d26f7a7627cfe1117d6061bae` | 12683 |

> `…/` 前缀统一为 `/Users/fergus/.hermes/kanban/boards/nav-redesign/workspaces/t_015ac217/`。

## 六、证据文件

| 文件（绝对路径） | sha256 | bytes |
|---|---|---|
| `/Users/fergus/.hermes/kanban/boards/nav-redesign/workspaces/t_015ac217/evidence/pg-masked-desktop-1440.png` | `a4c1a962b7cb493ff3fe785d5b5341a7aeef8c82963cecd7203660b8fa8440cc` | 72915 |
| `/Users/fergus/.hermes/kanban/boards/nav-redesign/workspaces/t_015ac217/evidence/pg-masked-mobile-375.png` | `815764a5368cba3cb13db54ab0862d8fd656b75a43f3f7f0c818a0b21a5d755b` | 48374 |
| `/Users/fergus/.hermes/kanban/boards/nav-redesign/workspaces/t_015ac217/evidence_browser_hash.txt` | （仅含长度与 sha256，无明文值） | 77 |

浏览器与独立 Node 对生成结果的一致哈希（仅记录哈希）：`56820e5c702ac6170b47e7f50846dfe4f27d66e55a8f8e5eb8f16c8cfe2b36a7`（长度 12）；复制写入值同哈希。

---

## 七、放行与边界声明

- **验收结论：PASS**，站点侧放行，`RELEASE_GATE=OPEN`，可交 **ops** 部署；生产发布最终批准属 PM/站长。
- 本次为**只读验收**：未修改任何源码、未触碰生产、未触碰其他 profile；独立重建与浏览器实测均在本次任务 workspace 的隔离副本与 loopback 上完成。
- **未在任何聊天日志、命令输出或本报告中复现真值/密钥/个人信息**；隐私扫描仅报告文件名、类型、计数与行号（本次计数均为 0），值仅存在于进程内存。
- GitHub 仓库侧隐私扫描与发布审核归 `github` BOT；本次未操作 GitHub。本次未发现需移交的缺陷素材。

*报告生成：QA BOT（t_015ac217）；权威源哈希、构建门禁、浏览器 DOM/截图、生成/复制回归、严格 CSP、双方法隐私扫描均为本次实际执行结果。*
