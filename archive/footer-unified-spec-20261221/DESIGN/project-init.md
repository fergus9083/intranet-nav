# 技术立项 / PRD — 全站子页统一页脚与 Hermes 回写链

任务：t_671c12d9（设计+立项）｜ 下游：t_41846515（frontend 实现）→ t_cefca072（qa）→ t_6a406bf7（ops 部署）→ t_b67e8e54（github）→ t_0a32fac1（reviewer）
依据：`footer-spec.md`（视觉唯一依据）、`reports/six-steps.md`、`reports/vision-report.md`、`write-set-conflict-check.md`。

## 1. 目标与范围

把每个子页最底部的「最后更新 / 下次预计更新 / 负责人」统一为同一数据源、同一文案顺序、同一时区；失败态可见且不回写成功时间；每个子页对应唯一 Hermes 例行任务。不改页面其它视觉与功能；不新增外部依赖。

## 2. 子页清单（逐一盘点，路由 + 绝对路径 + 现状）

权威来源：<HOST> `<DEPLOY_HOME>`；部署产物 `<DEPLOY_ROOT>`；线上探测 `http://<IP>`。

| # | 路由 | 页面 | 源码/产物绝对路径 | 页脚现状（实测） |
|---|---|---|---|---|
| 1 | `/` | 导航入口 | `…/src/pages/index.astro` → `<DEPLOY_ROOT>` | `内网自用 · 无外部资源 · 静态直出`；无三项字段 |
| 2 | `/password-generator/` | 密码生成器 | <HOST> `<DEPLOY_HOME>` → `<DEPLOY_ROOT>` | `静态直出`；无三项 |
| 3 | `/birthday/` | 生日提醒 | <HOST> `<DEPLOY_HOME>`（旧版目录） | `birthday-v3 · 0 条记录 · 今日判定 Asia/Shanghai …` |
| 4 | `/concert-tracker/` | 演唱会行程 | `…/src/pages/concert-tracker.astro`（BaseLayout→SiteFooter） | `静态直出`；正文另有 `最后更新`/`#ct-last-update`（初值「尚未加载」） |
| 5 | `/go-quota/` | Go 额度 | <HOST> `<DEPLOY_HOME>` | **无 `<footer>`**；页头 `数据截至 —`（空值） |
| 6 | `/ai-radar/` | AI 雷达 | <HOST> `<DEPLOY_HOME>` + `…/src/ai-radar/` | `静态直出`；正文 `数据截至 12-20 12:00 · v5.1` |
| 7 | `/bot-context/` | BOT 上下文总览 | `<DEPLOY_ROOT>` | `静态直出`；无三项 |
| 7b | `/bot-context/<profile>/` | BOT 上下文分身（11 个：designer/frontend/github/hrbp/ops/product-architect/qa/reviewer/shengwen/u7f51…/u90ae…） | `<DEPLOY_ROOT>` | 共用同一 SiteFooter，一并覆盖 |
| 8 | `/all-artists/` | 全部艺人总时间线 | `<DEPLOY_ROOT>` | `静态直出` |
| 9 | `/ai-insights/` | AI 洞察 | `<DEPLOY_ROOT>` | `静态直出` |
| 10 | `/ai-insights/report/` | AI 洞察报告 | `<DEPLOY_ROOT>` | `静态直出` |

**不在范围**：`/software-tracker/`（404，已下线）、`/tool-skeleton/`（线上 404）、`/vendor/bot-context/`（403）。

**漂移警告（必须处理）**：线上首页与 `<DEPLOY_ROOT>` 均含 **6** 个 href（含 `/bot-context/`），但权威源 `…/tools.ts` 与 `…/src/data/tools.ts` 只有 **5** 个，`scripts/check-dist.mjs` 也硬编码 5 个（`EXPECTED_TOOLS`）。若 frontend 从 <HOST> 源重建首页，会再次删掉 BOT 上下文入口（t_24e014ff 已修过一次）。**立项判定：`tools.ts` / `check-dist.mjs` 列为只读，变更需总协调裁决。**

