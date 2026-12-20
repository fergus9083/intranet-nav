# 变更清单框架 — 密码生成器布局最小修复（nonce `tdeddb9a5-run297-20261220T153339Z-68fe7e2e`）

> 脱敏：仅选择器、症状映射、内容哈希、计数；路径用逻辑路径表示（非本机绝对路径）。

## 数据口径（计数）
- CSS 权威源 diff：1 文件，+63/−3。
- `npm run build`：rc=0，3 pages。
- `npm run check:dist`：rc=0，10 文件（3 HTML/3 CSS/4 JS），零内联零外链，核心 gzip 159.3KB ≤ 200KB。
- 修复版 CSS link 命中：1 条（`/_astro/BaseLayout.CHsdyc4D.css`）。
- 窄版残留命中：旧 `max-width:680px` / `max-width:1080px` 各 0。

## 变更说明表（选择器 × 症状 × 分辨率）
| # | 选择器 | 改动 | 症状 | 影响分辨率 | DOM/脚本 |
|---|---|---|---|---|---|
| 1 | `.page` | `max-width:1080px` → `min(1120px,92vw)`，保留居中 | S1/S2 | 全部（2560×1440 margin 720/720） | 零 DOM 改动 |
| 2 | `main` | 不改（继承 `.page`） | — | 全部 | 原样 |
| 3 | `.pg-page` | 加 `max-width:min(1120px,92vw); margin-inline:auto`；z-index 守卫 | S2/S3/S4 | ≥960 与窄屏 | 标记不变 |
| 4 | `.pg-panel` | `max-width:680px` → `max-width:100%`；z-index 守卫 | S1/S3/S2 | 2560×1440 面板宽 1056、中心=视口中心 | DOM 不变 |
| 5 | `.pg-panel` 内分栏 | ≥960 两栏 `minmax(0,1fr) minmax(280px,.9fr)` gap 21px；<960 `display:block` | S1 | 分档 | 纯 CSS |
| 6 | `.pg-grid` | 不改 | — | 全部 | 零改动 |
| 7 | `.pg-head`/`.site-footer` | 仅 z-index 守卫 | S4 | 全部 | 装饰层/aria-hidden 不变 |

## 内容哈希（权威源与产物）
| 对象 | sha256 |
|---|---|
| CSS 权威源（修复后） | `d3bfd84b363c7a9c45090835dc328fc8854c95bade9da21b1ed1eb6e62692542` |
| `password-generator.astro`（防回归恢复 2 行 type=text→password） | `023d0b9c397a30d761700ead2b18bb1142b92bf0fec143ca545977263b1c9cad` |
| 产物 `BaseLayout.CHsdyc4D.css`（10611 B） | `b710f462cdad54d80d5661d80595bdf7b592f2ea2e4b74b50207c410707ce68c` |
| 产物 `password-generator/index.html`（4180 B） | `98597f5fbe6e0b877961f56091cccbe7996f29e9a08dcbe0490a6594864d0107` |
| 产物 `password-generator/app.js` | `df72daadd03fe02f5f0b79b7a95aedb36f5186283dbefa37f6391e2477487b5a` |
| 产物 `password-generator/crypto.js` | `28bae3d8fe3138272a92f468937e179f5fa3ff9d26f7a7627cfe1117d6061bae` |

## 源一致性提示（重要）
远端 main 的 `src/styles/base-v2.css` 为修复前版本（sha256 `e85214e7f0fd1dbfa4fdf1b34522a4190531492a256b0b12f113c4758dde4844`，11630 B，无 `min(1120px`）。修复权威源仅在本地/gz 工作副本与线上产物。合回 main 需按行区间合并（共享文件 hotspot：另一 worktree 追加无关结论条 CSS），禁止整文件覆盖。详见 `ACCEPTANCE.md` §5、`ISSUE-TRIAGE.md` I3。

## 写集 hotspot
`src/styles/base-v2.css` 为共享文件；并行 worktree 追加 132 行无关 CSS，须按行区间合并。

nonce: `tdeddb9a5-run297-20261220T153339Z-68fe7e2e`
