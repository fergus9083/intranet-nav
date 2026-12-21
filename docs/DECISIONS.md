# Decisions / 决策留痕

> 记录需长期可审计的治理决定与例外授权；不替代 ADR（技术架构决策见 [`adr/`](adr/)）。

## 2026-12-21 · PR #11 分支保护特批例外（admin squash merge）

- **事项**：`fergus9083/intranet-nav` PR #11（`fix/p2-footer-timeliness-archive`，标题 `fix(footer): sync P2 timeliness footer mechanism to main`）以 admin squash merge 合并，绕过 `main` 分支保护的 `required_approving_review_count=1` 要求。
- **授权来源**：站长裁定（2026-12-21，经 github 管家转达至地基官）：将本次 admin squash merge 绕过 required review=1 登记为特批例外并留痕；原始授权见看板 `t_3f2c12f4` comment 649（站长 L2/L3 裁定）。
- **根因事实**：
  - `main` 的 classic branch protection 要求 `required_approving_review_count=1`。
  - PR #11 审查记录为空（`reviews=[]`、`reviewRequests=[]`、`reviewDecision=REVIEW_REQUIRED`），无批准记录。
  - 仓库唯一协作者/OWNER 为作者 `fergus9083`；GitHub 不允许作者自审，因此 required review 结构性无法满足。
  - 最终 head `b2e2409c158a49fb6c4c0d3e60c3b8a022a552e8` 的必需检查 `test` 已通过（CI run 50790318315，SUCCESS）；`enforce_admins=false` 允许 admin 绕过。
- **合并事实**：
  - 合并时间：2026-12-21T14:19:03Z，merged by `fergus9083`，方式为 admin squash merge。
  - Merge commit：`dba9c269eb0e5d15f9b2705b377aa59c44b37926`（parent：`ec2fd7497ffa42fc5226130bb91b67e960630b93`，原 `main` / `v0.7.6`）。
  - 合并前 PR 评论（2026-12-21T14:18:58Z）已留存授权说明与独立复核结论；合并后 head 分支已删除。
- **CI 证据**：
  - PR head `b2e2409c158a49fb6c4c0d3e60c3b8a022a552e8`：run 50790318315，`test` SUCCESS（2026-12-21T11:27:09Z 完成），包含 gitleaks 密钥扫描、SBOM、单测、Build、Check dist、Shell syntax、Secret scan、Deploy sandbox suite 全绿。
  - 合并后 `main` push `dba9c269eb0e5d15f9b2705b377aa59c44b37926`：run 50820584358，`test` SUCCESS（2026-12-21T14:19:38Z 完成）。
  - PR：https://github.com/fergus9083/intranet-nav/pull/11
  - 失败首提交（已由第二提交修复测试断言）背景：run 50789295055；不作为合并 head 依据。
- **tag / Release**：
  - tag `v0.7.7` 指向 `dba9c269eb0e5d15f9b2705b377aa59c44b37926`（`v0.7.6` 保持指向 `ec2fd7497ffa42fc5226130bb91b67e960630b93`）。
  - GitHub Release `v0.7.7`（published 2026-12-21T14:19:45Z，target `main`）：https://github.com/fergus9083/intranet-nav/releases/tag/v0.7.7
  - 发布记录见 [`RELEASE-v0.7.7.md`](RELEASE-v0.7.7.md)。
- **裁定结果与边界**：
  - 本次 admin squash merge 绕过 required review=1 登记为 **PR #11 单次特批例外** 并留痕。
  - 本次未修改 `main` 分支保护规则；本例外仅覆盖 PR #11，不自动适用于其他 PR。
