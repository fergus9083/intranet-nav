# 雷达流水线改造 · 上线复盘报告

**三态：DONE**

- 卡片：`t_17a0e983`（父/根卡 `t_7ceba0a2`，2026-12-20 CST）
- 复盘范围：radar_diff.py / conclusion.py / bark_notify.py / 看板结论条 / gz 新侧部署 / 端到端 QA
- 报告：`/Users/fergus/workspace/concert-tracker/t_17a0e983-radar-pipeline-retrospective.md`（size 16166 B；sha256 6a634959023904d45ffce223e4be56b50ad1fa5c3672257de6108cf568951337；口径：删除本行后对全文取 sha256）
- 检查清单：`/Users/fergus/workspace/concert-tracker/team-release-checklist.md`（8271 B；sha256 `476658aca6a2917a0638099dd5b375fa8767b5ca3d164271fed3dd0d3a9b51f9`）
- 未完成项：**无**。两项非阻塞遗留 A1（`BARK_DASHBOARD_URL` 未配）与 A2（未做真实抓取/真实 Bark 发送）已转入检查清单遗留表，含 owner、触发条件与验证方式。
- 口径：本报告数据来自看板 `task_runs`/`task_events` 与各 profile `state.db` 的只读统计（轮次 = assistant 消息数；工具调用 = `tool_calls` 数组元素总数；墙钟 = run started→ended），不是 BOT 自报；时间均为 CST。
- 声明：只读复盘，未改生产、未经手实现；本卡只落盘本报告与检查清单两个文件。

---

## 1. 一句话结论

6 张子卡 + 根卡全部一次通过：零返工、零阻塞、零重试，部署已上线 gz 新侧且回滚点就绪。总关键路径 **65.2 分钟**，其中 **ops 发布 27.5 分钟（42.1%）** 与 **QA 端到端复验 11.7 分钟（18.0%）** 是两大热点；二者都是“单卡承载过多串行工序 + 远程/重复命令往返”，不是模型能力问题。质量门禁本轮真实有效（QA 独立抓出 4 项非阻塞问题、PM 换方法复核全匹配），但**非阻塞问题台账、权威源声明、环境变量矩阵**仍是制度性缺口。

---

## 2. 证据链与独立口径

| 证据 | 路径 | size | sha256 | 核对 |
|---|---|---|---|---|
| 部署与冒烟记录 | `/Users/fergus/workspace/concert-tracker/t_25122ea5-radar-pipeline-deploy-smoke.md` | 7506 B | `8e7b0b081e4a737ccf77bdd02f09388813c05808a7880ba93f1339928a1fb100` | 本轮独立 `shasum` 复核，与 ops 回报一致 |
| QA 验收报告 | `/Users/fergus/workspace/concert-tracker/qa-radar-diff-conclusion-dashboard-acceptance-report.md` | 14098 B | `9a71473bddeea5300e40ed055a3eb6308fd8abc9dc1ec1eee9165bbc60e7f10f` | 本轮独立 `shasum` 复核，与 QA 回报一致 |
| PM 独立复核 | 根卡 `t_7ceba0a2` 完成元数据 | — | 三后端 + 两前端产物 sha256 全匹配 | 自有 SSH/curl + sha256，方法不同于 BOT 自报 |

- 权威源口径：本轮以 **worktrees 当前权威文件** + gz 实机 `/home/ubuntu/ai-radar/`、`/var/www/base/` 为准；`~/intranet-nav-sandbox-repo` 是过时镜像（见踩坑 P1）。
- 线上痕迹：根 HTTPS 200/5266B、严格 CSP 未放宽、结论条标记命中（30 秒结论×2 / conclusion-bar×3 / 价格下探×4）、CSS 200/10611B；旧侧 `/var/www/html` 未动。
- 数据目录 `data/{snapshots,diff,summaries}` 当前为空，符合首次真实 cron 之前的预期（对应 A2）。

---

## 3. 全队环节与耗时 hotspots（按墙钟降序）

