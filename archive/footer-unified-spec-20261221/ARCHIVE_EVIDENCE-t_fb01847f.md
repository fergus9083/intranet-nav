# 归档证据 · 子页「更新时间 + 负责人」统一规范交付（t_fb01847f）

AI-assisted，已由人工审核。本文件仅发布框架与计数，不含任何具体数据、真值、密钥或内网信息。

## 三态
**PARTIAL**（本卡归档/发布闭环完成；最终生产发布批准保留给 PM/站长，父卡 t_ab38b840 的 2 项 hotspot 待其裁决）。
- 本卡 DONE 部分：框架级归档、版本 tag、Release、PR/Issue 分诊、审计链接、移交记录落盘。
- 阻塞/保留项：①首页 index.html 设计分叉（live 超集 7 href vs 产物 6 href）→ t_8d8ef01b；②github-stats 写集冲突（live=1b5c030f P2 真值修复 vs 产物=0fcebcf2 SAMPLE）→ t_c5999900；③/tool-skeleton/ 无 nginx 路由 → 监控卡。三项均由 PM/站长裁决，不在本卡擅自定口径。

## 门闸（现场 L0 只读复核，不采信快照）
- QA 复验 t_a30f6f1a：站点判定 PASS / GO，release_gate=OPEN，rework=0。
- 产物聚合 sha256（QA 独立重算，双方法一致）：`a6c28dc61b5dbdaf2afe8c878a17dfa046aea12bbd2968855c515b52842e998f`；SHA256SUMS 清单 30/30 OK。
- 父卡 ops t_ab38b840：23 文件增量部署至新侧部署根（路径脱敏），线上 sha256==产物 23/23；80/8443 双端口冒烟通过（16 角色页 + 3 子页 HTTP200、proof 计数=1、CSP=1、资源 7/7、零内联零外链、console error=0）。父卡三态 PARTIAL：未自报最终生产发布 PASS。

## 版本与三对应（诚实口径）
- tag：**v0.7.3** → 本归档 commit（轻标签，指向 additive commit）。
- Release：**v0.7.3**（draft=false / prerelease=false），URL 见下方审计链接。
- 产物 ↔ tag：`a6c28dc61b5dbdaf2afe8c878a17dfa046aea12bbd2968855c515b52842e998f`（QA 批准的单一产物）由 SHA256SUMS 固化，tag 指向的归档含该清单；**产物 sha == tag 记录一致**。
- tag ↔ 线上：**不完全相等，存在 2 项已知有意分歧**（不得写成三相等）：
  - 首页 index.html：线上为超集（7 href 含 /github-stats/ + PointerOverlay + 旧页脚），产物为 6 href + 统一页脚；ops 故意未覆盖以免删导航入口 → t_8d8ef01b。
  - /github-stats/：线上=1b5c030f（P2 真值修复，留痕=3），产物=0fcebcf2（SAMPLE，留痕=1）；ops 故意未覆盖以免回退 P2 修复 → t_c5999900。
  - 其余 21 文件线上 sha256==产物。最终以 PM/站长裁决后的书面口径为准。

## 归档清单（15 文件 + 本证据 + MANIFEST）
设计/规范、技术立项、视觉报告、写集冲突检查、产物 MANIFEST/返工报告/SHA256SUMS/hermes-task-map/构建日志、QA 复验报告与首轮 NO-GO 报告、ops 部署报告。逐文件 sha256/size 见 `MANIFEST.json`。
- 未归档：dist 实际 HTML/CSS/JS（含 bot-context vendor 既有内网 IP 数据）、report.json/metrics.json（用户裁定不公开）、任何密钥/真值。
- 脱敏：9 文件做路径/主机名/IP 占位替换；6 文件经第二方法复核为零命中后原文保留；替换前后行数不变，第二方法复核 leak literal=0、IP=0。

## PR/Issue 分诊（L0 只读）
- PR #5 `docs(evidence): 归档发布前隐私审计证据 t_33c0cd3d`：state=MERGED（依站长书面一次性授权 squash merge，merge commit 5f543396…=main tip）。非本链产物，不重复处理。
- PR #6 `privacy: redact host absolute paths (F1/F2)`：state=OPEN，一方内部脱敏 PR，涉真值合并属 L3；不自动合并，保留待人工。
- Open Issues：0。本链不新建公开 issue（外部互动属 L2 需审批）；issue 素材（2 hotspot + tool-skeleton-404）已由内部 follow-up 卡承接，见上。
- 先前 QA 素材 DEF-01/B7、DEF-02/A1A6、DEF-03/B11 属另一条生日链，已在 t_6df831f2 分诊，不并入本链。

## 隐私与边界
- 无具体数据公开；report.json/metrics.json 未进入仓库或公开产物。
- 密钥/真值零输出；对外字段仅长度/文件名/HTTP 码/计数/哈希前缀。
- 外部互动/增长：0 动作（按卡面归用户拍板）。
- GitHub 侧仅本 BOT 直接操作；其他 BOT 未触碰 GitHub。

## 审计链接
- run_id：`github-tfb01847f-20261221T0558Z-c5689760`
- nonce：`c568976062013d946fb22bf51eb17909`
- QA 门闸：t_a30f6f1a（GO / OPEN）
- 部署：t_ab38b840（PARTIAL，双端口冒烟通过）
- follow-up：t_8d8ef01b / t_c5999900
- 上游链根：t_d6702890；审查：t_0b452286
- tag / Release URL：见本卡完成元数据与 GitHub Release 页面。
