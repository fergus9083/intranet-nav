# 统一页脚视觉与组件规范 v1.0 — 全站子页唯一依据

任务：t_671c12d9 ｜ 状态：设计定稿（供 frontend t_41846515 / qa t_cefca072 / ops 直接引用）
视觉语言：编辑索引（近黑 `#0B0C0F` + 米白 `#F2F0EA` + 电光橙 `#FF7A45` + 系统字体 + 1px 克制分割线）。**不沿用旧黄绿/荧光配色。**

---

## 1. 位置与固定文案（硬约束）

- **位置**：页面最底部，`<main>` 之后；页脚元素盒的下边界 = 文档底部（实测 `footerBottom == innerHeight == docH`）。短页面用 flex `main{flex:1}` 把页脚推到底，不用 `position:fixed`。
- **顺序与叫法全站一致，不得改名/调序/增删同义字段**：

```
最后更新：YYYY-MM-DD HH:mm（上海） · 下次预计更新：YYYY-MM-DD HH:mm 或 未排期 · 负责人：XXX
```

- 失败态在「最后更新」片段之后插入第四个片段（`·` 分隔）：

```
最后更新：YYYY-MM-DD HH:mm（上海） · 更新失败：<原因> · 下次预计更新：… · 负责人：XXX
```

- 时间格式：`YYYY-MM-DD HH:mm`，24 小时制，两位补零；所有时间均上海时区，**在「最后更新」值后显式标注「（上海）」**；`下次预计更新` 值本身不重复标注时区（同页统一口径），但数据层必须是 `Asia/Shanghai`。
- 无排期写 `未排期`，**不留空、不写「未知/TBD/-」**。
- 负责人非空、非「未知」，改人只动统一配置一处。

## 2. 组件结构（语义 HTML，零内联/零外链）

```html
<footer class="site-footer" aria-label="页面更新信息">
  <p class="site-footer-line">
    <span class="f-item">
      <span class="f-label f-label--primary">最后更新：</span>
      <time class="f-value" datetime="2026-12-20T12:13+08:00">2026-12-20 12:13（上海）</time>
    </span>
    <span class="f-sep" aria-hidden="true">·</span>
    <!-- 失败态插入：<span class="f-item f-fail">…更新失败：…</span> + 分隔符 -->
    <span class="f-item">
      <span class="f-label">下次预计更新：</span>
      <time class="f-value" datetime="2026-12-21T09:00+08:00">2026-12-21 09:00</time>
    </span>
    <span class="f-sep" aria-hidden="true">·</span>
    <span class="f-item"><span class="f-label">负责人：</span><span class="f-value">XXX</span></span>
  </p>
</footer>
```

- 三态 class：成功 = 默认；失败 = 追加 `site-footer--failed` 于 `<footer>`；未排期 = `下次预计更新` 值为「未排期」的 `<span>`（不用 `<time>`）。
- 失败态用 `role="status"` 的容器包裹「更新失败」片段可让动态更新被读屏播报；静态首屏不强制 live region。
- `aria-hidden="true"` 只加在 `·` 分隔符上；标签与值都必须可读。
- 样式全部落在同源 CSS 类上；禁止 `<style>`、`style=`、`<script>` inline、`on*=`、`javascript:`；无 CDN、无第三方字体。

## 3. 设计令牌（scoped，全部实测）

| 令牌 | 值 | 用途 | 对比度 on #0B0C0F |
|---|---|---|---|
| `--footer-bg` | `#0B0C0F` | 页脚底色（继承页面） | — |
| `--footer-text` | `#F2F0EA` | 时间/负责人值 | 17.16:1 AAA |
| `--footer-muted` | `#A8A6A0` | 标签、失败态主标签 | 8.03:1 AAA |
| `--footer-dim` | `#9A9890` | `·` 分隔符 | 6.77:1 AA |
| `--footer-line` | `#2A2B2E` | 顶部 1px 分割线（非文本） | 1.38:1（仅装饰） |
| `--footer-accent` | `#FF7A45` | **仅成功态**「最后更新：」 | 7.56:1 AAA |
| `--footer-danger` | `#FF6B57` | **仅失败态**「更新失败：+原因」 | 6.98:1 AA |
| `--font-sans` | 系统字体栈 | 标签 | — |
| `--font-mono` | 系统等宽栈 | 时间值（`tabular-nums`） | — |

## 4. 排版与间距

