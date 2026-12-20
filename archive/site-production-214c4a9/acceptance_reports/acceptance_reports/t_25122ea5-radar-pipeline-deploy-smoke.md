# 雷达流水线发布与冒烟记录（t_25122ea5）

- 时间：2026-12-20 00:37:23–00:51:55 CST（预检开始至最终核验）
- 执行人：ops（自动化发布工位）
- 目标：gz（广州内网站点，新侧 /var/www/base），旧侧 /var/www/html 未触碰
- 版本/来源：
  - 前端构建源：/Users/fergus/intranet-nav-ct-verify（Astro build 本地重建，dist 2026-12-20 00:38 CST）
  - 前端权威源码指纹（与 QA 放行一致）：ConclusionBar.astro 7843a472… / SnapshotSummary.astro 4f482ae5… / conclusion.json 1b7382e9… / conclusion-bar.mjs 71425b23… / index.astro 186d8325…
  - 后端模块源：/Users/fergus/Documents/opencode/广州服务器内网化改造/.worktrees/t_37c00485/radar-diff（QA 放行，59 tests OK）
  - radar_diff.py db02229a6d336c51… / conclusion.py 1339afb7e7e10229… / bark_notify.py bda5c2cfedb7ac0b…

## 发布前检查（PASS）
- 磁盘/索引节点：/ 49G 已用 20%；inode 8%（充足）
- nginx：`nginx -t` syntax ok / test successful（发布前后均通过）
- uv/python：uv 0.13.15；Python 3.14.8；`uv run python -m py_compile radar.py radar_diff.py conclusion.py bark_notify.py` → OK
- Bark 凭据：/home/ubuntu/bark-notify/token 存在、0600、属主 ubuntu、可读（仅校验形态/权限，未输出值）
- ai-radar 目录：/home/ubuntu/ai-radar/{data,export} 存在；snapshots/diff/summaries 发布前缺失（已按规范创建 755）
- 现网基线（回滚点）备份目录：/home/ubuntu/radar-pipeline-rollback-20261220-003844（sha256 已核对）
  - index.html.bak 6966568b35a3ec60b87bc38e2572baa158e3504609c030fb98f1380bf0ec3cb0
  - BaseLayout.Bm5zv59q.css.bak c51e640f4095f583865cb9705d2aaab0d56e054c58aeb2067ab16de70c3d10e5
  - radar.py.bak fe8b7f223b52c7f30c50006ae5fae372be8fe2a457a7a00e435702b67753016d
  - sync.sh.bak a0102150d6cd7b05c6054837da4d27dd89a0b7267c1a801013000513caba1f39
  - backup.sh.bak c38106416355e04d2990b3773c89da10c3256c2dbe3c022e967d8f1e1f4356ad

## 变更动作（新侧/受控范围）
1. 创建目录（非 web 暴露）：`/home/ubuntu/ai-radar/data/{snapshots,diff,summaries}` 755。
2. 部署后端模块（新增文件，未改 DB/未改 export 结构）：radar_diff.py / conclusion.py / bark_notify.py → /home/ubuntu/ai-radar/（644 ubuntu:ubuntu，sha256 与权威源一致）。
3. 最小侵入补丁 radar.py（cmd_sync 在 db.commit() 成功后）：调用 radar_diff.run 写快照+diff；调用 conclusion.write_summary 写摘要；调用 bark_notify plan/deliver（缺配置/异常不阻断同步；发送失败不回滚快照）；diff status=failed 时非零退出以保留 sync.sh 现有失败告警链。`uv run python -m py_compile` 通过。
4. 补丁 sync.sh：从本地 0600 token 文件注入 BARK_SERVER_URL（默认 https://api.day.app）/BARK_DEVICE_KEY/BARK_GROUP 默认值；不落日志/不进仓库。`bash -n` 通过。
5. 部署前端（新侧）：dist/index.html + dist/_astro/BaseLayout.CHsdyc4D.css → /var/www/base/（root:root 644，sha256 与本地 dist 一致）。未触碰 /var/www/html 旧侧、未动其他工具目录、未改 nginx。

## 部署后产物指纹（gz 实机）
- /var/www/base/index.html 36447e474806ec43aeae53e9731804f40451654b7034dcf026c8658629f8262c
- /var/www/base/_astro/BaseLayout.CHsdyc4D.css b710f462cdad54d80d5661d80595bdf7b592f2ea2e4b74b50207c410707ce68c
- /home/ubuntu/ai-radar/radar_diff.py db02229a6d336c51fd3622528f679df4b65ab6162105450463f3ee61522ff3d8
- /home/ubuntu/ai-radar/conclusion.py 1339afb7e7e1022934f0716f6470d9d8aaa6d9148c6509f8481b975a404e90de
- /home/ubuntu/ai-radar/bark_notify.py bda5c2cfedb7ac0be1151c79d8a882c146ef92f7da6a2e3e5135ed90bef3ddad
- radar.py 已含集成块（grep 命中）；sync.sh 已含 BARK env 注入（grep 命中）

