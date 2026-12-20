# PR/Issue 分诊框架（nonce `tdeddb9a5-run297-20261220T153339Z-68fe7e2e`）

> 仅登记骨架，不填具体数据、不创建真实 Issue（L2，须用户逐条拍板）。每条为待发布草稿。

## I1 — 陈旧 BaseLayout CSS 并存需全站迁移后再清理
- 类型：tech-debt / 优先级：P2 / 状态：needs-triage
- 现象：产物层多份 BaseLayout CSS（CpTC8AJz / Bm5zv59q）并存。
- 影响：CpTC8AJz 被全站 20 个 HTML 引用，直接删除会导致全站样式失效。
- 预期：先做全站 BaseLayout 版本迁移清单，迁移完成后再评估清理。
- 证据：<内部卡片 attachments；公开树仅存哈希标识>。

## I2 — README 工具卡数量文案陈旧
- 类型：docs / 优先级：P3 / 状态：needs-triage
- 现象：README 某行仍写「五张工具卡」，与另一处及 `check-dist.mjs` 条目数（六条目，含 bot-context）不一致。
- 预期：模板文案与 check-dist 条目数一致性校验，统一为六条目。
- 影响：文档误导，非功能缺陷、不阻断。

## I3 — CI 门禁：断言 main 与线上关键 sha256 一致
- 类型：ci / 优先级：P1 / 状态：needs-triage
- 现象：本地 main 曾落后多个「已完成且已上线」的 worktree 修复（密码星号、bot-context），从 main 直接构建会静默回退已上线修复。
- 证据：本次远端 main 的 `src/styles/base-v2.css` 仍为修复前版本 `e85214e7…`，修复权威源 `d3bfd84b…` 未合回。
- 预期：CI 增加门禁，断言 main 关键文件 sha256 与线上产物一致；不一致则失败，防静默回退。
- 影响：制度性根因，复发风险高。

## 发布状态
以上均为**未发布草稿**。转为真实公开 Issue 属 L2，须用户拍板；本卡不自动创建、不攒清单、不挂起。

nonce: `tdeddb9a5-run297-20261220T153339Z-68fe7e2e`
