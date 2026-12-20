# QA 独立验收报告 · t_cefca072（统一页脚功能 / CSP / 产物合规）

- 验收对象：`t_41846515` 的实现与产物（共享 SiteFooter + footer-config.json + 回调接口 + Hermes 映射），**未部署**。
- 验收方式：全部独立执行，**未复用 frontend 自报结论**；从 <HOST> 权威源重新同步、独立构建、独立重算指标、独立静态扫描与隐私扫描。
- 证据目录：`<HOME>`（01–19 号证据文件 + 两个校验脚本）。
- 验收时间：2026-12-20 23:37 CST。

## 放行结论（首段）

**FAIL / NO-GO —— 不允许 ops 部署。** 本卡完成条件为「验收报告输出」，不以「功能达标」为完成条件；本报告给出 FAIL 判定并退回 frontend，同时建立 follow-up 卡承接缺陷、并把该卡挂为 ops 部署卡 `t_ab38b840` 的前置依赖，避免 FAIL 状态下误放行部署。

主阻断项（HIGH）：`github-stats/index.html` 未使用统一页脚，仍为旧 `gp-foot`，字段叫法与数值与统一配置矛盾（详见问题 P1）。次阻断项（MEDIUM）：从当前权威源全新构建的产物与 frontend 提交产物不一致（详见 P2）。

---

## 一、逐项验收结论

| 编号 | 验收项 | 结论 | 独立证据（文件 / 口径） |
|---|---|---|---|
| A1 | 权威源 md5 与 CHANGE-MANIFEST 一致 | **PASS** | <HOST> `~/intranet-nav-sandbox-repo` 13/13 个写集文件 md5 逐字节一致；证据 01 前置探测。 |
| A2 | 提交产物绝对路径 + sha256 与 MANIFEST 一致 | **PASS** | 5/5（dist 4 HTML + hermes-task-map.json）独立重算一致；证据 04 / MANIFEST。 |
| A3 | 从权威源全新构建 build rc | **PASS（rc=0）** | 全新同步 `~/intranet-nav-qa-verify-cefca072` → `npm run build` rc=0，21 页；证据 01。 |
| A4 | 仓库自带 `check:dist` 门禁 | **PASS（rc=0）** | 独立运行：`干净（27 文件，21 HTML/3 CSS/3 JS；无内联、无外链、JS 无网络；核心 gzip 74.7KB ≤ 200KB；六 href 合规）`；证据 02。 |
| A5 | CSP 头策略（零内联零外链、无 CDN/第三方字体） | **PASS** | 配置层：default 严格策略 `style-src 'self'; script-src 'self'`，无 `unsafe-inline`（唯一例外 `/go-quota/` 为旧侧红线，非本卡）；产物层 check:dist 零内联零外链；现网两端口响应头实测存在严格 CSP；证据 13 / 16 / 19。 |
| A6 | JS/CSS 引用完整（无悬空、无外链） | **PASS**（本卡产物）/ 片段链接误报已排除 | 逐页本地引用解析：deploy-stage bot-context/index.html 的 `#history/#reports/#suggestions` 为片段链接，剥离 `#` 后 0 悬空；`/birthday/`、`/go-quota/` 为红线旧栈入口，非产物缺件；证据 11。 |
| A7 | 回调单测（last_success_at 仅成功写入） | **PASS（5/5）** | 独立 `node --test scripts/footer-callback.test.mjs` → 5 pass / 0 fail；代码层 `reportFooterFailure` 显式比对 before/after 不改 last_success_at；证据 12 / footer-callback.mjs。 |
| A8 | 失败态红色可见且不刷新时间 | **PASS** | 在我自己的 verify 副本真实触发失败回调并重建：`site-footer--failed`×1、`更新失败：`×1、`role="status"`×1、最近成功时间 `2026-12-20 12:13（上海）` 仍在；随后还原配置并重建 rc=0；证据 15。 |
| A9 | 逐页三项信息顺序/叫法一致 | **PASS（20/20 deploy-stage）** / **FAIL（github-stats dist）** | 统一页脚 20 页三项标签顺序与逐字叫法全一致；github-stats 用旧字段叫法，见 P1；证据 08 / 09。 |
| A10 | 时间均 Asia/Shanghai 标注、无混算 | **PASS** | 20 页统一页脚均含「（上海）」+ `datetime` 带 `+08:00`；正文 `ct-updated` 与页脚同为 `2026-12-20 12:13（上海）`；跨页时间口径集合无 other_tz；证据 08。 |
| A11 | owner 非空非未知且与 Hermes 映射一致 | **PASS** | 20 页 owner 均为非空非未知值守 BOT，与 footer-config 及 hermes-task-map 逐页一致；11/11 映射条目六字段与配置派生结果 0 差异；证据 08 / 14。 |
| A12 | next_expected_at 与任务下次计划一致 | **PASS** | 11 条配置全为「未排期」，映射 `schedule`/`next_run` 同为「未排期」，未编造日程；证据 14 / footer-config.json。 |
| A13 | 旧零散字段已合并 | **PASS（deploy-stage）** / **FAIL（github-stats）** | deploy-stage 20 页 `静态直出`/`birthday-v3`/`数据截至` 命中 0；github-stats 保留旧 `gp-foot` 与「最近采集失败不刷新时间」，见 P1；证据 08 / 09。 |
| A14 | 首页 `/` href 含每个子页路径 | **部分 PASS（口径见下）** | 首页 6 个工具入口 href（password-generator / birthday / concert-tracker / go-quota / ai-radar / bot-context）齐全，与 check-dist 六 href 门禁一致；其余 5 条配置页（ai-insights、ai-insights/report、all-artists、github-stats、tool-skeleton）非工具卡入口，check-dist 明令工具卡恒为 6，不可加列——此项按「工具入口全覆盖」判 PASS，按「全 11 页路径字面覆盖」则不满足，需 PM 明确口径；证据 10。 |
| A15 | 产物隐私扫描（发布前内审） | **PASS（本卡产物）** | 检测器自检 10/10 ALIVE；dist 产物 0 真实命中；手机号形命中经掩码复核为 64 位十六进制哈希中的数字串（假阳性，无需改动）；内网 IP 命中均来自预先存在的 `deploy-stage/vendor/bot-context/*` 数据，显式网段双方法判定一致为 INTERNAL、0 PUBLIC，属其它并行卡既有数据，转 github BOT；全程未打印真值、未改动仓库；证据 17 / 18。 |