| # | 卡 / 环节 | 角色 · 模型 | 墙钟 | 轮次 | 工具调用 | 主要工具分布 | 输出 / 推理 token | 根因 |
|---|---|---|---|---|---|---|---|---|
| 1 | `t_25122ea5` 发布 + 冒烟 | ops · `iceman-contributor-free` | **27.5 min** | 45 | **113** | terminal 107、kanban 3、skill 2、write 1 | 72,812 / 48,986 | 远程发布全流程压在单卡：备份、校验、上传、补丁、nginx、S1–S4 回放、HTTPS 冒烟；每步一次 SSH 往返，无发布脚本 |
| 2 | `t_a9bee5ec` 端到端 QA | qa · `group/free-pool` | **11.7 min** | 69 | **96** | terminal 56、read 16、patch 13、write 4、browser 4、vision 1 | 90,463 / 53,883 | 单卡承载 4 模块 × 16 场景 + 重建 + 浏览器 + 隐私扫描；重复跑构建/测试，输入 736k token |
| 3 | `t_67d3d1ad` diff 引擎 | PM · `hy4-flash` | 9.4 min | 52 | 61 | terminal 21、patch 18、kanban 7、write 7、search/read 6 | 45,836 / 19,315 | 从零实现引擎 + 16 tests + 真实 #15→#16 回放 + SCHEMA/VERIFICATION 文档；18 次 patch 迭代 |
| 4 | `t_709e5732` 结论生成 | PM · `hy4-flash` | 6.3 min | 27 | 39 | terminal 11、write 10、kanban 5、read 5、patch 5 | 37,182 / 19,367 | 契约 + 夹具 + 18 tests + 文档；write_file 占 10 次 |
| 5 | `t_37c00485` Bark 通知 | PM · `hy4-flash` | 5.7 min | 25 | 34 | read 12、terminal 9、write 4、kanban 3、patch 2 | 33,607 / 15,251 | 25 tests（真 HTTP mock）+ 去重/静默/失败告警 + schema 文档；读上游契约 12 次 |
| 6 | `t_f0acdb48` 看板结论条 | frontend · `group/free-pool` | 5.6 min | 55 | 79 | terminal 51、read 9、write 6、browser 5、vision 4 | 38,042 / 23,429 | 三态换数据重建 + 截图核对 + 7 项新单测；终端往返多但并行度高 |
| 7 | `t_7ceba0a2` 分解 + 终验 | PM · `hy4-flash` | 1.9 min | 7 | 11 | skill 3、terminal 3、read 2、kanban 3 | 9,936 / 6,127 | 分解 6 卡 + 独立 SSH/curl 复核；无浪费 |

- 6 卡合计：**273 轮 / 422 次工具调用 / 66.2 min 运行时长**；加根卡为 280 轮 / 433 次。
- 6 卡合计 token：输入 1,647,428；输出 317,942；缓存读 24,043,008；推理 180,231（根卡另 82,979 / 9,936 / 412,160 / 6,127）。
- 工具调用“计数口径”说明：各卡 top 工具之和略小于总数（其余为 kanban 工具、skill_view 等），不影响排序。

### 3.1 关键路径与等待（非工作耗时）

| 区间 | 时长 | 说明 |
|---|---|---|
| 根卡建卡 23:48:31 → 首卡 claim 23:49:42 | 71 s | 分解与派发 |
| `t_67d3d1ad` 完成 23:59:06 → `t_709e5732` claim 00:02:49 | **223 s** | ready→claim 队列等待；同期看板有其他项目 worker 占用并发槽位，属资源竞争，不是卡内工作 |
| `t_f0acdb48` 与 `t_37c00485` 并行 00:09:23–00:15:03 | −5.7 min（重叠） | 两条并行泳道，抵消了部分串行时长 |
| QA promoted → claimed | 21 s | 正常派发 |
| ops promoted → claimed | 19 s | 正常派发 |
| 总链路 23:48:31 → 00:57:26（根卡完成） | **68.9 min** | 含根卡最终独立复核 1.9 min |

