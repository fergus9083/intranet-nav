# 总时间线 D1–D7 修复后 QA 复测报告（t_81657b18）

**结论：DONE（放行）。** 9 组复测项全部 PASS，未完成项：无。

**被验对象（独立实算 md5，全部与 t_ee077463 交付回报一致）**
| 文件（绝对路径） | md5 | size |
|---|---|---|
| /Users/fergus/.hermes/kanban/boards/nav-redesign/workspaces/t_ee077463/src/scripts/concert-tracker/lanes.mjs | e65f46d5eaa433fa68363c8c192157cd | 20710 |
| …/src/styles/concert-tracker/all-artists.css | 316319a9a75328a025748a4d8cc226b8 | 17137 |
| …/src/pages/all-artists.astro | cd000b0595a99738bb7b7ca66c576143 | 6250 |
| …/scripts/concert-tracker-lanes.test.mjs | 69bcca5f3bdb969661ee64c5a945d230 | 9045 |
| …/dist/all-artists/index.html | 091ed5a92ffc70147d5996ffa187f3eb | 49387 |

- 权威基线：gz HEAD `8cb780eab9f1932a6424d27e9f511d0ea3baf770`（worktree `git rev-parse HEAD` 实核一致）。
- 权威实现 `/all-artists/`：`src/pages` 仅 all-artists / concert-tracker / index / password-generator，**无 concert-timeline.astro**，未引入 t_3b05dcd7 的 `/concert-timeline/`；同仓构建无 MISSING_EXPORT。
- 方法：从该 worktree 独立复制到本卡工作区（node_modules 仅软链），删除 dist/.astro 后**自行重建**，重建产物 md5 与交付值逐字一致（091ed5a9…），全部数值由本卡自写 CDP 探针实测，不转述 frontend 自报。

## 逐项复测（before = 首轮 t_257f6226 不放行值；after = 本轮实测）

1. **节点无重叠（PASS）**：8 档视口同泳道两两 rect 相交对数 0（before 2）、完全同 rect 对数 0（before 1）。同日 twin a04 2027-05-08（ev:a04:2027-05-08:01/02）：12×12，右界→左界间隙 **3px**（左缘差 15px = 12 + 3），两者 `elementFromPoint(中心)` 均命中自身；真实鼠标 hover → `.aa-tip` 4 字段；真实点击 → `#ev:a04:2027-05-08:02` 且对应日程行 `aa-row--locate`；键盘两个节点均可聚焦，ArrowRight 01→02。before sameDayPairs 1（dx=0）。
2. **相邻日不相交（PASS）**：a01 2027-02-13 与 2027-02-15 相交对数 **0**（8 档视口一致；before 1）。
3. **四档断点（PASS）**：1920→3.2/200/48；1600→3.2/200/48；1440→2.6/176/44；1024→2.6/176/44；640→2.0/144/40；390/375/320→1.4/96/36（ppd/左列宽/标尺高）。before 全部 2.0/144/40。
4. **今日竖线 + 橙环（PASS）**：1440 下 `.aa-ruler-today` 1×43（标尺高 44，>0）；`.aa-today-line` 1×528 = 泳道体高 = 11×48，贯穿全部 11 泳道；`.aa-node--today` 1 个（ev:a01:2026-12-20:01），其中心 x=400.5 与今日线 x=400.5 完全对齐。before 今日线 0×0、今日节点 0。
5. **focus tooltip（PASS）**：真实 focus（FocusEvent）后 `.aa-tip` 出现，文本按 ` | ` 分 4 字段；Esc 后 tip 消失且焦点仍停在原节点（不回退）。before tipCount 0。
6. **标尺标签不重叠（PASS）**：1920/1600/1440/1024/640/390/375/320 八档 `.aa-ruler-month` 两两相交对数均 **0**（6 个月标签）。before ppd=2.0 时 1 对。
7. **skip link 焦点（PASS）**：`#aa-skip` 聚焦后可见（91×37.5），回车后 `document.activeElement` = **`#aa-stream`**，hash 同步 `#aa-stream`。before activeElement=BODY。
8. **图例双向筛选 + 回归（PASS）**：
   - 默认「已结束」关闭：10 个节点 `.aa-node--off` + 10 行 `aa-row--folded`，一一对应；关闭「已开售」→ 49 节点弱化 / 49 行折叠（39+10），再开 → 10/10。泳道与日程流同一份 store，双向恢复。before 无此联动。
   - 84 节点 / 11 泳道 / 84 行；行序按 `data-event-id` 的 ISO 日期严格升序（2026-12-20 → 2027-05-15，逆序对 0）。
   - 月份吸顶 `.aa-month-head` position sticky / top 44px，滚动后实测头部 top=44.0；表头 sticky top 0；左列 sticky 在 375 下滚动 23px 后左缘偏移 **0px**。
   - 标注：撞期 mark 10、连场 mark 67（与卡片口径 10/67 一致）。
   - hash 深链 `#ev:a06:2027-04-30:01` → 对应行 `aa-row--locate` 且节点获得焦点。
9. **产物门禁（PASS）**：`npm run build` rc=0（4 页）；`npm run check:dist` rc=0（13 文件：4 HTML/4 CSS/5 JS，零内联、零外链、JS 无网络，核心 gzip 172.9KB ≤ 200KB）；`node --test` 122/122 全绿；隐私扫描 **0 命中**（范围 src/dist/scripts/public，显式网段集合 10/8、172.16/12、192.168/16、100.64/10、169.254/16 + 密钥/JWT/私钥/邮箱/手机号模式，先剔除占位符；扫描器对合成样本自检可命中 4 类私有 IPv4 与 5 类密钥模式，真值不打印）；旧工具 `/`、`/concert-tracker/`、`/password-generator/` 及 `/all-artists/` 均 HTTP 200。

## 未验证项（不构成放行阻塞）
- 真机触控（coarse pointer 的 44px 最近邻委托为代码路径审查，未在真实触屏设备实测）；
- 平滑滚动动画观感、真实屏幕阅读器播报效果；
- 生产环境 CSP 响应头（本轮为静态产物审计，非线上头）。

## 关键动线截图（durable 路径）
- /Users/fergus/workspace/concert-tracker/qa-retest-t_81657b18/overview_1440.png（1440 全览）
- /Users/fergus/workspace/concert-tracker/qa-retest-t_81657b18/twin_area_1440.png（同日 twin 重叠区）
- /Users/fergus/workspace/concert-tracker/qa-retest-t_81657b18/today_line_1440.png（今日竖线）
- /Users/fergus/workspace/concert-tracker/qa-retest-t_81657b18/stream_390.png（390 日程流）

## 纪律声明
qa 零代码改动：仅复制/构建/探测，未修改被验仓库或产物；未操作 GitHub。隐私扫描只输出类型与计数，不输出真值。