## 3. 写集声明（绝对路径清单）

**主写集（拟由 frontend 在 worktree 内改）**
- `<DEPLOY_HOME>` — 统一页脚组件（主入口）
- `<DEPLOY_HOME>` — **建议新建** scoped 样式，避免触碰 base-v2.css 降低碰撞面
- `<DEPLOY_HOME>` — **建议新建** 统一配置单一数据源

**条件写入（仅确需时，且需总协调确认）**
- `<DEPLOY_HOME>` — 仅在需要向页脚传配置时
- `<DEPLOY_HOME>` — 仅在必须复用既有令牌时

**只读（禁止本链修改）**
- `<DEPLOY_HOME>`、`<DEPLOY_HOME>`
- `<DEPLOY_HOME>`
- 旧侧 `<DEPLOY_ROOT>`（红线）

**待定位（旧栈子页，frontend 开工前先定位精确模板路径）**
- `<DEPLOY_HOME>`、`<DEPLOY_HOME>`、`<DEPLOY_HOME>`、`<DEPLOY_HOME>` 下的页头/页脚模板 —— 本单未改，路径需在基线快照卡 t_fdbf8a47 中落盘。

**本地构建镜像**：`<HOME>`（非 git，含 node_modules；build / check:dist 在此跑）。

**部署产物**：合并 main 后的唯一 `<DEPLOY_ROOT>`；禁止各 worktree 产物各自上线。

## 4. N4 门禁与写集冲突结论

- t_d6702890（部署总卡）有 11 个父卡，当前 **10 个 todo / 1 个 running**，无一 done → **N4 门禁未通过**。
- 另发现写集冲突与重复卡（详见 `write-set-conflict-check.md`）。
- **结论：本单不进入实现；frontend 实现卡 t_41846515 在总协调裁决唯一写主、且其它任务全部 done 部署前，必须保持不开工。** 已按红线在任务卡留言报告总协调。

## 5. 统一配置 schema（`src/data/footer-config.json`）

```jsonc
{
  "schema_version": "1.0",
  "timezone": "Asia/Shanghai",
  "pages": {
    "/<route>/": {
      "owner": "<非空、非未知、非 TBD>",
      "last_success_at": "2026-12-20T12:13:00+08:00",
      "next_expected_at": "2026-12-21T09:00:00+08:00",
      "status": "success | failure",
      "reason": "",
      "source_task_id": "cron-footer-<page-id>"
    }
  }
}
```

字段契约：
- `owner`：必填；禁止 `""`、`未知`、`unknown`、`TBD`、`-`；改人只改此处一处。
- `last_success_at`：**仅成功更新流程的回调写入**；手动改页面/刷新打开一律不写；失败保持旧值不动（保留最近一次成功时间）。
- `next_expected_at`：`Asia/Shanghai` 带 `+08:00` 的 ISO 时间，或字面量 `未排期`；由 Hermes 任务下次运行时间自动对齐，不手填。
- `status` / `reason`：`success` 时 `reason` 为空；`failure` 时 `reason` 必填并可见。
- `source_task_id`：每页唯一，1:1 映射到一条 Hermes 例行任务。

## 6. 每子页唯一 Hermes 例行任务映射（字段定义）

每张表项必须可见六字段：**任务名 / 负责页面 / 负责人 / 调度周期 / 上次结果 / 下次运行时间**。

