# 部署报告框架 — 密码生成器布局修复上线（nonce `tdeddb9a5-run297-20261220T153339Z-68fe7e2e`）

> 脱敏：仅 HTTP 码、计数、内容哈希、文件名；内网 IP / 绝对路径 / 主机名 / 备份目录路径一律不写。

## 部署对象与结论
- 逻辑路径：`password-generator/index.html`（新侧）。
- 覆盖前基线 sha256 `1f6dd1d8…75a6` → 修复后 `98597f5fbe6e0b877961f56091cccbe7996f29e9a08dcbe0490a6594864d0107`（size 4180）。
- 修复版 CSS 部署前已与权威逐字节一致：`b710f462…`。

## 双端口冒烟 8/8 PASS
| 项 | 结果 |
|---|---|
| HTTP（80 / 8443） | 200 / 200，size 4180/4180 |
| 关键字「密码生成器」 | 2（两端口均 ≥1） |
| 首页 href 含入口路径 | 两端口均含；首页 HTTP 200 |
| 配套 CSS/app.js/crypto.js | 全 200（10611 / 7343 / 12683 B，两端口） |
| CSP 头 | 两端口均存在（`default-src 'self'; script-src 'self'; frame-ancestors 'none'`） |
| 线上 sha256 vs 权威 | HTML/CSS 逐字节一致 |
| 零内联零外链 | inline/on*/style 块/style 属性/http(s)/nonce 全 0 |
| headless console | 双端口 error=0、failed resources=0、修复版 CSS 生效；线上 2560×1440 几何达标（panel center=viewport center、overflow 差 0） |

## 备份与回滚
- 改前已备份（基线 sha256 `1f6dd1d8…`）；一键回滚脚本 `bash -n` OK、sha256 `1ecea976…`。
- 未触发回滚（无触发条件）。

## 边界与红线遵守
- 只写新侧工具页 `index.html`；未用 rsync --delete；旧侧未动；nginx 配置未动。
- 陈旧 CpTC8AJz（被全站 20 个 HTML 引用）/ Bm5zv59q 未删（删除会全站样式失效）→ 转 issue 素材 I1，须全站迁移后再评估清理。

nonce: `tdeddb9a5-run297-20261220T153339Z-68fe7e2e`
