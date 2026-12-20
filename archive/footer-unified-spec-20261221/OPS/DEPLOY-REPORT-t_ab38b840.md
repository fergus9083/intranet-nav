# 部署与线上冒烟报告 · t_ab38b840

**三态：PARTIAL**（部署执行与双端口冒烟取证全部实跑完成；未完成项 2 项，均为按任务要求当场建卡承接的 hotspot，待 frontend + PM/站长裁决后二次增量部署。未宣布最终生产发布 PASS —— 归 PM/站长。）

- 执行时间：2026-12-21T05:3x+0800
- nonce：`tab38b840-smoke-d3c1e9fd1f54`
- 门闸：父卡全 DONE、unsatisfied_parents=[]；最新 QA t_a30f6f1a = GO / release_gate=OPEN，明确放行本卡。<HOST> 权威源 4 文件 md5 复测未变（无并发写）。
- 唯一产物：<HOME> 文件；逐文件 shasum -a 256 -c SHA256SUMS = 30/30 OK；聚合 a6c28dc6…998f）。
- 边界：仅写新侧 <DEPLOY_ROOT> <DEPLOY_ROOT> rsync、无 --delete；未改 nginx/CSP；未操作 GitHub；未输出真值。

---

## 1. 已落盘文件（绝对路径 / sha256 / size）

| 文件 | sha256 | size |
|---|---|---|
| <HOME> | （见同目录 .sha256 侧车） | （见侧车） |
| <HOME> | 7995977701420bb9e0f48bc7f642d897cd8cf39bc08fa9a887d29ca25ad75f0b | 2281 |
| <HOME> | 69404aa7f24f9ad58b2515be78d192b45930eb2df8278832f792c077651ff344 | 5440 |
| <HOME> | 9c3d53a9511ecd5c71f23bbe58911f8ac6821108c9f576c53d7bd799c9e1aa94 | 484 |
| <HOME> | 6f794fd7786bf4cbc7e48e55a791227bdc67869cd8221a48b9edc3b2dea02e88 | 29 |

---

## 2. 部署范围与 sha256 比对（正确产物 vs 线上）

部署前只读比对：live 与产物 29 文件中 4 个已 SAME、其余 DIFF/MISSING。判定后增量部署 23 文件（13 覆盖 + 10 新增），2 个文件按 hotspot 规则未覆盖（见 §6）：

- 部署集：17 个 bot-context HTML + concert-tracker/index.html + tool-skeleton/index.html + 4 个新增哈希资源（BaseLayout.C0Qd6KH0.css、BotContextApp.Ki7TgAKz.css、BotContextApp…CclQG-fl.js、SiteFooter.DKnIzhbP.css）。
- 上传校验原文：`cd <dist> && tar -cf - <23 files> | ssh <HOST> 'tar -C /tmp/t_ab38b840-upload -xf -'`，随后 `cd /tmp/t_ab38b840-upload && sha256sum -c /tmp/t_ab38b840-deploy.sha256` → 23/23 OK（无传输损坏）。
- 安装：`ssh <HOST> 'bash /tmp/t_ab38b840-install.sh'` → INSTALLED=23（sudo install -o root -g root -m 644，无 rsync/--delete）。
- 线上哈希校验原文：`cd <DEPLOY_ROOT> && sha256sum -c /tmp/t_ab38b840-deploy.sha256` → ONLINE_SHA_OK=23/23（线上文件 sha256 与产物逐字节一致）。
- 受保护文件未改实测：index.html=50112c46…34449（未动）、github-stats/index.html=1b5c030f…d266（未动）；nginx -t OK。

---

## 3. 备份与回滚

- 备份目录（绝对路径）：<DEPLOY_HOME>
- 内含：files/（14 个被覆盖文件原件）、overwrite.list、newfiles.list（9 个新增）、LIVE_MANIFEST.sha256（改前 live 逐文件哈希）、rollback.sh。
- 可粘贴回滚命令：`ssh <HOST> "bash <DEPLOY_HOME>"`
- 回滚 dry-run（非破坏，prod 写=0）：staging 注入 marker → 回放 restore → marker 1→0，且改后 sha256sum -c 路径重写清单全 OK；DRYRUN_RC=0。证明回滚能覆盖被改文件；新增文件由 newfiles.list 精确删除（非整包 --delete）。

---

## 4. 线上冒烟（80 与 8443 双端口，curl 原文 + 实际输出）

证据文件：smoke/smoke-body.out、smoke/smoke-full.out、smoke/smoke-tokens.out（均含 nonce tab38b840-smoke-d3c1e9fd1f54）。

命令体（<HOST> 上执行，端口 80 走 http、8443 走 https -k）：
```
code=$(curl -sS -k -o <raw> -w '%{http_code}' "http(s)://<IP>:<port><path>")
proof=$(grep -oF '最后更新：' <raw> | wc -l)
bsha=$(sha256sum <raw> | awk '{print $1}')
```