| 任务名（命名规范，待 ops 注册） | 负责页面 | 负责人 | 调度周期 | 上次结果 | 下次运行时间 |
|---|---|---|---|---|---|
| `cron-footer-index` | `/` | `<注册时填，非空非未知>` | 由 ops 定 | 由回调写 | 自动对齐 `next_expected_at` |
| `cron-footer-password-generator` | `/password-generator/` | 同上 | 同上 | 同上 | 同上 |
| `cron-footer-birthday` | `/birthday/` | 同上 | 同上 | 同上 | 同上 |
| `cron-footer-concert-tracker` | `/concert-tracker/` | 同上 | 同上 | 同上 | 同上 |
| `cron-footer-go-quota` | `/go-quota/` | 同上 | 同上 | 同上 | 同上 |
| `cron-footer-ai-radar` | `/ai-radar/` | 同上 | 同上 | 同上 | 同上 |
| `cron-footer-bot-context` | `/bot-context/` + 11 分身 | 同上 | 同上 | 同上 | 同上 |
| `cron-footer-all-artists` | `/all-artists/` | 同上 | 同上 | 同上 | 同上 |
| `cron-footer-ai-insights` | `/ai-insights/` | 同上 | 同上 | 同上 | 同上 |
| `cron-footer-ai-insights-report` | `/ai-insights/report/` | 同上 | 同上 | 同上 | 同上 |

约束：一页恰好一条任务、一任务恰好对应一页（bot-context 分身共用主任务，算同一页）；`负责人` 必须与页脚显示值完全一致；`下次运行时间` 与页脚「下次预计更新」自动对齐；成功才回写「最后更新」，失败不回写并告警。真实 owner / cron id 属运行配置，由 ops 注册时填，本单不填、不猜。

## 7. 回写 / 告警接口与 proof string

```
writeFooterSuccess({ page_id, at, source_task_id })   // 成功：写 last_success_at、status=success、reason=""
reportFooterFailure({ page_id, reason, source_task_id }) // 失败：写 status=failure、reason；绝不写 last_success_at；触发告警
```
- 两个接口只接受上述字段；**不接收/不记录任何密钥、真值、商业授权信息**；日志只输出 page_id、HTTP 码、计数。
- `proof string`（页面渲染后必须命中，供 qa/ops 线上 curl 校验）：
  - 每页正文含 `最后更新：` **恰好 1 次**、`下次预计更新：` 1 次、`负责人：` 1 次；
  - 时间匹配 `\d{4}-\d{2}-\d{2} \d{2}:\d{2}（上海）`；
  - 失败态额外含 `更新失败：` 1 次，且 `最后更新` 值仍为最近成功时间；
  - 无旧字段：`静态直出`、`birthday-v3`、`数据截至` 在页脚/页头元数据中为 0 次。

## 8. 开发与部署流程（红线）

1. 在 worktree 开发 → 合并 main → **从合并后唯一产物部署**（<HOST> 权威源为 source-only 非 git，源码回写用 `ssh <HOST> "cat > <path>" < <file>`，以 md5 比对确认一致）。
2. 本地构建镜像跑 `npm run build` / `npm run check:dist`，rc 必须为 0、零内联零外链。
3. 禁止 `rsync --delete` 整包覆盖；禁止改旧侧 `<DEPLOY_ROOT>`；部署只写新侧 `<DEPLOY_ROOT>`；每次部署可回滚。
4. 遇密钥 / 真值 / 商业授权 / 本机安全 / 发布批准事项：**立即直接发用户**，不进聊天日志之外的载体、不挂起等问。

## 9. 验收清单（逐页过一遍）

- [ ] 10 个路由 + 11 个 bot-context 分身页脚三项字段齐全、顺序叫法与 `footer-spec.md` 逐字一致
- [ ] 时间均上海时区带「（上海）」；「最后更新」只反映成功更新；失败态红字 + 原因 + 保留最近成功时间
- [ ] 负责人非空非未知，且与唯一 Hermes 任务负责人完全一致；下次预计更新与任务下次运行一致
- [ ] 旧字段（静态直出/birthday-v3/数据截至/正文第二时间口径）在元数据中清零
- [ ] 首页 href 仍为 6 项（含 bot-context），tools.ts 5→6 的漂移由总协调裁决，前端未擅自改
- [ ] 1440/375 无溢出、检测清零、CSP 零内联零外链、check:dist rc=0
- [ ] N4 门禁通过、写集冲突裁决完成、合并 main 记录可追溯
