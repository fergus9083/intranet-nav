# QA 验收报告 — 快照 diff 结论看板与通知（t_a9bee5ec）

**验收三态：DONE（放行）**
**报告路径：** `/Users/fergus/workspace/concert-tracker/qa-radar-diff-conclusion-dashboard-acceptance-report.md`
**执行时间：** 2026-12-20（CST）。**验收机：** 本机 Python 3.9.6 / Node ≥22 / Astro 7.5.2。
**验收口径：** 授权源以 worktrees 内当前权威文件为准（先核 md5/sha256 再构建）；旧本地镜像 `~/intranet-nav-sandbox-repo` 已过时，仅作历史对照；构建/验收在 `~/intranet-nav-ct-verify/`。

---

## 一、被验交付物与指纹（sha256，授权源=worktrees 当前权威文件）

| 模块 | 文件 | sha256（前 16） | 结论 |
| --- | --- | --- | --- |
| 雷达引擎 | radar_diff.py | `db02229a6d336c51` | 与 t_67d3d1ad/t_37c00485 一致 |
| 雷达引擎 | test_radar_diff.py | `2b2baffe7bbe2a27` | 一致 |
| 结论生成 | conclusion.py | `1339afb7e7e10229` | 与 t_709e5732/t_37c00485 一致 |
| 结论生成 | test_conclusion.py | `a76955d1411943a8` | 一致 |
| 结论生成 | summaries/latest.json | `1b7382e95281a165` | 与看板 conclusion.json 逐字节一致（见 §四） |
| 结论生成 | fixtures/*.diff.json（6） | 见 §附录A | 一致 |
| Bark 通知 | bark_notify.py | `bda5c2cfedb7ac0b` | 与 t_37c00485 一致 |
| Bark 通知 | test_bark_notify.py | `2f2c4d88a662975e` | 一致 |
| Bark 通知 | BARK_SCHEMA.md | `521a093af34a0fd0` | 一致 |
| 看板 | ConclusionBar.astro | `7843a472ad8d1243` | 与 t_f0acdb48 一致 |
| 看板 | SnapshotSummary.astro | `4f482ae53c369364` | 一致 |
| 看板 | conclusion.json | `1b7382e95281a165` | 与 summaries/latest.json 相同 |
| 看板 | conclusion-bar.mjs | `71425b23d554e622` | 一致 |
| 看板 | index.astro / base-v2.css | `186d8325…` / `d3bfd84b…` | 一致 |

> md5级核对（前端卡声明）：ConclusionBar `8d562f4f`、SnapshotSummary `832d20f3`、
> conclusion-bar.mjs `0cb16d1e`、index.astro `63e21654`、base-v2.css `71907fb0`、
> conclusion.json `c0919e99`、conclusion-bar.test.mjs `93e6d710`、testdata 三矢量
> `920e9438/c0919e99/3c29c5a7`——全部与 worktree 实测 md5 一致。

---

## 二、逐场景验收（查询口径 + 结果 + 复现/测试命令）

全部为**独立复验**（非认同上游转述）：自建合成夹具 + 走真实 HTTP / 真实构建 / 真实浏览器。

| # | 场景 | 结果 | 证据与查询口径 |
| --- | --- | --- | --- |
| 1 | 成功抓取 | **PASS** | `test_scenario_successful_scrape`：有效 payload→`status=first_run/ok`，写 `snapshots/latest.json`+`latest.diff.json`+快照文件，diff 必备 9 字段齐全。命令：`python3 -m unittest test_e2e_acceptance.E2EScenarios.test_scenario_successful_scrape -v` |
| 2 | 仅噪音变化 | **PASS** | 同 content_hash + 字段顺序变化→`has_material_change=false`，噪音归 `no_material_change`；结论 `维持基线/暂不切流`。命令：`...test_scenario_noise_only` |
| 3 | 排名跳变 | **PASS** | 排名变化≥3→`rank_jump` 落白名单；结论 `实质跃迁/建议灰度`。命令：`...test_scenario_rank_jump` |
| 4 | 新入榜/掉队 | **PASS** | Top-N 内新增= `new_entrance`、上期在本期不在=`dropout`。命令：`...test_scenario_new_entrance_dropout` |
| 5 | 价格阶跃 | **PASS** | 混合价相对变化≥15%→`price_step`；pct<0→`价格下探/可降级替换`。命令：`...test_scenario_price_step` |
| 6 | 延迟/吞吐显著变化 | **PASS** | ttft+300%→`latency_shift`；speed−50%→`throughput_shift`（均落白名单）。上游合并单测对 latency 用并集断言，本用例补严格单列验证。命令：`...test_scenario_latency_throughput_shift` |
| 7 | 抓取口径异常 | **PASS** | ii_version 5→5.1 + 模型数 191→96 自动升级 `caliber_anomaly`+`anomalies`，结论强制降级 `维持基线/暂不切流`，风险附「未核验」。命令：`...test_scenario_caliber_anomaly` |
| 8 | 首次运行 | **PASS** | 无上一快照→`status=first_run`，`previous_snapshot_path=null`，噪音归 `no_previous_snapshot`。命令：`...test_scenario_first_run` |
| 9 | 解析失败 | **PASS** | 空/坏结构/空模型/重复 id→`status=failed`+`failed_stage/error_code/error_message`，**不写快照**。命令：`...test_scenario_parse_failure` |
| 10 | Bark 去重 | **PASS** | 真 mock Bark server（`http.server.ThreadingHTTPServer` 监听 127.0.0.1 随机端口）；同 content_hash 二次运行→0 新 POST（`dedup_hash`）。命令：`...test_scenario_bark_dedup_and_failure_no_overwrite` |
| 11 | Bark 失败告警 | **PASS** | failed diff→独立 `timeSensitive` 告警（含阶段/错误码/摘要），`error_message` 截 60 字并剔除 device key。 |
| 12 | 失败不覆盖最新快照 | **PASS** | 失败运行前后 `latest.json` **字节一致**、快照目录文件列表不变；失败状态只落 `latest.diff.json`。 |
| 13 | 看板结论条字段完整 | **PASS** | 真实浏览器桌面+移动截图核对：badge= headline_kind 文本、动作/风险 chip、证据列表、哈希/时间 dl、三态色+aria 双通道，字段齐全。 |
| 14 | 响应式与可访问性 | **PASS** | 756px/1440px 桌面 + 390px 移动均无溢出（`bar_overflow=false`）；Tab 可达、focus 可见、badge 色非唯一标识（带文本）；对比度令牌≥AA。 |
| 15 | CSP 与构建产物合规 | **PASS** | `astro build` rc=0（4 页）；`check:dist` 干净（无内联/无外链/JS 无网络/核心 gzip ≤200KB）；CSP 基座 `default/style/script-src 'self'` 未被结论条放宽（warn 色 `#ffd479` 为类作用域 CSS，非 inline）。 |
| 16 | 摘要与 diff 数据一致 | **PASS** | `conclusion.json` 嵌套体==`build_conclusion(price_drop fixture)` 逐字一致；`summary_text==summary_text(conclusion)`；evidence/risks 全部引自 diff、不编造；长度预算内。 |

**命令总结：**
```bash
# Python 后端（worktree t_37c00485/radar-diff）
python3 -m unittest -v test_radar_diff        # 16 项 OK
python3 -m unittest -v test_conclusion        # 18 项 OK
python3 -m unittest -v test_bark_notify       # 25 项 OK（mock Bark server 实测）
python3 -m unittest test_radar_diff test_conclusion test_bark_notify  # 59 项 OK

# QA 独立端到端（本报告自建，scratch/qa-accept/test_e2e_acceptance.py）
python3 -m unittest -v test_e2e_acceptance    # 12 项 OK（含 bark 真 HTTP + 一致性）

# 看板（ct-verify）
cd ~/intranet-nav-ct-verify && npm run build       # rc=0, 4 页
cd ~/intranet-nav-ct-verify && npm run check:dist  # 干净（13 文件/零内联/零外链/零网络）
cd ~/intranet-nav-ct-verify && npm test            # 107/107 OK（含新增结论条 7 项）
node --test scripts/conclusion-bar.test.mjs        # 7/7 OK（三态纯模型）
```

---

## 三、门禁汇总

| 门禁 | 结果 | 证据 |
| --- | --- | --- |
| 雷达引擎单测 | **PASS** | 16/16 OK |
| 结论生成单测 | **PASS** | 18/18 OK |
| Bark 通知单测 | **PASS** | 25/25 OK（真 HTTP mock） |
| 三模块合并无污染 | **PASS** | 59/59 OK |
| QA 独立端到端 | **PASS** | 12/12 OK |
| Astro build | **PASS** | rc=0，4 页 |
| check:dist | **PASS** | 零内联/零外链/零网络/核心 gzip 172.3KB ≤ 200KB |
| 看板单测 | **PASS** | 107/107 OK |
| 结论条三态单测 | **PASS** | 7/7 OK |
| 隐私扫描 | **PASS** | 0 真值（见 §五，双方法复核） |
| CSP 完整性 | **PASS** | `style-src 'self'` 未放宽 |
| 真实数据回放假现 | **PASS** | 独立复现.gz #15→#16 口径异常（见 §六） |

---

## 四、摘要/结论条/生成器 数据一致性（跨模块）

- `conclusion.json`（看板数据源）sha256 = `1b7382e9…`，**与** `radar-diff/summaries/latest.json`（结论生成器产物）sha256 完全一致（`1b7382e9…`）。
- 独立复跑 `build_conclusion(price_drop.diff.json)` 与 `conclusion.json` 嵌套体**逐字相等**（`test_conclusion_json_matches_generator` PASS）。
- `summary_text` 与 `summary_text(conclusion)` 一致；`evidence`/`risks` 全部 `ref` 自 diff 字段，无空值/无编造。
- content_hash `1111…1`（六 连 1）为**合成 fixture 占位**，由 price_drop fixture 原样透传；生产环境由 conclusion.py 依据真实 diff 生成真实 hash。非缺陷。

---

## 五、隐私扫描（显式网段集合，非 `ipaddress.is_private` 单判）

扫描对象：radar-diff 全部交付物 + 看板结论条全部交付物 + 构建产物。

| 类型 | 命中 | 判定 |
| --- | --- | --- |
| 内网 IPv4 | 4 处 | 全为 `127.0.0.1`（mock Bark 本地绑定占位，按口径剔除）→ **0 真值** |
| 内网 IPv6 | 0 | — |
| 密钥标记 | 9 处 | 全为变量名/文档概念（`BARK_DEVICE_KEY`、TTFT「token」、工具名 `password-generator`、合成测试 key）→ **0 真值泄露** |
| 真实姓名 | 16+381 处 | 全部为常见词「任何」（何+CJK）假阳性（换方法：censor 上下文复核）→ **0 真实人名** |

> 换方法复核（§口径语义）：`real_name` 初筛命中经 censored-context 复核，
> 全部落点为「任何」等日常词汇；`secret_marker` 9 处逐行确认为变量名/术语/
> 合成测试 key；`internal_ipv4` 4 处逐行确认为 127.0.0.1 mock 绑定占位。
> 结论与上游一致：**0 真值/0 密钥/0 人名**。state 文件权限 0600、绝不含
> device key（test_23/24 + QA bark e2e 断言失败 body 脱敏）复核通过。

---

## 六、真实数据回放（独立复现 gz #15→#16）

gz 权威 `~/ai-radar` 生产库与快照未在本机保留，按「换方法复核」口径，QA 用与
上游 VERIFICATION 完全一致的 #15（II v5，191 条有 II）→ #16（II v5.1，96 条有 II）
参数独立复现：

```
status=ok  has_material_change=True
material types: {caliber_anomaly, dropout, new_entrance, rank_jump}
anomalies: ['ii_version_changed', 'model_count_shift']
conclusion: headline_kind=维持基线  action=暂不切流
risks: 推理档位差异 II 版本 5→5.1 / 模型数 191→96 / 未核验：口径异常…
```

与上游 t_67d3d1ad VERIFICATION 文档结论**一致**。引擎自动识别跨 II 版本口径异常
并强制降级，不得据此切流。

---

## 七、看板浏览器验收证据

- **桌面：** `data-tone=good`，badge=价格下探，headline/动作 chip/风险 chip/证据列表/页内锚点齐全，`aria-label="30 秒结论：价格下探：Nova-2 Mini 混合价 6→4.2（-30.0%）"`，无溢出、零控制台报错。
- **移动（390px）：** `bar_overflow=false`，字段纵向堆叠无缺行，aria/tone 与桌面一致。
- **三态独立复验：** 换数据重建（价格下探→good；维持基线→flat；字段缺失→flat+未核验字段路径落 `未核验字段` dd，无外部 URL 编造），`check:dist` 全绿。截图存于浏览器 harness workspace。

---

## 八、问题清单（severity）

| 级别 | 编号 | 问题 | 复现/查询口径 | 建议修复 | 处置 |
| --- | --- | --- | --- | --- | --- |
| 非阻塞 | N1 | t_f0acdb48 交付元数据声明「gz_source_sync 10/10 md5 与 gz 一致」，但 `~/intranet-nav-sandbox-repo`（旧本地镜像）不含任何结论条 5 文件；gz 该目录为过时镜像。 | `ls ~/intranet-nav-sandbox-repo/src/components` 无 ConclusionBar/SnapshotSummary；`md5sum` gz base-v2.css=`64d7a9d4` ≠ worktree `71907fb0`。 | 确认「gz 当前线上文件」权威源为 worktree（已核 md5 一致），部署时 ops 以 worktree 为准同步至真实 gz 在线仓，勿以旧镜像为基线。 | 交接提醒，不阻塞 |
| 非阻塞 | N2 | 合并单测对 latency_shift 用并集断言（`types | {"throughput_shift"}`），严格单列用例缺失。 | 上游 `test_radar_diff.py` 合并场景断言。 | QA 已补独立严格用例 `test_scenario_latency_throughput_shift`（ttft+300%→latency_shift 单列 PASS）；建议上游合并入回归集。 | 已由 QA 覆盖，提示上游并入 |
| 非阻塞 | N3 | 看板 `conclusion.json` content_hash 为合成占位 `1111…1`（fixture 透传）。 | `sha256sum conclusion.json` == fixture hash。 | 生产部署后由 conclusion.py 依据真实 diff 重新生成真实 conclusion.json 覆盖。 | 设计内，提示 ops |
| 文档 | N4 | INTEGRATION.md 验收命令行数写「15 项」，实测 16 项。 | `python3 -m unittest test_radar_diff` → 16。 | 文档行数更正为 16（或随模块版本号同步）。 | 文档小修 |

**阻塞级缺陷：0。**

---

## 九、验收结论

| 维度 | 结论 |
| --- | --- |
| 页面可达性 | 看板 4 页 build rc=0；预览 `http://127.0.0.1:4321/` 200；结论条渲染正常 |
| 链接正确 | 六href 与 software-tracker 范围符合 README；页内锚点 #snapshot-summary/#conclusion-bar 双向可达 |
| 响应式 | 桌面 756/1440 + 移动 390 均无溢出 |
| 可访问性 | aria-label + badge 文本 + tabbable + focus 可见 + 对比度令牌 ≥AA |
| CSP/构建 | check:dist 干净；CSP 基座 `'self'` 未被结论条放宽 |
| 隐私 | 显式网段集合扫描 0 真值（双方法复核） |
| 数据一致 | conclusion.json == summaries/latest.json == build_conclusion(fixture) |
| 端到端 | 全 16 场景 PASS；bark 真 HTTP 去重/失败告警/脱敏/失败不覆盖均验证 |

**结论：DONE（放行）。** 雷达 diff 引擎 + 结论生成器 + Bark 通知 + 看板结论条四
模块均通过独立端到端复验，构建门禁/隐私/CSP/数据一致性全绿，0 阻塞缺陷。
按职责边界，站点侧验收已通过；GH 仓库侧隐私扫描与发布审核统一归 `github` BOT，
本报告交 ops卡 t_25122ea5 部署执行（部署/切仓非 QA 权限）。未改 gz 权威 `radar.py`、
未注入真实 env、未部署——均按分解归 ops 链。

---

## 附录 A — 夹具/摘要指纹
见 §一表格（worktree `t_37c00485`/`t_f0acdb48` + ct-verify 全量 sha256）。

## 附录 B — QA 复验脚本
- 端到端场景 + 一致性：`scratch/qa-accept/test_e2e_acceptance.py`（12 项）
- 隐私扫描器：`scratch/qa-accept/privacy_scan.py`（显式网段集合）
