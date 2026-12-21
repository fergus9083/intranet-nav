#!/usr/bin/env node
// 从统一配置生成所有静态子页的统一页脚（构建期，不引入运行时外链/CDN）。
// 用法：node scripts/stamp-footers.mjs --src /var/www/base --out <dir> [--css <built-css>]
// 只写 --out 目录，绝不改 /var/www/base、/var/www/html 或任何线上目录。
import { readFileSync, writeFileSync, cpSync, rmSync, existsSync, readdirSync, statSync, mkdirSync } from 'node:fs';
import { join, relative, extname } from 'node:path';
import { formatShanghai, toDatetimeAttr, nextExpectedLabel, isUnscheduled } from '../src/data/footer-format.mjs';
import { loadFooterConfig, resolveFooterPage } from '../src/data/footer-loader.mjs';

// B-07 / AC-11：损坏配置不再让 stamp-footers 崩溃，显式降级为可渲染的 config_error 对象。
const loaded = loadFooterConfig();
const config = loaded.config;

const argv = process.argv.slice(2);
const arg = (name, fallback) => {
  const i = argv.indexOf(name);
  return i >= 0 ? argv[i + 1] : fallback;
};
const src = arg('--src', '/var/www/base');
const out = arg('--out', 'deploy-stage');
const cssOverride = arg('--css', '');

if (!existsSync(src)) {
  console.error(`stamp-footers: 源目录不存在：${src}`);
  process.exit(2);
}
if (resolveInside(out, src)) {
  console.error('stamp-footers: --out 不得位于 --src 之内');
  process.exit(2);
}

function resolveInside(outPath, srcPath) {
  return outPath.startsWith(`${srcPath}/`) || outPath === srcPath;
}

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function footerHtml(pageId) {
  const { page, configError, configMissing } = resolveFooterPage(config, pageId, loaded.configError);
  const failed = page.status === 'failure';
  const hasLast = !configError && !configMissing && typeof page.last_success_at === 'string'
    && !Number.isNaN(new Date(page.last_success_at).getTime());
  const lastLabel = configMissing ? '未配置'
    : (configError || !hasLast ? '暂无更新记录' : formatShanghai(page.last_success_at, config.time_label));
  const nextLabel = nextExpectedLabel(page.next_expected_at);
  const scheduled = !isUnscheduled(page.next_expected_at);
  const failFrag = failed
    ? `<span class="f-sep" aria-hidden="true">·</span><span class="f-item f-fail" role="status"><span class="f-label f-label--fail">更新失败：</span><span class="f-value">${esc(page.reason || '原因未提供')}</span></span>`
    : '';
  const errorFrag = configError
    ? `<span class="f-sep" aria-hidden="true">·</span><span class="f-item f-config-error" role="status"><span class="f-label">配置异常：</span><span class="f-value">无法解析配置</span></span>`
    : configMissing
      ? `<span class="f-sep" aria-hidden="true">·</span><span class="f-item f-hint" role="status"><span class="f-label">未配置：</span><span class="f-value">该页面未登记更新信息</span></span>`
      : '';
  const nextFrag = scheduled
    ? `<time class="f-value" datetime="${esc(toDatetimeAttr(page.next_expected_at))}">${esc(nextLabel)}</time>`
    : `<span class="f-value">${esc(nextLabel)}</span>`;
  const cls = failed ? 'site-footer site-footer--failed'
    : configError ? 'site-footer site-footer--config-error'
      : configMissing ? 'site-footer site-footer--unknown' : 'site-footer';
  const lastFrag = hasLast
    ? `<span class="f-item"><span class="f-label f-label--primary">最后更新：</span><time class="f-value" datetime="${esc(toDatetimeAttr(page.last_success_at))}">${esc(lastLabel)}</time></span>`
    : `<span class="f-item"><span class="f-label f-label--primary">最后更新：</span><span class="f-value f-value--none">${esc(lastLabel)}</span></span>`;
  return `<footer class="${cls}" aria-label="页面更新信息" data-footer-page="${esc(pageId)}"><p class="site-footer-line">` +
    lastFrag +
    failFrag + errorFrag +
    `<span class="f-sep" aria-hidden="true">·</span><span class="f-item"><span class="f-label">下次预计更新：</span>${nextFrag}</span>` +
    `<span class="f-sep" aria-hidden="true">·</span><span class="f-item"><span class="f-label">负责人：</span><span class="f-value">${esc(page.owner)}</span></span>` +
    `</p></footer>`;
}