## 冒烟结果
### A. 前端线上冒烟（真实 HTTPS，请求实际监听 8443 + Host/SNI；未暴露内网地址）
- GET / ：HTTP 200，Content-Type text/html
- Content-Security-Policy: default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; base-uri 'self'; frame-ancestors 'none'; object-src 'none'
- body size 5266B；页面含“30 秒结论”/“价格下探”/“conclusion-bar”标记（结论条展示正常）
- 引用 CSS /_astro/BaseLayout.CHsdyc4D.css：HTTP 200，10611B，sha256 匹配
- 结论：看板结论条展示 PASS；CSP 未放宽 PASS；产物一致 PASS

### B. 后端受控回放冒烟（gz 实机、已安装模块、临时隔离目录；无外网抓取、无真实 Bark 推送、未写生产快照）
- S1 首次运行：status=first_run，material=False，快照写入=True，结论=维持基线/暂不切流，摘要写入=True，Bark plan=silent(first_run_silent)
- S2 同数据重复：status=ok，material=False，noise=[no_material_change]，Bark plan=silent(no_material_change)
- S3 实质变化（价格下探）：status=ok，material=True，types=[price_step]，结论=价格下探/可降级替换，Bark plan=push/material_change/level=active
- S4 失败输入（空模型）：status=failed stage=validate code=E_VALIDATE_EMPTY，结论=维持基线/暂不切流，Bark plan=push/fetch_failed/level=timeSensitive；latest 快照未覆盖（snapshot_id 仍为 102）
- 结论：快照写入 PASS；diff 生成 PASS；去重/静默 PASS；变化推送决策 PASS；失败不覆盖 latest PASS；失败告警决策 PASS

### C. 配置/安全检查
- BARK_DEVICE_KEY 缺失时 load_config 按预期抛 ConfigError；sync.sh 已在运行时从 0600 token 文件注入（不打印/不落日志）
- BARK_DASHBOARD_URL 未设置（可选）：契约允许降级为无 url 字段仍可推送（非阻塞）
- diff/summary 写入 data/ 下非 web 暴露目录；未写入 export/
- 未触碰 /var/www/html、未改 nginx、未改密钥真值

## 异常与处理
- 无阻塞异常。
- 非阻塞：BARK_DASHBOARD_URL 未配置（可后续按运维口径补 env）；本次未执行真实 AA 网络抓取/真实 Bark 发送（用受控回放验证链路逻辑，避免误推与外部副作用）。首次真实 cron（08:30 CST）将按新链路产出生产快照/diff/摘要并按策略决策 Bark。

## 回滚步骤（已验证备份存在，可直接粘贴）
```bash
# 前端回滚（新侧）
sudo cp /home/ubuntu/radar-pipeline-rollback-20261220-003844/index.html.bak /var/www/base/index.html
sudo cp /home/ubuntu/radar-pipeline-rollback-20261220-003844/BaseLayout.Bm5zv59q.css.bak /var/www/base/_astro/BaseLayout.Bm5zv59q.css
sudo chown root:root /var/www/base/index.html /var/www/base/_astro/BaseLayout.Bm5zv59q.css
sudo chmod 644 /var/www/base/index.html /var/www/base/_astro/BaseLayout.Bm5zv59q.css

# 后端回滚
sudo cp /home/ubuntu/radar-pipeline-rollback-20261220-003844/radar.py.bak /home/ubuntu/ai-radar/radar.py
sudo cp /home/ubuntu/radar-pipeline-rollback-20261220-003844/sync.sh.bak /home/ubuntu/ai-radar/sync.sh
sudo rm -f /home/ubuntu/ai-radar/radar_diff.py /home/ubuntu/ai-radar/conclusion.py /home/ubuntu/ai-radar/bark_notify.py
# 可选：保留 /home/ubuntu/ai-radar/data/{snapshots,diff,summaries}（不影响旧链路）

# 验证
sudo nginx -t
curl -sk -o /dev/null -w "%{http_code}" -H "Host: gz-server.<INTERNAL_HOST>" https://<nginx-8443-listen>/
cd /home/ubuntu/ai-radar && uv run python -m py_compile radar.py && bash -n sync.sh
```

## 结论
DONE：新侧前端已发布并冒烟通过；后端 diff/结论/Bark 链路已安装+补丁+受控回放验证通过；回滚点与回滚命令已就绪。未发现阻塞缺陷。
