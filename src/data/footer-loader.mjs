// 页脚统一配置的「安全读取 + 显式降级」层（构建期 / Node 期执行，零运行时请求）。
// AC-11 / B-07：配置 JSON 损坏或结构非法时，不抛异常让构建崩、不静默沿用旧缓存，
// 而是返回可渲染的 config_error 对象，由调用方显式渲染「配置异常」页。
// AC-22：页面键未登记时显式返回「未配置」，绝不静默回落到首页数据。
// 写入 / 幂等 / 回退拒绝仍由 scripts/footer-callback.mjs 负责；本模块只读。
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// 与 github-stats.astro 同口径：Vite 会重写 import.meta.url 到 dist/.prerender，
// 构建期读源码文件必须用 process.cwd()；FOOTER_CONFIG_PATH 供测试/探针覆盖。
export const footerConfigPath = () => process.env.FOOTER_CONFIG_PATH
  ? resolve(process.env.FOOTER_CONFIG_PATH)
  : resolve(process.cwd(), 'src/data/footer-config.json');

const DEGRADED_PAGE = () => ({
  status: 'config_error',
  last_success_at: '',
  next_expected_at: '未排期',
  owner: '未指定',
  reason: '',
  missing_count: 0,
});

const MISSING_PAGE = () => ({
  status: 'unknown',
  last_success_at: '',
  next_expected_at: '未排期',
  owner: '未指定',
  reason: '',
  missing_count: 0,
});

/**
 * 读取并校验统一配置。
 * 返回 { ok, config, configError }；ok=false 时 config 是安全的降级对象（不是旧缓存）。
 */
export function loadFooterConfig() {
  try {
    const cfg = JSON.parse(readFileSync(footerConfigPath(), 'utf8'));
    if (!cfg || typeof cfg !== 'object' || Array.isArray(cfg)
      || !cfg.pages || typeof cfg.pages !== 'object' || Array.isArray(cfg.pages)) {
      throw new Error('footer-config: pages 结构非法');
    }
    return { ok: true, config: cfg, configError: false };
  } catch {
    return {
      ok: false,
      configError: true,
      config: { pages: {}, time_label: '上海', status: 'config_error' },
    };
  }
}

/**
 * 显式判定页面配置：
 * - 配置损坏 → B-07 降级页（configError=true）
 * - 页键缺失 → 「未配置」页（configMissing=true），不静默回落首页
 * - 正常 → 返回该页原配置对象（不复制、不改写）
 */
export function resolveFooterPage(config, pageId, configError = false) {
  if (configError) return { page: DEGRADED_PAGE(), configError: true, configMissing: false };
  const pages = config?.pages ?? {};
  if (typeof pageId === 'string' && Object.prototype.hasOwnProperty.call(pages, pageId)) {
    return { page: pages[pageId], configError: false, configMissing: false };
  }
  return { page: MISSING_PAGE(), configError: false, configMissing: true };
}