function pageIdFor(rel) {
  const path = `/${rel.split(/[\\/]/).join('/')}`;
  const clean = path.startsWith('//') ? path.slice(1) : path;
  if (clean === '/index.html' || clean === '/') return '/';
  for (const key of Object.keys(config.pages)) {
    if (key === '/') continue;
    if (clean === `${key}index.html` || clean === key) return key;
  }
  // bot-context 分身共用主任务/主配置。
  if (clean.startsWith('/bot-context/')) return '/bot-context/';
  return '/';
}

function cleanOldFields(html, pageId) {
  let s = html;
  // B-07：配置损坏时正文时间保持原样（不猜、不覆盖），页脚显式异常页即可。
  if (loaded.configError) return s;
  s = s.replace(/仅内网可访问 · 个人内容入口 · 静态直出/g, '仅内网可访问 · 个人内容入口');
  s = s.replace(/静态直出\s*·\s*无外部资源/g, '无外部资源');
  s = s.replace(/(?:\s*·\s*)?birthday-v3(?:\s*·\s*)?/g, '');
  // 正文标签保持原样（不加冒号），确保全页「最后更新：」仅页脚一处；只把时间与页脚对齐。
  s = s.replace(/数据截至[^<\n]{0,40}/g, '');
  const page = config.pages[pageId] ?? config.pages['/'] ?? { last_success_at: '' };
  const lastLabel = formatShanghai(page.last_success_at, config.time_label);
  s = s.replace(/(<span id="ct-last-update">)[^<]*(<\/span>)/g, `$1${esc(lastLabel)}$2`);
  return s;
}

function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

function findFooterCss(distDir) {
  const astro = join(distDir, '_astro');
  if (!existsSync(astro)) return null;
  for (const f of readdirSync(astro)) {
    if (!f.endsWith('.css')) continue;
    if (readFileSync(join(astro, f), 'utf8').includes('.f-label--primary')) return join(astro, f);
  }
  return null;
}

// ---- execute ----
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
cpSync(src, out, { recursive: true });

let stamped = 0;
const pages = [];
for (const file of walk(out)) {
  if (extname(file).toLowerCase() !== '.html') continue;
  const rel = relative(out, file);
  const pageId = pageIdFor(rel);
  let html = readFileSync(file, 'utf8');
  html = cleanOldFields(html, pageId);
  const re = /<footer class="site-footer"[^>]*>[\s\S]*?<\/footer>/i;
  if (re.test(html)) {
    html = html.replace(re, footerHtml(pageId));
    stamped += 1;
  } else {
    // 无 footer 的页（如 go-quota）在 </main> 之后补统一页脚。
    html = html.replace(/<\/main>/i, `</main>${footerHtml(pageId)}`);
    stamped += 1;
  }
  if (!html.includes('/_astro/footer-unified.css')) {
    html = html.replace('</head>', '<link rel="stylesheet" href="/_astro/footer-unified.css"></head>');
  }
  writeFileSync(file, html, 'utf8');
  pages.push({ page: `/${rel.split(/[\\/]/).join('/')}`, pageId });
}

const css = cssOverride || findFooterCss('dist');
if (css && existsSync(css)) {
  mkdirSync(join(out, '_astro'), { recursive: true });
  cpSync(css, join(out, '_astro', 'footer-unified.css'));
  console.log(`stamp-footers: CSS ${css} -> _astro/footer-unified.css`);
} else {
  console.error('stamp-footers: 未找到含 .f-label--primary 的构建 CSS，请用 --css 指定');
  process.exitCode = 1;
}

console.log(`stamp-footers: 已覆盖 ${stamped} 个 HTML 页面（配置 ${Object.keys(config.pages).length} 条）`);
for (const p of pages) console.log(`  ${p.page} -> ${p.pageId}`);
