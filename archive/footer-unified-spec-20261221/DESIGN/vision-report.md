# 真实浏览器 + vision 渲染检查报告 — 页脚规范 v1.0

证据目录：`screenshots/`。浏览器：Browser Use CLI 驱动的真实 Chromium；桌面 1440×900，移动 375×812（CDP `Emulation.setDeviceMetricsOverride`）。vision 工具：`vision_analyze`（本机内置，已自证可加载，见下方调用记录）。

## A. 现行线上基线（代表性子页，1440×900）

| 截图 | 页面 | DOM 实测 footer 文案 | 时间/负责人字段 |
|---|---|---|---|
| `baseline-index-1440.png` | `/` | `内网自用 · 无外部资源 · 静态直出` | 无 |
| `baseline-concert-1440.png` | `/concert-tracker/` | `内网导航/静态直出 · 无外部资源 2026` | 正文另有 `最后更新`（`#ct-last-update`，初值「尚未加载」）→ **双路径** |
| `baseline-birthday-1440.png` | `/birthday/` | `birthday-v3 · 0 条记录 · 今日判定 Asia/Shanghai 数据仅本机内网使用 · 不含密钥导出` | 旧版号 `birthday-v3` 残留 |
| `baseline-goquota-1440.png` | `/go-quota/` | **无 `<footer>` 元素** | 页头 `数据截至 —`（空值），无负责人 |
| `baseline-airadar-1440.png` | `/ai-radar/` | `内网自用 · 无外部资源 · 静态直出` | 正文另有 `数据截至 12-20 12:00 · v5.1` + `对比上周 …` → **多时间口径** |
| `baseline-botctx-1440.png` | `/bot-context/` | `内网自用 · 无外部资源 · 静态直出` | 无 |

vision 判读（原话要点）：
- `/`：页脚 `内网自用 · 无外部资源 · 静态直出`，**没有**任何 最后更新/下次预计更新/负责人；判「very dark gray, low-contrast, difficult to read」。
- `/go-quota/`：**No footer element is visible**；仅页头 `数据截至 —`（空值）；**No 负责人 info**。
- `/ai-radar/`：同一屏出现 `静态直出`（页头）与 `数据截至 12-20 12:00 · v5.1`（元数据行），vision 判「two potential conflict pairs」，并指出 `对比上周 129 -19 12:00` 格式不可解析。
- 判读校正：vision 对页脚颜色估为 ≈#4a4a4a，但 DOM 实测 `rgb(139,139,136)`=`#8B8B88`，on `#050506` = **5.96:1（AA）**。以实测为准；视觉印象不作为对比度结论。

## B. 新规范样稿（真实渲染 + vision 复看）

| 截图 | 状态 | vision 结论 |
|---|---|---|
| `mock-success-1440.png` | 成功态 | 单行：`最后更新： 2026-12-20 12:13（上海） · 下次预计更新： 2026-12-21 09:00 · 负责人： XXX`；第一标签橙色、值米白、其余标签/分隔符灰；**无裁切/重叠/错位** |
| `mock-failure-1440.png`（修复后） | 失败态 | 红色精确为 `更新失败：数据源 401，未刷新`；`最后更新：` 为灰色、时间戳保留且明显不属于错误；**remaining defect: none visible** |
| `mock-success-375.png` | 移动成功态 | 三行单列、顺序不变、分隔符隐藏、无换行错乱/重叠/横向溢出/裁切 |
| `mock-failure-375.png` | 移动失败态 | 同上，失败段红色保留 |
| `mock-noschedule-1440.png` | 未排期态 | `下次预计更新：未排期`，不留空 |

DOM 实测（与 vision 交叉验证）：
- 桌面：`footerTop=831, footerBottom=900, vh=900, docH=900` → 页脚盒贴页面底；`fontSize=13px, lineHeight=20.8px`；`scrollWidth=1440=innerWidth`。
- 移动：`footerTop=698, footerBottom=812, vh=812`；`fontSize=12px`；三个字段 top=715/742/768、left=18、width=339；`scrollWidth=375=innerWidth`；分隔符 `display:none`。
- 失败态修复后实测：primaryLabel=`rgb(168,166,160)`、failLabel/failValue=`rgb(255,107,87)`、okValue=`rgb(242,240,234)`。
- 修复前实测：primaryLabel=`rgb(255,122,69)` 与失败红 `rgb(255,107,87)` 两暖色竞争 → vision 报缺陷 → 已修。

## C. 证据可信度声明

- 每张截图均为浏览器真实渲染后 `capture_screenshot()` 复制为独立文件（避免 harness 复用同名路径覆盖），非代码推断。
- vision 调用 6 次（3 基线 + 3 样稿，含修复后复看），全部成功返回；能力已自证，无网络归因。
- 所有对比度数值来自 `wcag_contrast.py` 实测，非目测；色觉判读以 DOM computed style 为准。
