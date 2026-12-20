# QA 隐私内审与网段判定复核报告 — t_9cf58793

- 结论三态：**DONE**（审计任务完成；站点侧发布门禁 **OPEN**，附 P2 处置项 1 条交 github BOT）
- run_id / nonce：`qa-t9cf58793-r248-20261220T151257Z-e9c5c878`（run 248）
- 生成时间：2026-12-20T15:17:50Z
- 证据目录：`/Users/fergus/intranet-nav-ct-verify/qa-t9cf58793-r248-20261220T151257Z-e9c5c878/evidence/`（清单 `SHA256SUMS.txt`，含 nonce）
- 职责边界：本次仅站点侧代码/产物隐私内审；GitHub 仓库侧隐私扫描与发布审核归 `github` BOT，本报告不直接操作 GitHub。
- **真值约束**：全文只给出文件名、行号、类型、计数与网段名称/范围，未复现任何命中原文或完整密钥；检测脚本仅在进程内存持有命中值。

## 1. 审计范围与权威源锚定

| 范围 | 路径 | 文件数 | 说明 |
|---|---|---:|---|
| RELEASE-SRC | `qa-t4d34ce6f-.../worktree` (HEAD 214c4a9) | 185 | 独立验收 worktree，本卡审计主源 |
| RELEASE-DIST | 同上 `/dist` | 14 | **发布产物**（父卡已 7/7 与线上逐字节一致，见 `sha-compare.txt`） |
| GZ-LIVE（旁证） | rsync 自 `gz:~/intranet-nav-sandbox-repo` | 108 | 过时 sandbox：dist 为旧构建（与 RELEASE-DIST 哈希不一致），**不是本次发布产物** |

说明：gz sandbox 的 dist 与 RELEASE-DIST 哈希不一致（旧构建，缺 ai-radar/kill-line 新交付），故产物门禁只以父卡已锚定线上 7/7 MATCH 的 RELEASE-DIST 为准；gz 侧仅作旁证与素材归集。

## 2. 检测器自检（零命中可证伪）

以构造伪值逐条喂入 15 类检测器，**全部命中**：assign_secret=PASS aws_key=PASS bearer=PASS cn_mobile=PASS email=PASS github_token=PASS gitlab_pat=PASS google_api=PASS ipv4=PASS ipv6_ula=PASS npm_token=PASS openai_key=PASS privkey=PASS slack_token=PASS tailscale=PASS。
自检总判定：15/15 PASS。

## 3. 隐私内审清单（真值只报文件/行号/类型/计数）

### 3.1 RELEASE-DIST（发布产物）

扫描 14 个文件：**命中 0**（密钥/令牌/PII/邮箱/手机号/IPv4/IPv6/敏感赋值全部 0）。**PASS**。
旁证 GZ-DIST 9 个文件同样命中 0。

### 3.2 RELEASE-SRC（发布源码）

