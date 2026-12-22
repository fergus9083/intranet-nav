# Release v0.7.6 — concert-tracker SVG source aligned to deployed build

版本：`v0.7.6` · 基线 commit：`ec2fd7497ffa42fc5226130bb91b67e960630b93` · 状态：已发布

## 变更清单

| 项 | 说明 | 证据 |
|---|---|---|
| concert-tracker SVG 泳道源码回归 `main` | `src/pages/concert-tracker.astro` 从 vis-timeline 页面切回已上线验证的 SVG 泳道版本；新增 `src/styles/concert-tracker/concert-tracker.css`、`src/scripts/concert-tracker/main.mjs`、`src/scripts/concert-tracker/model.mjs` | PR #10；merge commit `ec2fd749` |
| 源码与线上基线对齐 | 合入源码 sha256 与权威构建工作区一致；线上 served 产物 sha 与验证记录一致 | PR #10 权威 sha256 清单；Release `v0.7.6` |
| tag / Release | `v0.7.6` 指向合并 commit；GitHub Release 同步发布 | tag `v0.7.6`；Release 页面 |

## 质量与发布证据

- 合并：2026-12-21T04:19:18Z squash merge by `fergus9083`；merge commit `ec2fd7497ffa42fc5226130bb91b67e960630b93`（parent `3ec0164b13f79cb5a9f8f7df06e80177c2b3905b`）。
- PR #10 head `066922a510d7ede1c2abbbec4fa39f50d51be6cd` CI `test`：SUCCESS（run 50726693115）。
- 合并后 `main` CI `test`：SUCCESS（run 50727229033，2026-12-21T04:19:21Z 创建，2026-12-21T04:20:00Z 完成）。
- tag `v0.7.6` 与 Release `v0.7.6`（published 2026-12-21T04:20:45Z）均指向合并 commit `ec2fd7497ffa42fc5226130bb91b67e960630b93`（Release targetCommitish 即该 commit SHA）。
- 链接：
  - PR：https://github.com/fergus9083/intranet-nav/pull/10
  - CI：https://github.com/fergus9083/intranet-nav/actions/runs/50726693115 · https://github.com/fergus9083/intranet-nav/actions/runs/50727229033
  - Release：https://github.com/fergus9083/intranet-nav/releases/tag/v0.7.6

## 说明

本版本只发布框架源码与源码对齐事实，不含业务数据、密钥、内网地址、主机绝对路径或个人信息；未纳入业务数据文件。
