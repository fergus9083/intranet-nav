# QA 验收报告：主页解耦 + /ai-radar/ 迁移回归（t_8fe3a9ff）

## 三态结论
**DONE（验收通过 / 站点侧放行，交 ops 部署；生产发布由 PM 最终批准）**

- 报告路径：`/Users/fergus/workspace/concert-tracker/qa-t_8fe3a9ff-migration-acceptance-report.md`
- 报告校验：见同名旁车文件 `qa-t_8fe3a9ff-migration-acceptance-report.md.sha256`（size / md5 / sha256）
- 验收对象：实现工作树 `wt/t_111485fd`（基线 214c4a9，新增文件为 untracked）与主页工作树 `wt/t_cad7bc45`
- 权威源锚定：迁移前真源 `.worktrees/t_b59b63ad/src/ai-radar/`（HEAD 03ac608，ar-home 仍挂在旧主页）；实现 `.worktrees/t_111485fd/src/ai-radar/`
- 验收方式：从权威源复制到隔离 scratch 目录、软链工作依赖树后独立重建（未采用实现方自报退出码），并对产物做 HTTP/浏览器/隐私复核
- 报告生成时间：2026-12-20（本机 CST）

## 一、逐项验收清单（口径 + 判定）

| # | 验收项 | 查询口径 | 结果 |
|---|---|---|---|
| 1 | 主页无 AI 雷达数据字样 | ① `grep -o` 于 `dist/index.html` 与 `src/pages/index.astro`：`AI 格局雷达`/`本期 AI 行业洞察`/`II 62`/`快照 #` 各 **0** 命中；② 浏览器 `document.body.innerText.split()` 独立复核 4 个标记各 **0** 命中（双方法一致） | **PASS** |
| 2 | 主页仅 masthead + 工具网格 + footer | 浏览器 DOM：`main` 直接子元素仅 `section.tools`（1 个）；`header`=1、`footer`=1；无 ar-home section | **PASS** |
| 3 | 工具网格及 5 卡片体验与迁移前一致 | 渲染 `<section class="tools">` 迁移前后字节一致（md5 `4dea6934…`）；5 张卡标题逐项相同（密码生成器/生日提醒/演唱会行程/Go 额度/AI 雷达）；1440 与 375 均 0 横向溢出 | **PASS** |
| 4 | /ai-radar/ 完整洞察区块存在 | 5 页构建产出 `dist/ai-radar/index.html`（HTTP 200，title `AI 雷达 · 本期洞察`）；浏览器 `section.ar-home`=1、h2=`本期 AI 行业洞察`、h3 两条均在 | **PASS** |
| 5 | 文案/字段/数值/快照/覆盖率/排名/性价比/结论与迁移前一致 | ① 16 个迁移文件 md5 与真源逐一相同（含 HomeRadarSummary `972b0532…`、report.json `0bb2e4a1…`、metrics.json `876f9e80…`、report-model.mjs `73a8d122…`）；② 渲染 ar-home 段 HTML **逐字节相同**（md5 `84492e0a…`，3225 字符；12 类标记计数前后全等）（双方法一致） | **PASS** |
| 6 | 两个 CTA 跳转正确、/ai-insights/report/ 可访问 | 源码 href：完整报告→`/ai-insights/report/`、AI 雷达看板→`/ai-radar/`；浏览器实点两链接，URL 分别落在 `/ai-insights/report/` 与 `/ai-radar/`；报告页 HTTP 200、h2=12、article=47 | **PASS** |
| 7 | 主页构建脚本/数据依赖无雷达模块引用 | grep `HomeRadarSummary|report-model|ai-radar/data|ai-radar/lib|ai-radar/components|report.json|metrics.json|conclusion.json` 于主页源文件/组件/数据/layout/scripts/config：仅命中 `scripts/visual-regression.mjs` 自身产物名 `vr-report.json`（非数据 import，误报）；主页 `index.astro` 零引用 | **PASS** |
| 8 | `npm run build` 通过，无缺失 import / 404 / 外链 | 隔离重建 rc=0，5 页（`/`、`/ai-radar/`、`/ai-insights/report/`、`/password-generator/`、`/concert-tracker/`）；5 页与其本地静态资源 HTTP 全 200；构建 HTML 外链 URL 计数 **0** | **PASS** |
| 9 | `npm run check:dist` 门禁 | rc=0：13 文件（5 HTML/4 CSS/4 JS），无内联、无外链、JS 无网络，核心 gzip 176.2KB ≤ 200KB，五 href 合规范 | **PASS** |
| 10 | 子页排版无错乱（1440 / 375） | 浏览器 1440：0 横向溢出、ar-home 宽 1016px、5 张速答卡；375：0 横向溢出、ar-home 宽 343px、速答网格单列、h2 字号 26px；两页截图人工目检无重叠/裁切/样式丢失 | **PASS** |
| 11 | 标题/链接语义正常 | 洞察页 h1=内网导航、h2=本期 AI 行业洞察、h3=两节标题、a=2（均带正确 href）；报告页 h1=2（站内 masthead + 页面标题，迁移前既有）、h2=12、a 含返回首页 `/` 与 `/ai-radar/` | **PASS** |
| 12 | 未改业务数据逻辑/未动工具网格/未引外链 | 16 文件 md5 与真源相同、工具段渲染字节相同、外链计数 0；QA 未修改任何业务文件 | **PASS** |
| 13 | 发布前隐私扫描（站点侧内审） | 11 个探测器先用构造假串自测全部命中，再扫 dist 13 个文本文件：**0 命中**（详见第四节） | **PASS** |

