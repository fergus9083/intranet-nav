# 导航页恢复权威源码编号行布局 · 验收报告（qa 独立验收）

- 三态：**DONE（放行建议）**
- 锚定权威源：gz `~/intranet-nav-sandbox-repo`；验收对象 = 本地 `intranet-nav-ct-verify/artifacts/fix-source/` 产物（gz 权威源码重建）。
- 部署口径：正确 CSS `wtdZt0-X.css` 已在 gz 新侧 `/var/www/base/_astro/`（sha256 与产物一致），本次部署只需替换线上 `index.html` 一个文件，CSS 不用传。

## 一、被验产物 sha256（验收锚点）

| 文件 | sha256 | size |
|---|---|---|
| index.html | `72da1a2cba377129ea8d9fbff2a1c87163d587569106da7b67372567da3fcfea` | 4305 |
| _astro/BaseLayout.wtdZt0-X.css | `2592f40d47875433452f7c5327e8d80b5611ceab695e3d116fed6feb1a674fc9` | 8725 |

- gz 新侧 `/var/www/base/_astro/BaseLayout.wtdZt0-X.css` sha256 = `2592f40d…`（与产物一致）→ CSS 不用传成立。
- gz 新侧仍存在旧错误 `BaseLayout.0-QbmPCx.css` sha256 `344f30c4…`（线上当前引用者）；本地产物 0 引用它。部署换 index 后该文件将成未引用死资产，建议后续清理（非本次阻塞项）。

## 二、逐项 PASS/FAIL（数字附查询口径）

### ① 产物 index 引用 BaseLayout.wtdZt0-X.css（非 0-QbmPCx）
- `<link rel=stylesheet href="/_astro/BaseLayout.wtdZt0-X.css">` 命中 **1**；`BaseLayout.0-QbmPCx` 命中 **0**。
- 口径：`grep -o` 全文检索。**PASS**。

### ② 描述完整中文句子 + 5 卡 + 05 + sw=0
- 描述「在本地生成可记忆的独立密码，输入不上传。」为 password-generator 工具卡 `tool-desc` 单文本节点存在（完整句、不拆词）；meta `description="内网自用的五个工具入口，排版索引页。"` 亦为完整句。
- `tool-list-item` 命中 **5**；`hero-count-num` 取值 **`05`**；`software-tracker`(sw) 命中 **0**。
- 口径：全文正则计数。**PASS**。

### ③ CSS 双列 repeat(2)、无 repeat(1)、边框卡片规则已去掉
- `.tool-list { grid-template-columns: repeat(2, minmax(0,1fr)); … }`（双列编辑式编号行）命中 **1**。
- `repeat(1` 全文命中 **0**；`card` 选择器 + `border` 声明组合命中 **0**（旧错误 CSS 的边框卡片规则已去除）。
- 口径：构建产物 CSS 全文检索。**PASS**。

### ④ check:dist rc=0 + 零内联零外链
- `node scripts/check-dist.mjs artifacts/fix-source` → **rc=0**，`干净（7 个文件 = 3 HTML + 2 CSS；无内联、无外链）`（第 7 个为 CHANGE-MANIFEST.md 文本，非被检资源）。
- 口径：check-dist.mjs 门禁正则。**PASS**。

### ⑤ 隐私扫描 0 命中
- 产物 artifacts/fix-source 全量：**0 命中**（手机号/公网 IP/邮箱/私钥/各类 token 正则）。
- gz 新侧正确 CSS `wtdZt0-X.css`：**0 命中**。
- 口径：正则全量扫描，命中才列文件名/类型。**PASS**。

### ⑥ CHANGE-MANIFEST.md 与实际产物 hash 一致
- manifest 记 `dist/index.html` sha256=`72da1a2c…` == 产物实测 `72da1a2c…` **一致**；size=4305 == 实测 4305 **一致**。
- manifest 记 `dist/_astro/BaseLayout.wtdZt0-X.css` sha256=`2592f40d…` == 产物实测 `2592f40d…` **一致**。
- manifest 记 gz 权威源 md5：base-v2.css=`9dbb1c13…`（gz 实测一致）、tools.ts=`2997b7f9…`、index.astro=`8bda2ee2…`（均 == gz 权威源 实测一致）。
- 口径：manifest 解析 vs sha256sum/md5sum 实测逐一比对。**PASS**。

## 三、结论

①–⑥ 全部 **PASS**；正确 CSS 已在 gz 新侧、部署只需换 index.html 一个文件；隐私 0 命中；check:dist 干净；manifest 与产物 hash 一致。**验收通过，建议 ops 部署（仅替换线上 index.html）**。

附注（非阻塞）：gz 新侧旧错误 `BaseLayout.0-QbmPCx.css` 仍在线，建议线上 `index.html` 替换后将其作为死资产清理，避免后续误引用。