---

## 4. 做得好的点

1. **分解粒度与依赖边准确**：6 卡各自单一交付物，`radar_diff → conclusion → {frontend, bark} → QA → ops` 的依赖图与实际依赖一致，QA 放行是 ops 的硬前置，没有口头放行。
2. **并行泳道有效**：frontend 与 bark 同时开工，节省约 5.7 分钟。
3. **QA 独立复验不是转述**：自建夹具、真实 HTTP mock、真实构建、真实浏览器，抓到 4 项非阻塞问题（N1–N4），其中 N1（权威源混淆）最具价值。
4. **PM 用不同方法复核**：自有 SSH/curl/sha256 对照 BOT 自报，方法不同才叫独立；本轮全部匹配。
5. **指纹链完整**：源 → 构建 → 部署逐级 sha256，且部署只认上一级哈希。
6. **回滚点与可粘贴回滚命令在发布前就绪**，旧侧未触碰，边界清楚。
7. **受控回放冒烟**：隔离目录、无外网抓取、无真实推送，覆盖首次/重复/变化/失败四态，避免副作用。
8. **隐私扫描双方法**：显式网段集合 + 上下文复核，0 真值/0 密钥/0 人名。

---

## 5. 本轮踩坑与防重犯

| 编号 | 现象 | 根因 | 性质 | 防重犯机制（已落地位置） | 验证方式 |
|---|---|---|---|---|---|
| P1 | frontend 元数据称 “gz_source_sync 10/10 md5 一致”，但旧本地镜像根本不含结论条 5 文件（QA N1） | “gz” 指代不清（镜像 vs 实机）；卡 body 未规定唯一权威源 | **制度性** | 检查清单 A1；建卡模板必填“权威源路径” | 新卡 body 含权威路径；交付物哈希注明来源 |
| P2 | 合并单测对 latency 用并集断言，缺严格单列用例（QA N2） | 测试只求“过”，未按 material type 逐项断言 | **制度性** | 检查清单 B2；QA 已补 `test_scenario_latency_throughput_shift` | 每个 material type 至少一条单列断言 |
| P3 | 看板 `conclusion.json` 的 content_hash 为合成占位 `1111…1`（QA N3） | fixture 数据直接进入展示产物，未在生产环境重生成 | **制度性** | 检查清单 C5/N3；发布后由真实 diff 重生成并断言 != 占位 | `content_hash != 1111…1` |
| P4 | INTEGRATION.md 写“15 项”，实测 16 项（QA N4） | 文档手写计数，未随测试同步 | 偶发（流程缺陷） | 检查清单 B6 | 文档计数 == `unittest` 输出 |
| P5 | 卡 body 引用 `t_25122ea5-radial-pipeline-deploy-smoke.md`，实际文件是 `...radar...` | 路径手打/转述，未从真实输出复制 | 偶发 | 检查清单 D7：交付路径必须来自真实输出并 `ls` 验证 | `ls` 引用路径成功 |
| P6 | `BARK_DASHBOARD_URL` 未配置（A1） | 无环境变量矩阵，可选变量无人认领 | **制度性** | 检查清单 A4 + 遗留表 A1（owner: ops） | `check-config` 只列变量名；推送含 url 字段 |
| P7 | 未做真实 AA 抓取/真实 Bark 发送（A2） | 为避免副作用选择受控回放，属合理取舍，但缺收尾实证 | **制度性残留风险** | 检查清单 C6 + 遗留表 A2（首次 cron 后次日抽查） | snapshots 非空、latest.json 存在、Bark 行为符合策略 |
| P8 | QA 的 N1–N4 只在 QA 报告里，部署记录未逐条处置 | 非阻塞问题没有台账与 owner | **制度性** | 检查清单 C3 | 每条非阻塞有编号/owner/截止/处置 |
| P9 | `t_709e5732` ready→claim 等待 223 s | 看板并发槽位被其他项目占用 | 环境性（非缺陷） | 遗留表 N6 观察 | 统计 promoted→claimed |
| P10 | ops 单卡 27.5 min / 107 次 terminal | 远程工序串行、逐步人工核验、无发布脚本 | **制度性** | 检查清单 D8 + 遗留表 N7（deploy.sh/smoke.sh） | 下轮 terminal 调用 ≤20 |