## 二、通过项清单
1. 主页彻底去除 AI 雷达数据块与数据依赖（grep + DOM 双方法）。
2. 洞察区块按字节完整迁移到 `/ai-radar/`，数值/字段/结论零改写（源文件 + 渲染 HTML 双方法）。
3. 两条 CTA 与 `/ai-insights/report/` 路由实点可达。
4. 构建/门禁/资源 200/无外链/响应式/语义全部达标。
5. 产物隐私扫描零命中，探测器自测有效。

## 三、问题与风险清单（均非本次改动引入的阻断项）
- **P3 / 既有现象（不阻断本次验收）**：本地静态服务下工具卡 `/birthday/`、`/go-quota/` 返回 404。证据：主页 `<section class="tools">` 迁移前后 md5 相同（`4dea6934…`），说明是旧侧路由/既有部署映射问题，非本次迁移造成；交由 ops 在部署侧按既有范围处理。
- **部署决策风险（沿用上游 risks_notes）**：`/ai-radar/` 在旧侧曾指向看板（ADR-0003）；本次新增为新侧 Astro 路由，nginx 路由归属/部署落点仍需 ops 确认。
- **环境提示（非产物缺陷）**：实现工作树 `t_111485fd/node_modules` 为空目录桩；本次验收改用权威源同版本依赖树独立重建并 rc=0，不影响产物正确性。
- **既有语义**：`AI 雷达看板（快照 / diff）→` 自指 `/ai-radar/`，按需求保留原文案；报告页双 h1 为迁移前既有结构，未新增缺陷。

## 四、隐私扫描（值不落盘、不输出）
- 探测器：私钥头、GitHub/AWS/Bearer/sk-/npm_ 令牌、MagicDNS、带引号密钥赋值、邮箱、CN 手机号、点分四元组，共 11 类；每类先用构造假串自测 `self_test_hit=True` 后方判定。
- 内网 IP 判定口径：显式网段集合 RFC1918 / CGNAT / ULA / loopback / link-local 逐段匹配，**未使用 `ipaddress.is_private` 单判**；本次点分四元组命中数为 0，无需分类。
- 结果：13 个产物文件全部 CLEAN，总计 0 命中；报告仅含类型/计数，未复现任何真值。