实测结果摘要（节选，完整见证据文件）：

| 端口 | 路径 | HTTP | proof 计数 | body sha256 | 与产物一致 |
|---|---|---|---|---|---|
| 80 | /bot-context/ | 200 | 1 | ef0910806d… | OK |
| 8443 | /bot-context/ | 200 | 1 | ef0910806d… | OK |
| 80 | /bot-context/ops/ | 200 | 1 | e70c0aae10… | OK |
| 8443 | /bot-context/ops/ | 200 | 1 | e70c0aae10… | OK |
| 80 | /concert-tracker/ | 200 | 1 | acb1bb5dc0… | OK |
| 8443 | /concert-tracker/ | 200 | 1 | acb1bb5dc0… | OK |
| 80 | /github-stats/ | 200 | 1 | 1b5c030f74… | live 批准版（见 §6） |
| 8443 | /github-stats/ | 200 | 1 | 1b5c030f74… | live 批准版（见 §6） |

全部 16 个 bot-context 角色页在 80/8443 双端口均 HTTP 200、proof=1、sha 与产物一致（32 行，见 smoke-full.out）。

- 首页 href 列表实测（双端口一致）：/password-generator/、/birthday/、/concert-tracker/、/go-quota/、/ai-radar/、/bot-context/、/github-stats/ —— 含全部本次部署子页入口（完成标准 #3 满足）。
- 配套资源：7 个 CSS/JS（含 4 个新增）在 80/8443 均 HTTP 200。
- CSP：curl -D - | grep -c '^content-security-policy:' = 1（双端口）。
- 零内联零外链：http_scheme=0, @import=0, inline_style=0, bare_script=0，仅同源 <script src="/_astro/…">（双端口，见 smoke-tokens.out）。
- console error：浏览器独立会话 ops-ab38b840-smoke 预注入 error/console.error 钩子后加载 bot-context 与 concert-tracker → []（0 错误）。
- 观察项（非 FAIL）：bot-context 应用 CSS 含 `html:has(.bc-app) :where(.site-header,.site-footer){display:none}`，静态页脚在 SPA 挂载后视觉隐藏（与 QA 批准产物逐字节一致）；raw body proof 计数仍=1。交 frontend 知悉，非本次部署引入。

---

## 5. Hermes 例行任务注册/校验

hermes-task-map.json（11 条）：task_name/page_id 唯一、6 字段齐全；每页 data-footer-page 均能映射到条目，owner 与页脚「负责人」一致（导航站值守BOT / GitHub 管家），next_run 与页脚「下次预计更新」一致（github-stats=09:00，其余未排期）。
- 唯一排期项 /github-stats/（GitHub 管家 / 09:00）对应真实 cron e08512e65b1e（ghpop-collect-daily，0 9 * * *，next 2026-12-21T09:00+08:00）。
- 回写/告警机制（<HOST> scripts/footer-callback.mjs）：writeFooterSuccess 仅成功写 last_success_at；reportFooterFailure 不改该字段并 console.error 告警（QA t_a30f6f1a 已复验）。
- 本卡只做校验，未新建 cron（配置变更需批准）；其余 10 页为「未排期」占位，按项目约定暂不注册真实 cron。

---

## 6. 未完成项（hotspot，已当场建卡承接）

1. 首页 index.html 设计分叉：live 为 masthead/tool-grid 超集（7 href 含 /github-stats/ + PointerOverlay + 旧页脚），产物为 tool-list（6 href + 统一页脚）。覆盖会删导航入口（完成标准 #3）并回退设计，故未覆盖。follow-up t_8d8ef01b（负责人 frontend，依赖 PM/站长裁决 + t_ab38b840）。
2. github-stats 写集冲突：live 1b5c030f（并行链 t_c9c0474d 的 P2 真值修复，留痕=3）vs 产物 0fcebcf2（SAMPLE 回退，留痕=1）。覆盖会回退 P2 修复，故未覆盖；live 当前已满足双端口完成标准。follow-up t_c5999900（负责人 frontend，依赖 PM/站长裁决 + QA 复验 + t_ab38b840）。
3. 观察：/tool-skeleton/ 无 nginx location 路由、且不在首页 href 列表 → 线上 404（部署前既有，非本次引入，非导航完成路径）。文件已上线但不可达；如需可达需另开卡补 nginx location（配置变更需批准）。

---

## 7. 交接

- reviewer：请复盘 §2 变更文件+§3 回滚命令+§4 冒烟结果（HTTP 状态）与两处 hotspot 处理是否符合口径；本部署者不自报最终生产发布 PASS。
- PM/站长：需裁决 §6 两项 hotspot 的唯一口径并放行二次增量部署；最终生产发布批准归 PM/站长。
- 回滚能力全程保留（rollback.sh 已 dry-run 验证）。
