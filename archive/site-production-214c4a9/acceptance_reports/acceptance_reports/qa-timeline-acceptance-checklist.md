# QA 验收清单 · 总时间线视图（t_257f6226）

> 验证对象：gz 当前线上文件 = 父任务 t_a9174699 交付的 `/all-artists/` 完整页（t_3b05dcd7 的 /concert-timeline/ 纯上半页已被其取代，不进入构建）。
> 锚定：gz HEAD(8cb780e) 基线 md5 == t_a9174699/t_3b05dcd7 共享文件 md5；新增文件先核 md5 再构建。

## 一、产物合规（P 闸）
- [ ] P1: npm run build rc=0，dist/all-artists/index.html 生成
- [ ] P2: npm run check:dist rc=0（11 文件，gzip ≤200KB，零内联零外链 JS 无网络）
- [ ] P3: dist/_astro/*.css md5 与父任务一致（all-artists.css 10ead82d，theme.css dfefdd9b）
- [ ] P4: CSP header 严格策略（style-src 'self' 未放宽）
- [ ] P5: 节点 <button> 无 on*/style=/javascript: 内联

## 二、功能验收（A 组）
- [ ] A1: /all-artists/ 200 text/html；标题含「全部艺人」
- [ ] A2: 泳道数 = 11（.at-lanes-row），左列行数 = 11
- [ ] A3: 节点数 = 84（.at-node），sample-events 场数一致
- [ ] A4: 节点几何无重叠（nodes.mjs 纯函数断言不超界 + 视觉截图）
- [ ] A5: 左列 position=sticky left:0，横向滚动后 left 恒 0
- [ ] A6: 跨年标尺 2026.12 → 2027.05 连续刻度（6 个月标签 + 周/日线）
- [ ] A7: 今日虚线渲染（今日线 + 芯片标签「今日」），x 坐标与 todayRatio 一致
- [ ] A8: 节点 hover/focus 弹出 4 行 tooltip（艺人|日期|城市·场馆|状态）
- [ ] A9: 点击节点 → 派发 aa:locate-event（detail.eventId），日程流行 scrollIntoView 平滑滚动 + 1.6s 橙框高亮
- [ ] A10: 图例 5 chip（默认关「已结束」），aria-pressed 切换
- [ ] A11: 图例筛选同时作用于泳道图（opacity .15）与日程流（行折叠）
- [ ] A12: 底部日程流日期正序、月份标题 sticky top:44、撞期红菱形+连场琥珀杠
- [ ] A13: 单艺人选中高亮（橙）+ 其余降透明（opacity .4）；再次点击恢复全部
- [ ] A14: prefers-reduced-motion 下联动 instant（visual-regression gate）

## 三、响应式与 a11y（R 组）
- [ ] R1: 1440px / 1920px 桌面视口无横向溢出（scrollWidth==innerWidth）
- [ ] R2: 390px / 375px / 320px 移动视口无横向溢出，触控命中域 ≥44px
- [ ] R3: §5 断点四档 CSS 媒体查询与本机 matchMedia 一致（ppd/左列宽/标尺高）
- [ ] R4: 节点 Tab 进入，方向键 ←→ 同泳道移动，Enter 激活，Esc 关 tooltip，Home/End 跳首末
- [ ] R5: focus-visible 2px 橙 outline；skip link「跳至日程流」可见且可激活
- [ ] R6: 标尺/网格 aria-hidden，今日线 role=img+aria-label，泳道 role=list/listitem，日程流 role=table

## 四、隐私与合规（S 组）
- [ ] S1: 产物零密钥/零真值/零个人信息（隐私扫描）
- [ ] S2: 零内网 IP（显式网段集合 RFC1918/CGNAT/ULA 双口径）
- [ ] S3: 日程流/工具数据无 DB 直取（纯静态 data）

## 五、回归（V 组）
- [ ] V1: /concert-tracker/ 200（旧工具不受影响）
- [ ] V2: node --test 100/100（lanes 8 + stream 7 + events 契约 11 + 既有 82）
