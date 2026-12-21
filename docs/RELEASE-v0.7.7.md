# Release v0.7.7 — P2 页脚时效字段机制源码归档

版本：`v0.7.7` · 基线 commit：`dba9c269eb0e5d15f9b2705b377aa59c44b37926` · 状态：已发布

## 变更清单

| 项 | 说明 | 证据 |
|---|---|---|
| P2 页脚时效机制源码合回 `main` | 统一页脚组件、页脚字段单一真源与降级、样式及回调/打标工具入库，消除线上已部署修复与仓库源码漂移 | PR #11；merge commit `dba9c269` |
| 归档文档 | 脱敏归档记录 `docs/archive/footer-p2-timeliness-fix-20261221.md`（随 PR #11 合入） | PR #11 |
| tag / Release | `v0.7.7` 指向合并 commit；GitHub Release 同步发布 | tag `v0.7.7`；Release 页面 |

## 质量与发布证据

- PR head `b2e2409c158a49fb6c4c0d3e60c3b8a022a552e8` CI `test`：SUCCESS（run 50790318315）。
- 合并后 `main` push CI `test`：SUCCESS（run 50820584358）。
- 合并：2026-12-21T14:19:03Z admin squash merge；merge commit `dba9c269eb0e5d15f9b2705b377aa59c44b37926`（parent `ec2fd7497ffa42fc5226130bb91b67e960630b93`，即 `v0.7.6`）。
- 四真值（仓库侧）：源码（`dba9c269`）= `main` = tag `v0.7.7` = Release `v0.7.7`；线上构建基线沿用 PR #11 引用的部署验证事实（本文件不记录内网地址）。
- 链接：
  - PR：https://github.com/fergus9083/intranet-nav/pull/11
  - CI：https://github.com/fergus9083/intranet-nav/actions/runs/50790318315 · https://github.com/fergus9083/intranet-nav/actions/runs/50820584358
  - Release：https://github.com/fergus9083/intranet-nav/releases/tag/v0.7.7

## 发布流程例外

- PR #11 因 `main` 分支保护要求 `required_approving_review_count=1`，而仓库唯一协作者/作者无法自审，经站长裁定以 admin squash merge 合并并登记为单次特批例外。详见 [`DECISIONS.md`](DECISIONS.md)。

## 说明

本版本只发布框架源码、机制与验证事实，不含业务数据、密钥、内网地址、主机绝对路径或个人信息；`report.json` / `metrics.json` 与业务原始数据未入库；`src/data/footer-config.json` 仅含站点已公开展示的页脚字段（时间/负责人/状态）。