| 类型 | 文件 | 行号 | 出现数 | distinct | 判定 |
|---|---|---|---:|---:|---|
| ipv4(LOOPBACK) | CONTRIBUTING.md | 12 | 1 | 1 | 本地测试/文档示例，非拓扑、非 PII |
| ipv4(LOOPBACK/THISNET) | HANDOFF.md | 35 | 2 | 1 | 文档示例，误报 |
| ipv4(LOOPBACK) | README.md | 149,150,164,165 | 4 | 1 | 本地测试服务，误报 |
| ipv4(多段) | deploy/上线与验收记录.md | 64,70,71,87,113,134,135,136,137,141,208,216 | 17 | 4 | 见 §4：**L113 为 CGNAT 处置项**，余为文档/公网 DNS |
| ipv4(THISNET/public) | deploy/服务器变更记录.md | 110,116 | 2 | 1 | 运维记录示例，非产物 |
| ipv4(public/LOOPBACK) | deploy/用户确认记录.md | 14,18 | 3 | 3 | 公网 DNS/本地测试，误报 |
| cn_mobile(误报) | deploy/软件追踪系统-上线与验收记录.md | 74,75 | 2 | 1 | 64 字符十六进制摘要中的 11 位数字片段，无联系字段、无关键词 → 摘要碎片，非 PII |
| ipv4(THISNET/public) | deploy/软件追踪系统-服务器变更记录.md | 148,221,232 | 3 | 2 | 运维记录，非产物 |
| ipv4(THISNET) | deploy/软件追踪系统-本地验收记录.md | 145 | 1 | 1 | 运维记录，非产物 |
| ipv4(LOOPBACK) | design-session/.../shoot.mjs | 24 | 1 | 1 | 本地截图脚本，误报 |
| ipv4(LOOPBACK/EN) | docs/pj3-audit/axe-*.json（7 文件） | 见证据 scan_local.json | 70×6+68×2+... | — | axe `tags[]` 的 `EN-x.x.x.x` 条款号 + 1 处 localhost，**误报** |
| ipv4(LOOPBACK) | docs/pj3-audit/*.md/.txt、docs/screenshots/*、docs/visual-verification*.md | 见证据 | — | — | 本地测试 URL，误报 |
| ipv4(LOOPBACK) | scripts/cdp-shot.mjs / screenshots.sh / visual-regression.mjs | 见证据 | — | — | 本地测试 URL，误报 |
| email(误报) | scripts/check-secrets.sh | 18 | 1 | 1 | 自检 URL，口令已掩码为 `***`，fixture 非个人信息 |
| ipv4(THISNET/public) | 立项书.md | 17,74 | 2 | 1 | 项目书示例，非产物 |

分类聚合（RELEASE-SRC，管道次口径）：ipv4 命中 33 处文件中计 500 个 PUBLIC 桶 + 144 LOOPBACK + 15 THISNET + 1 CGNAT；PUBLIC 桶构成 = 472 `EN-x.x.x.x` axe 条款号 + 13 公网 DNS allowlist + 15 userAgent 浏览器版本串，**均误报**。

### 3.3 GZ-LIVE 旁证（非发布范围）

108 文件命中 52 项：ipv4 28 + Tailscale MagicDNS 主机名 23 + cn_mobile 误报 1；GZ-DIST 0。命中集中在 `deploy/*`、`HANDOFF.md`、`PLAN.md`、`立项书.md`、`docs/standards/base/release-review.md` 等运维/文档文件，含 RFC1918-10/8、CGNAT、Tailscale 主机名等**内网拓扑信息**。清单与文件/行号索引见 `evidence/scan_gz.json`、`evidence/segment_GZ.json`。该项为仓库侧隐私素材，**归集交 github BOT**，不计入本次站点发布门禁 FAIL。

## 4. 显式网段判定（命中/未命中 + 范围 + 依据）

判定规则：以**显式命名网段集合**（RFC1918 / CGNAT / ULA / 回环 / 链路本地 / 文档段 / this-network 等）为唯一裁决依据；`ipaddress.is_private` 仅作独立旁证，**不作单判**。范围按 IANA IPv4/IPv6 special-purpose 与 RFC1918/RFC6598/RFC4193 显式列举。

| 网段 | 范围 | RELEASE-SRC 命中 | 计数(A/B) | 判定依据 | 处置 |
|---|---|---:|---|---|---|
| RFC1918-10/8 | <INTERNAL_IP_RFC1918>/8 | **未命中** | 0/0 | 显式集合逐条 `in` 判定 | 无 |
| RFC1918-172.16/12 | <INTERNAL_IP_RFC1918>/12 | **未命中** | 0/0 | 同上 | 无 |
| RFC1918-192.168/16 | <INTERNAL_IP_RFC1918>/16 | **未命中** | 0/0 | 同上 | 无 |
| ULA fc00::/7 | fc00::/7 | **未命中** | 0/0 | 同上（Method B 另解析 9 个 IPv6 公钥/文本 token，无 ULA） | 无 |
| 链路本地 169.254/16、fe80::/10 | <INTERNAL_IP_LINKLOCAL>/16; fe80::/10 | **未命中** | 0/0 | 显式集合 | 无 |
| LOOPBACK 127/8 | 127.0.0.0/8 | **命中** | 144/144 | 本地测试 URL/axe 夹具；`is_private=True, is_loopback=True` | 误报，无需处置 |
| THISNET 0/8 | 0.0.0.0/8 | **命中** | 15/15 | 运维记录 0.0.0.0 通配写法；`is_private=True` | 非产物，保留 |
| CGNAT 100.64/10 | <INTERNAL_IP_CGNAT>/10 | **命中** | 1/1 | `deploy/上线与验收记录.md` L113；`is_private=False, is_global=False` | **P2 处置项**，见 §6 |
| 公网/未列入 | 非上述集合 | 命中 | 500/509 | 472 EN 条款号 + 13 公网 DNS + 15 userAgent；B 额外 9 个 IPv6 token | 误报 |

**为什么不能用 `is_private` 单判**：CGNAT 100.64/10 的 `is_private=False`（Python 口径）但 `is_global=False`，即“非私网”却“非全球可达”；若只按 `is_private` 会将其误放行为普通公网地址。显式网段集合给出 CGNAT 叠加层定性，以完整集合复核后 `explicit-set=PUBLIC 且 is_private=True` 的差异项 **0 条**。

## 5. 双方法复核结论

- **方法 A（规则匹配 / 静态检索）**：正则提取点分四段 + 显式命名 CIDR 集合逐条判定。
- **方法 B（独立方法 / 分隔符分词解析）**：不依赖同一正则，按非 `[0-9a-fA-F.:]` 分隔符切词后 `ipaddress.ip_address()` 解析（含去端口），再显式归类；并以字符形状掩码人工核对上下文。
- **一致性**：RELEASE-SRC 上四段 IPv4 各网段计数 **A=B 完全一致**（LOOPBACK 144、THISNET 15、CGNAT 1、PUBLIC 500）；B 的 PUBLIC 桶 509 与 A 的 500 差额 9 **已定位为 B 额外解析的 9 个 IPv6 token**，非结论冲突。
- **产物交叉复核**：RELEASE-DIST 14 文件 0 命中；GZ-DIST 9 文件 0 命中；二者与 RELEASE-SRC 的方法 A/B 结论互证。
- **复核判定：PASS（双方法对网段命中/未命中结论一致，差异可解释且已归一）**。

## 6. FAIL 与处置项（精确位置）

- **阻断性 FAIL：0**。发布产物无敏感真值、无内网网段泄露，站点侧隐私门禁 **PASS**。
- **P2 处置项 1 条**：`deploy/上线与验收记录.md` **L113**（sha256 `57f6b4bda0f9876d6a7427546a89c2c523e7ac5cfc985f9b1c866ee8d3785674`），类型 = CGNAT-100.64/10 网段标注（内网拓扑披露，非 PII、非产物）。建议：改占位符；素材交 `github` BOT 做仓库侧隐私处置，**本卡不改仓库**。
- **非本卡 FAIL（旁证素材）**：GZ-LIVE 的 Tailscale 主机名/RFC1918/CGNAT 内网拓扑命中（文件/行号见 `evidence/scan_gz.json`、`evidence/segment_GZ.json`），因属过时 sandbox 且不在发布产物内，不计入本门禁；交 github BOT。
- 父卡遗留观察（非本卡 FAIL）：父证据 `sha-compare.txt` L3 含 1 处 RFC1918 引用（线上比对目标），属证据包内部信息，不随产物发布。

## 7. 被验文件哈希清单

### 7.1 发布产物（RELEASE-DIST，14 文件，sha256）
```
071aa3216df4fe0c2e3bf79912065cfe7f5921412657837c1ea872748e771243  ./_astro/BaseLayout.CpTC8AJz.css
d475a55ba73d32becd777670a1a6305fa4dba12fb3139054ffefc081b5c91763  ./_astro/KillLineSection.astro_astro_type_script_index_0_lang.Bjg-Nv0v.js
9ea6850c7dfc6c9f62d13c1e1af42f1a09b7b9daaf59c36e440176c8e9f69d59  ./_astro/PointerOverlay.astro_astro_type_script_index_0_lang.Dh6PacAj.js
181f6eca1c3649c8cd03dd03eeb9f95e8ad11fb6a392beb8dc8f159004ced7d3  ./_astro/ai-radar.BTlpVTnN.css
1e59dcea309a13ef988dd51deec1d6b9b0719b85bdf95bed02f5a9dd09f74c48  ./_astro/concert-tracker.BT_P-5Rq.css
e8ad4f089e457196363f45f71d7d38da69783b14f8727a29dbb789413325917b  ./_astro/concert-tracker.DYuRC3Zd.css
da7417ab237a6947462eff39cf8056b1c48d973113359ba3e2f35055a3152589  ./_astro/concert-tracker.astro_astro_type_script_index_0_lang.CUOIPC9B.js
7fd4facb6c87ab1b95f77dd7eeda51a53349e74e339f7997b56612bcb34801f5  ./ai-radar/index.html
741a87b946a85619af17c89864229c22ae43fe90ac5ed3cc3502250bc736dcca  ./concert-tracker/index.html
2aa70763f34b5aff9ffc1445abcf2bbca94d4169fbcab878938e4a5b4be6d402  ./data/kill-line/snapshot.json
5726c5d58d1382cc6982727436faab73fc8f98d529108ad7d3fdf234faac88d4  ./index.html
df72daadd03fe02f5f0b79b7a95aedb36f5186283dbefa37f6391e2477487b5a  ./password-generator/app.js
28bae3d8fe3138272a92f468937e179f5fa3ff9d26f7a7627cfe1117d6061bae  ./password-generator/crypto.js
a03ead865faa8705855c0f3107de9358450523f089ab99668f58acbc6d9b9b72  ./password-generator/index.html
```
其中 7 个核心资产与父卡线上 7/7 MATCH 清单逐字节一致（`BaseLayout.CpTC8AJz.css` / `ai-radar.BTlpVTnN.css` / `KillLineSection...Bjg-Nv0v.js` / `PointerOverlay...Dh6PacAj.js` / `concert-tracker.BT_P-5Rq.css` / `concert-tracker.DYuRC3Zd.css` / `concert-tracker...CUOIPC9B.js`）。

### 7.2 命中文件（RELEASE-SRC，35 文件，sha256；md5 见 `evidence/scanned_files.md5`）
```
d8bbb8aa3810a529673862c623b742d0fb1b7700a9f29a10679fc37711abd72a  CONTRIBUTING.md
c0fd6bd11bd5a4c9c466fa98f070862af9a10aacec69d841da31ccd6895de8d0  HANDOFF.md
8b39fe80a8e4ad6123072aa068b96fc0f7d49595935d9d6cdaf23f2afcdf30fd  README.md
57f6b4bda0f9876d6a7427546a89c2c523e7ac5cfc985f9b1c866ee8d3785674  deploy/上线与验收记录.md
ac0b2e71bb6c53f1f75c45a6c04db9f28b558e0ae297a2eefc0c8826114544de  deploy/服务器变更记录.md
85ef94fc70daf8bce8bbceab709fe9d23c203dddfacb8079ae36968e85c758da  deploy/用户确认记录.md
c495d283fce9e409a2a60973421d8ecc4dee1ab0385a91dded6403f6cd061380  deploy/软件追踪系统-上线与验收记录.md
b7c2f8204b5d3a2fa13c3a0bfac58b3baa93e9487e5d176b5d255bccbac89755  deploy/软件追踪系统-服务器变更记录.md
8e6ff810288c339a7afa49c0e56d5e9c35a839528c1a1cc64b132999c232c146  deploy/软件追踪系统-本地验收记录.md
683a23130bd595aa84cd8faf98be5b845efe9deb81339064a7e8e28e8f3dce87  design-session/visualizations/s2-2026-12-18-ct/shoot.mjs
2d1840c9692063026131338ae45070230373abda145a0dfc7f6b06dc1e65923c  docs/pj3-audit/README.md
07dbe0062007c7be159e2605061877f824d558ccd460df1014121202542f11de  docs/pj3-audit/axe-concert-tracker-wcag21aa-mobile.json
e9e1cc300556d3b7bea896711469ca89f1af1c47a83a3040e27b91762a9244f0  docs/pj3-audit/axe-concert-tracker-wcag21aa.json
fe5f7175e3ab1dd98e41b91117e4226fa684ded87043f76246887a7eb481270f  docs/pj3-audit/axe-legacy-following-wcag21aa.json
2676f60c5e7761bd4ed8fff62d6a78fec5f583aca9a86e14bb1919b6e59cd212  docs/pj3-audit/axe-legacy-index-wcag21aa.json
d9cab97a9cbcd20aaaa91a7f0977dcd075ca0dc595c1a8ed6b50c44dd8f32967  docs/pj3-audit/axe-pj1c-full.json
c34c2c8eb68cf64501356a0ae0acdd8fce4d3fba54cafe3c212a9553b3e245e3  docs/pj3-audit/axe-pj1c-wcag21aa-29cities.json
a2920bfa9049782466734da4091640b0526cd37678cf8d40a827106eada62a29  docs/pj3-audit/axe-pj1c-wcag21aa.json
70dbae3850147878731fb73fa611bea0446b988cc65c8a5be05870f9f037893b  docs/pj3-audit/axe-run-logs.txt
429c83a2c6e77e9bbd1ba3b4b8872af335bb112fbdf9ad20862866a10b69a70f  docs/pj3-audit/pj1c-375x812-29cities-chart-metrics.json
e711a5d71ef85824dd30abaf08f55bc144043214558961096d5c16dd80a83991  docs/pj3-audit/pj1c-375x812-29cities-detail.json
bcaf2df60911b4b74360883f563904d97d5fb47e2554560846ad3d19172538f3  docs/pj3-audit/pj1c-375x812-29cities-dom-metrics.json
fb37f78ec2c48d10978a35d576a7f7b960e2c6b6dba3c5990a2136593206e417  docs/pj3-audit/pj1c-375x812-detail.json
448d6e8c034e94bf94d843f1ad018578d115ff1cddf30fab54f4f6e03c89fe86  docs/pj3-audit/pj1c-375x812-dom-metrics.json
e6d9b0534e8e7008fd10137f9328cb9aa1a730876d37533f274c2f709a487f74  docs/pj3-audit/pj1c-recheck.md
4b53535181c24d1d9f1c85ba3dc98eea25d9e67a2058fca7a9e4d7f7525ee2c5  docs/screenshots/README.md
11d4a862e6dea91e4ac40b4f94ddf75a46650fc28e6ce4df0e55db21b8b43c8a  docs/screenshots/concert-tracker/ct-lighthouse-mobile.json
41251949f9199c66e9d04677dad120b40b5665427a6026d19e38b8793aa4aedd  docs/screenshots/entry-lighthouse-mobile.json
c6e04df7eb644bf4f18ba30591a8ce3480216608f85132fd26e497a907e9302a  docs/visual-verification-concert-tracker.md
90c999abfc3d213300b87c4ffa0b78a614283c997f9e79ccb7010bc3ebc29788  docs/visual-verification.md
86657dedc87353e46433714bd80d97ed7439274c5973257f12c8953b9165c0d7  scripts/cdp-shot.mjs
7048bf3014863563f030cd6f942a9f6664c509f96f4d38e40480ac3e1ca735f1  scripts/check-secrets.sh
99e17ca034587a1e8855950148a723828c5e6d532dbc93cbcc0461f0c1ae39b4  scripts/screenshots.sh
8ac2c9a5823e1154665b23f6fef5268a2e8bdc43d0441316199dfc21d17516b0  scripts/visual-regression.mjs
449d23c9033e59dfbf580a632c2e9b21b6bd407f69691a6191172eea85ed6bdc  立项书.md
```

## 8. 放行结论

- 站点侧隐私门禁：**PASS / 放行**（RELEASE-DIST 0 命中；双方法复核一致；显式网段判定完成）。
- 可交 ops 部署；生产发布最终批准属 PM/站长。
- 附随事项：P2 处置项与 GZ-LIVE 内网拓扑素材交 `github` BOT；本卡未修改仓库、未发布、未复现任何真值。

---
报告路径：/Users/fergus/workspace/concert-tracker/qa-privacy-audit-t_9cf58793.md
sha256/size 写入同目录 `.md.sha256` 旁证文件（自哈希不入正文）。
