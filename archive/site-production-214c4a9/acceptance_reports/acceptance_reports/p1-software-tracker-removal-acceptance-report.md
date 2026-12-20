# 软件追踪入口摘除 · 验收报告（qa 独立验收）

- 三态：**DONE（放行建议）**
- 锚定权威源：gz `~/intranet-nav-sandbox-repo`（已先核 md5）；构建在本地 `~/intranet-nav-ct-verify`，源码同步自 gz 权威值后构建。
- 验收方式：独立核验（不采信 designer/frontend 自报）+ 权威构建产物检索 + 隐私扫描 + 逐工具字节级 diff。

## 一、被验文件 md5（验收锚点）

| 文件 | md5（gz 权威源 == 本地构建源） | 备注 |
|---|---|---|
| src/data/tools.ts | `2997b7f9e13d956ac2287276bd81bf55` | 本次改动（删 software-tracker） |
| src/pages/index.astro | `8bda2ee2ada78669886259c53a7e0891` | 本次改动（6→5 三处） |
| src/pages/concert-tracker.astro | `59f82879f2384927f05be8fcfd48e8e1` | 未动（非本次） |
| src/scripts/concert-tracker/main.mjs | `8027f816152aefd8ff93d3fe1a5ea15a` | 未动（非本次） |
| src/scripts/concert-tracker/model.mjs | `4842e04491f4e3576d3d59429591c830` | 未动（非本次） |
| src/styles/concert-tracker/concert-tracker.css | `6e5e9a3dcafefbd7654ad48b0e95ad63` | 未动（非本次，P1 已修复） |

## 二、逐项验收（数字附查询口径）

### ① dist/index.html 入口摘除命中口径（构建产物 = gz 权威源构建）
- 软件追踪软件 `software-tracker` 命中：**0**。口径：`grep -o software-tracker | wc -l` 全文检索 → 0。
- `tool-list-item` 命中：**5**。口径：`/tool-list-item/g` → 5。
- `hero-count-num` 取值：**`["05"]`**。口径：`/hero-count-num[^>]*>(\d+)</g` → 单元素，值为 `05`。
- `sr-only` 含「共 5 个工具」：**含**。口径：`sr-only` 元素文本 `共 # 个工具，仅内网可访问。`（`#`=5，数字掩码），`/共\s*5\s*个工具/` → 1。
- `description` 含「五个工具入口」：**含**。口径：meta `description="内网自用的五个工具入口，排版…"`。
- 结论：**PASS**。

### ② check:dist rc=0 + 零内联零外链
- 本地对权威构建 dist 复跑 `node scripts/check-dist.mjs dist`：**rc=0**，`干净（6 个文件，3 HTML + 2 CSS；无内联、无外链）`。
- 口径：check-dist.mjs 门禁正则（内联 style/无 src script、on* 事件、style=、外链协议）。
- 结论：**PASS**。

### ③ tools.ts 仅删一个对象、其余 5 工具原样
- gz 权威 tools.ts 入口 id：`password-generator / birthday / concert-tracker / go-quota / ai-radar`（=5），software-tracker 不在列。
- 与改动前基线（6 工具原版）逐工具**字节级 diff**：5 个公共工具 `identical_to_stale=True ×5`；`removed=['software-tracker']`、`added=[]`。
- 结论：**PASS**（仅删一个对象，其余 5 工具字节级原样）。

### ④ 隐私扫描无真值/数据入产物
- gz 权威源 84 文件：正则（手机号/公网 IP/邮箱/私钥/GitHub/AWS/Bearer/Tailscale/OpenAI/Slack/Google/npm 等）——**0 命中**。
- dist 构建产物：**0 命中**。
- 结论：**PASS**（数据不入产物、无真值入产物）。

### ⑤ 旧侧实体页与 nginx alias 未动
- 旧侧软件追踪实体页（`software-tracker/index.html`、`software-tracker/app.js`）在 gz **仍在**，未被删除。
- nginx `deploy/nginx/gz-intranet.conf`：`/software-tracker/data/` alias（88–89 行，alias /home/ubuntu/software-tracker/）保留；`/ai-radar/data/` alias（111–113 行）保留；批注「/ai-radar/、/software-tracker/：不设例外，走 default 严格策略」——四个 data alias 全部保留原行为。
- 线上 live 尚未部署（live index software-tracker 命中=1，属预期），本验收以 gz 权威源+本地构建产物为准。
- 结论：**PASS**。

## 三、concert-tracker 四文件 md5 一致性（本次未动，不得算作本次改动）
- astro `59f82879…` / main `8027f816…` / model `4842e044…` / css `6e5e9a3d…` 与 P1 验收基线逐一相同 → 与本次摘除无关，非本次改动。

## 四、隐私/门禁
- qa 放行 = ops 部署硬门禁：本报告出具「放行建议」。
- 隐私项仅记录文件名/类型/次数/行号，无真值/数据入日志/聊天。

## 五、结论
①–⑤ 全部 **PASS**；concert 四文件未动、隐私 0 命中、check:dist 干净。**验收通过，建议 ops 部署。**

基线 md5（修复前，未动四文件）：
- src/pages/concert-tracker.astro = 59f82879f2384927f05be8fcfd48e8e1
- src/scripts/concert-tracker/main.mjs = 8027f816152aefd8ff93d3fe1a5ea15a
- src/scripts/concert-tracker/model.mjs = 4842e04491f4e3576d3d59429591c830
- src/styles/concert-tracker/concert-tracker.css = 0219189147d861022f253d73f1249881（P1 后权威值 6e5e9a3dcafefbd7654ad48b0e95ad63，本次未再变）