- 桌面：字号 13px、行高 1.6（实测 20.8px）、`letter-spacing:0`；页脚 `padding:18px 0 28px; margin-top:64px; border-top:1px solid var(--footer-line)`；分隔符 `margin:0 .8em`。
- 移动（≤600px）：字号 12px、`padding:16px 0 24px`；`.site-footer-line` 改 `display:grid; gap:6px`，分隔符 `display:none`，每项 `display:block`。实测 375 下三行 top=715/742/768，无溢出。
- CJK：汉字禁止负字距；时间用等宽 + `font-variant-numeric:tabular-nums`；冒号与数字不拆行。
- 无动效、`prefers-reduced-motion` 无需特别处理（本来就没有）。

## 5. 三态视觉规范

| 态 | 触发 | 视觉 | 数据行为 |
|---|---|---|---|
| 成功 | 例行任务成功回写 | 「最后更新：」橙色；其余标签灰、值米白 | 写 `last_success_at`、`status=success`、清 `reason` |
| 失败 | 例行任务失败 | **撤销橙色主标签**（改灰）；仅「更新失败：<原因>」红；**保留最近一次成功时间不变** | 不写 `last_success_at`；写 `status=failure` + `reason`；告警 |
| 未排期 | 任务无下次运行 | `下次预计更新：未排期` | `next_expected_at` 存字面量「未排期」 |

**关键修复记录**：初版失败态主标签橙色 + 失败红两暖色相邻，vision 判「成功时间看起来和错误关联」；已加 `.site-footer--failed .f-label--primary{color:var(--footer-muted)}` 修复并复验（见 `reports/vision-report.md`）。**前端实现必须保留这条规则。**

## 6. 旧字段合并口径（不重复、不矛盾）

| 旧字段/位置 | 出现页面（实测） | 合并到 | 处理 |
|---|---|---|---|
| `静态直出` | `/`、`/password-generator/`、`/ai-radar/`、`/bot-context/`、`/concert-tracker/` 页头/页脚 | 页脚统一文案 | 从页头与旧页脚删除；「静态直出」是部署方式不是更新信息，不再出现在用户可见元数据 |
| `birthday-v3` | `/birthday/` 页脚 | 统一页脚 | 旧版号移除；版本信息如需保留只进 `reason`/文档，不进页脚 |
| `数据截至 —` / `数据截至 12-20 12:00 · v5.1` | `/go-quota/` 页头、`/ai-radar/` 元数据行 | 「最后更新」 | 页头/正文时间引用**同一数据源**，禁止各写各的；删掉页面内第二套时间口径 |
| `最后更新 / #ct-last-update`（初值「尚未加载」） | `/concert-tracker/` 正文 | 页脚「最后更新」 | 正文元素与页脚同源；未加载时不得显示看似成功的时间 |
| `对比上周 129 -19 12:00` | `/ai-radar/` | 不进页脚 | 属正文分析口径，且与页脚时间不是同一概念；须在正文修正格式，避免与页脚混淆 |
| 「无 `<footer>`」 | `/go-quota/` | 新增统一页脚 | 补 `<footer>`，位置在页面最底部 |

## 7. 响应式与可访问性验收点

- 1440 / 1024 / 768 / 375 / 320 五档：无横向溢出；375 下三行、顺序不变；320 下时间值不拆行（必要时整行允许缩小到 12px，不得再小）。
- 对比度：全部文本 ≥4.5:1（实测最低为分隔符 6.77:1；失败红 6.98:1）；分割线仅非文本装饰。
- 读屏：`<footer aria-label>`、`<time datetime>` 带 `+08:00`、分隔符 `aria-hidden`；失败态有文字标签，不靠颜色传意。
- 键盘：页脚无交互元素，不新增 tab stop；文本可选中复制。
- 强制颜色/打印：SEO 无影响；颜色被强制覆盖时仍靠文字标签理解三态。

## 8. 交付给下游的判定口径

- frontend：以本文件第 1/2/3/4/5/6 节为唯一实现依据；顺序叫法逐字一致；失败态必须保留 `.site-footer--failed` 规则。
- qa：以 `reports/vision-report.md` 的实测数字与 `screenshots/` 为基线；逐页核对三项 + 失败态 + 旧字段清零；检测用 `reports/detect-*.json` 同法复跑。
- ops：部署只写新侧 `<DEPLOY_ROOT>`，从合并 main 后的唯一产物部署；禁止 `rsync --delete`、禁止改 `<DEPLOY_ROOT>`。