> 区分：P1/P2/P3/P6/P7/P8/P10 是**制度性根因**（不落模板必复发）；P4/P5 是偶发，但已用清单项兜底；P9 是环境竞争，只需观测。

---

## 6. 检查清单更新结果

已落盘：`/Users/fergus/workspace/concert-tracker/team-release-checklist.md`（8271 B；sha256 `476658aca6a2917a0638099dd5b375fa8767b5ca3d164271fed3dd0d3a9b51f9`），从 v1.0 更新到 v1.1。

**本轮确认有效的门禁（保留）**
- 依赖边表达 QA→ops 放行（C2）
- QA 独立复验 + 真实 HTTP/构建/浏览器（C1、C4）
- 跨模块数据一致性（C5）
- 指纹链（B7）
- 失败路径不污染状态（B4）
- 隐私扫描双方法（B5）
- 回滚点/边界/nginx/受控冒烟/线上冒烟/凭据权限（D1–D6）
- 链尾复盘卡 + 三态回报（E1–E3）

**本轮暴露、已补的门禁（8 项 + 1 观察）**
- A1 权威源声明；A4 环境变量矩阵
- B2 禁止弱断言；B6 文档与测试同步
- C3 非阻塞问题台账；C6 真实链路或残留风险实证卡
- D7 交付路径存在性；D8 发布耗时预算
- N6（观察）：ready→claim 队列等待

---

## 7. 模型表现记录（本轮 6 卡）

| 卡 | 角色 | 模型（真实 ID） | API 调用 | 输入 | 输出 | 缓存读 | 推理 | 结果 |
|---|---|---|---|---|---|---|---|---|
| `t_67d3d1ad` | 后端 diff | `hy4-flash` | 52 | 134,875 | 45,836 | 4,810,496 | 19,315 | DONE，16 tests |
| `t_709e5732` | 后端结论 | `hy4-flash` | 27 | 117,355 | 37,182 | 2,359,552 | 19,367 | DONE，18 tests |
| `t_37c00485` | 后端 Bark | `hy4-flash` | 25 | 120,382 | 33,607 | 2,162,944 | 15,251 | DONE，25 tests |
| `t_f0acdb48` | 前端 | `group/free-pool` | 56 | 403,832 | 38,042 | 4,052,544 | 23,429 | DONE，7 tests + 截图 |
| `t_a9bee5ec` | QA | `group/free-pool` | 69 | 736,277 | 90,463 | 7,078,080 | 53,883 | DONE/放行，16 场景，4 非阻塞 |
| `t_25122ea5` | ops | `iceman-contributor-free` | 45 | 134,707 | 72,812 | 3,579,392 | 48,986 | DONE，部署 + 冒烟 |
| `t_7ceba0a2` | PM（根卡） | `hy4-flash` | 7(+1 judge) | 82,979 | 9,936 | 412,160 | 6,127 | DONE，分解 + 独立复核 |

**结论**：6/6 DONE，0 重试、0 block、0 crash；没有任何失败可归因于模型。
- `hy4-flash`（根卡 + 3 张后端卡）：4/4 成功，结构化产出强（schema、VERIFICATION、59 项合并测试）。瑕疵是 N2 弱断言与 N4 文档计数，属测试/文档质量细节，不是交付失败。
- `group/free-pool`（frontend + QA）：2/2 成功。QA 是缺陷发现主力（4 项非阻塞）也是 token 大户（输入 736k、输出 90k）；frontend 工具调用密度最高（79 次 / 5.6 min），但墙钟短。
- `iceman-contributor-free`（ops）：1/1 成功，承担最长卡；发布记录含 sha256、回滚命令与冒烟矩阵，无错误。