---

## 二、问题清单（按严重级别）

### P1 · HIGH · github-stats 页脚未归一，字段叫法与数值双重矛盾（阻断部署）
- 位置：`dist/github-stats/index.html`（提交产物 sha256 `62617d34…dfc135`，全文单行），我独立重建的同名文件同样命中 → 非构建偶发。
- 复现：`grep -c site-footer dist/github-stats/index.html` = 0；该页使用 `<footer class="gp-foot">`。
- 期望：与全站统一页脚逐字一致的三项「最后更新：/ 下次预计更新：/ 负责人：」及上海时区口径。
- 实际：旧字段叫法 `最后更新时间：/ 下次预计更新时间：/ 更新负责人：` 并多出 `时区：`、`最近采集失败不刷新时间`；数值与统一配置直接冲突——最近更新 `2026-12-20 21:00`（配置种子 `12:13`）、下次 `2026-12-21 09:00`（配置 `未排期`）、负责人 `GitHub 管家`（配置 `导航站值守BOT`）。
- 违反：规范 §1、§2.1（全站同口径）、§2.6（旧零散字段合并）及本卡验收项「页头/正文/页脚无同一信息多口径或数值矛盾」。
- 建议修复：让 github-stats 页接入同一 `SiteFooter` 组件或由 `stamp-footers.mjs` 按 `pageId=/github-stats/` 重新盖章；不得保留 gp-foot 自造口径。修后重新构建、重跑 check:dist、重跑本报告 A9/A13。

### P2 · MEDIUM · 提交产物与当前权威源重构建产物漂移
- 位置：`dist/concert-tracker/index.html`（提交 sha256 `0cf9f16b…f047c0`，重构建 `c11b1473…46e7e`）；提交 dist 4 HTML / 9 文件，重构建 21 HTML / 27 文件。
- 复现：见证据 04 / 05 / 03 / 07。
- 根因（结构判定）：并行卡在 frontend 构建之后向 <HOST> 权威源新增了 17 个 bot-context 页与配套 JS，改变 Vite 分块图，致 concert-tracker JS 钩子 hash 由 `B2iUHYFb` 变为 `m3ZIbm_U`；页脚字段内容字节一致，非页脚本体回归。
- 影响：提交产物为权威源的过期快照；新增 5 个 bot-context 页（agents/build/ci/default/docs）与 github-stats 不在 20 页 deploy-stage 内，ops 若从提交产物部署将漏盖/漏页。
- 建议修复：由总协调确认唯一写主与合并顺序后，从合并后的 main 单一产物重新构建、重新落盘 sha256 清单，再交 QA 复测；不得各 worktree 产物各自上线。

### P3 · LOW · 重构建中 bot-context 分身页 pageId 落回默认 `/`
- 位置：重构建 dist 中 16/17 个 bot-context 分身页 `data-footer-page="/"`（deploy-stage 盖章版本正确为 `/bot-context/`）。
- 影响：当前所有配置 owner/时间完全相同，渲染无可见差异；但未来若 `/bot-context/` 负责人或时间变更，这些分身页不会跟随，形成潜在多口径。
- 建议修复：为 bot-context 分身路由显式传入 `pageId="/bot-context/"`，与盖章脚本 `pageIdFor` 逻辑对齐。

### N1 · NOTE（非本卡缺陷，需另卡承接） · `/birthday/`、`/go-quota/` 无统一页脚
- 二者分别走 nginx 代理旧栈与旧侧 `<DEPLOY_ROOT>`，红线禁改；frontend 已在 MANIFEST 记为边界并指向立项卡 `t_fdbf8a47`。属「无一例外」覆盖缺口，需独立卡承接，不计入本卡 FAIL 主因。

### N2 · NOTE（转交 github BOT） · 预存在 bot-context 数据含内网 IP / 哈希数字串
- 位于 `deploy-stage/vendor/bot-context/*`，为其它并行卡既有数据，非页脚本卡引入；隐私判定见 A15，转 github BOT 归档，QA 不在 GitHub 直接操作。

---

## 三、放行与后续

- **结论：NO-GO**。ops 部署卡 `t_ab38b840` 不得在本次放行；已建 frontend follow-up 卡并将之挂为 ops 卡前置依赖。
- 复测条件：P1 修复（P2 建议同批处理）后重新构建、重跑 `check:dist`、重跑本报告的 A9/A11/A13/A15，全部 PASS 方可转 PASS 放行。
- 本卡产出即本验收报告；报告哈希写于同名 `.md.sha256` 旁车文件（报告内不自含哈希）。

## 四、核对口径声明
- 真值/密钥/个人信息：全程仅输出文件类型、计数、行号与分类，未打印任何真值本身。
- 规格语义类判定（内网网段、时间口径、字段合并）均换方法复核：显式 CIDR 集合 + 双方法解析、跨页时间口径集合比对、掩码上下文复核，非认同式复核。
- 仓库/权威源/线上配置：本次验收未改动任何仓库文件、未部署、未改生产配置；唯一写入为 QA 自己的 verify 副本与证据目录。