## 五、被验文件哈希清单（md5 / sha256）
```
015b6950b918c7c9549da6b0959a98c2  f692e58a1951ea0c610499907a7c3e93b69f42a87465fe5b66b908a23eb8f312  src/pages/index.astro
2d2623a7095109fe8708681ae8883620  1a3cc935ec3619a66318088252a793afe4cb2b84b4dd64134fe0129bb1c65494  src/pages/ai-radar.astro
5f796c1ac3319d4b4bd2371f93c7d46d  e116f26217aaa339471c9335075d005f34f1c476120b3eea0b3d547c028855f5  src/pages/ai-insights/report.astro
972b0532cd755b97e138883486c0e816  bea5ec6fc019cff53ae602a741e8d4d7f357b28cbdba98eb6e7c7dea6374d717  src/ai-radar/components/HomeRadarSummary.astro
0bb2e4a182e6c769af298295fced3c47  2b92eebec1b9a455d8ac83b4997f29c0b53a54016bb3f59de7ee7f6d79436429  src/ai-radar/data/report.json
876f9e80e3fef72f924c5e1f6e93761b  2d7a22213600d6a16be249a8ea7efbb58b3d78c69a87851290ab94cb807c94bd  src/ai-radar/data/metrics.json
73a8d122914fcbbe438e05090cd49f86  1cdd8688bb69620234f3fcbce30f9d5a5c59353b680c240b86cc8ef9c7cf679c  src/ai-radar/lib/report-model.mjs
da2b482e76b04340021f5ab32ba48ef4  5726c5d58d1382cc6982727436faab73fc8f98d529108ad7d3fdf234faac88d4  dist/index.html
be269cd5e9d3acca0f67127d8cb0db78  60faa90846abe4cd58744f59743c0c88d4b4dfd9c4e2c798eb406e25400f13ba  dist/ai-radar/index.html
de568667d5e43675d1fa43007613178a  1abbbb509c6f89d608d996c9c037bbec78eee6ea2425625134f822f5c0f96ecb  dist/ai-insights/report/index.html
84492e0a05ac1ae49cf87412b43acdfc  98361e6f4c2795a49803e9f3c9ff74515e03f10026b7ca4d987958082853d922  渲染 ar-home 段（迁移前 = 迁移后，逐字节相同）
4dea693488665c7dbeabf0235b08d048  3ce42084e7fbfe3ed26db7c1af05f791b03ad416526fbf22a0dd6058857327e9  渲染 tools 段（迁移前 = 迁移后，逐字节相同）
```
> 上表路径为相对路径；实体位于 `wt/t_111485fd/`（src）与 scratch 隔离构建目录（dist）。16 个迁移文件逐一 md5 与真源相同，完整清单见第六节证据脚本输出。

## 六、证据路径
- 隔离构建/对比工作区：`~/.hermes/profiles/qa/cache/scratch/migration-verify/`
  - `before/`、`after/`（源/实现隔离副本；`before/dist/index.html` 含迁移前 ar-home，`after/dist/ai-radar/index.html` 含迁移后 ar-home）
  - `extract_compare.py`（渲染段字节对比，输出仅哈希/计数）、`tools_compare.py`（工具段对比）、`privacy_scan.py`（隐私扫描 + 探测器自测）
  - `before_arhome.html` / `after_arhome.html`（两段抽取物，md5 相同）
- 本地静态服务：`http://127.0.0.1:9973/`（进程见 pid 26156，路径指向 `after/dist`）
- 浏览器证据：1440 与 375 截图、DOM 语义/几何查询、CTA 实点跳转
- 门禁与构建：隔离 `npm run build` rc=0（5 页）、`npm run check:dist` rc=0

## 七、收尾声明
- 验收全程未修改任何业务数据/逻辑/样式/配置，未写入任何密钥，未发布、未操作 GitHub（仓库侧隐私扫描与发布审核归 github BOT）。
- 隐私扫描未复现任何真值，报告仅含文件名/类型/计数/哈希；无个人信息或密钥落入回报日志与聊天。
- 结论：**站点侧验收通过，放行交 ops 部署；生产发布待 PM 最终批准。**