**下轮 A/B 建议（只用真实模型 ID）**
1. **QA**：`group/free-pool`（本轮）vs `hy4-flash`。指标：独立发现的非阻塞缺陷数、墙钟、输入 token。QA 不能只看速度，先保缺陷发现率。
2. **frontend**：`group/free-pool`（本轮）vs `subq-savant-1.4-free`。指标：工具调用数、截图轮次、审美/响应式门禁一次通过率。
3. **ops**：模型保持 `iceman-contributor-free`；下轮变量应是“发布脚本化”而不是模型，否则无法归因。

---

## 8. 下轮减法建议（最耗时的 1–2 个环节）

### 减法 1：ops 发布脚本化（27.5 min · 113 次调用 → 目标 ≤10 min · ≤20 次）

根因是“每一步一条 SSH 命令 + 人工核验”，不是模型慢。具体做法：
- 本地一次构建，产物一次 `rsync`/`scp` 上传，不再逐文件往返。
- 远端一个幂等 `deploy.sh`：备份（生成回滚目录与回滚命令文件）→ 安装后端模块 → 最小补丁 radar.py/sync.sh → `py_compile` + `bash -n` + `nginx -t` → 输出 JSON 结果。
- 远端一个 `smoke.sh`：S1–S4 受控回放 + 线上 HTTPS/Host-SNI/CSP/标记/大小校验，一次输出 PASS/FAIL 矩阵。
- 保留人工确认点：只在脚本输出的关键结果上确认一次，而不是每步确认。
- **预期收益**：约 −17 min/次发布；风险不升，因为命令从“人肉逐步”变成“可审阅、可重放的脚本”。

### 减法 2：QA 验收单一入口（11.7 min · 96 次调用 → 目标 ≤6 min · ≤40 次）

根因是 4 模块 × 16 场景 + 重建 + 浏览器 + 隐私全部在一张卡里重复调用。具体做法：
- 提供单一 `make verify`（后端三套单测 + QA e2e + build + check:dist + npm test），一次调用产出一份机器可读报告。
- 后端逻辑矩阵与浏览器/可访问性验收**拆成两张并行卡**（都依赖四张实现卡，汇总到 ops 前合并结论），预计并行再省 3–4 min。
- QA 只复验上游未覆盖的严格用例与跨模块一致性，不重复跑上游已有的分组单测（要求上游附 `unittest` 原始输出与哈希）。
- **预期收益**：约 −5 min，且缺陷发现密度不降（本轮 4 项都来自 QA 自建用例，不是重复跑）。

### 顺带零风险收益
- ready→claim 的 223 s 等待：提高派发并发或把链路安排在板空闲时段，最多省 3.7 min，不影响质量。

---

## 9. 三态回报与完整性

- **DONE**：复盘四模块 + 部署全过程，耗时热点、根因、踩坑防重犯、检查清单、模型记录、减法建议均已交付。
- **未完成项**：无。
- **非阻塞遗留**：A1 配置 `BARK_DASHBOARD_URL`（ops）；A2 首次真实 cron（2026-12-20 08:30 CST）后次日线上实证抽查（PM + ops）。二者已写入检查清单遗留表。
- **产出文件**：
  - 本报告：`/Users/fergus/workspace/concert-tracker/t_17a0e983-radar-pipeline-retrospective.md`
  - 检查清单：`/Users/fergus/workspace/concert-tracker/team-release-checklist.md`（8271 B；sha256 `476658aca6a2917a0638099dd5b375fa8767b5ca3d164271fed3dd0d3a9b51f9`）
- **自校验**：本报告首段“报告”行的 sha256 按“删除该行后对全文取 sha256”的口径计算，验证命令：
  ```bash
  grep -v '^- 报告：' /Users/fergus/workspace/concert-tracker/t_17a0e983-radar-pipeline-retrospective.md | shasum -a 256
  ```
