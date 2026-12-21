import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadFooterConfig, resolveFooterPage } from '../src/data/footer-loader.mjs';

const dir = mkdtempSync(join(tmpdir(), 'footer-loader-test-'));
const file = join(dir, 'footer-config.json');
const original = process.env.FOOTER_CONFIG_PATH;
const setConfig = (text) => {
  writeFileSync(file, text, 'utf8');
  process.env.FOOTER_CONFIG_PATH = file;
};

test('合法配置加载成功，页映射保持原对象', () => {
  setConfig(JSON.stringify({
    time_label: '上海',
    pages: { '/': { owner: '值守BOT', last_success_at: '2026-12-20T12:13:00+08:00', status: 'success' } },
  }));
  const loaded = loadFooterConfig();
  assert.equal(loaded.ok, true);
  assert.equal(loaded.configError, false);
  const resolved = resolveFooterPage(loaded.config, '/');
  assert.equal(resolved.configMissing, false);
  assert.equal(resolved.configError, false);
  assert.equal(resolved.page.owner, '值守BOT');
  assert.equal(resolved.page.last_success_at, '2026-12-20T12:13:00+08:00');
});

test('AC-11 / B-07：JSON 损坏 → 显式降级，不抛异常、不沿用旧缓存', () => {
  setConfig('{ 这不是合法 JSON');
  const loaded = loadFooterConfig();
  assert.equal(loaded.ok, false);
  assert.equal(loaded.configError, true);
  const resolved = resolveFooterPage(loaded.config, '/', loaded.configError);
  assert.equal(resolved.configError, true);
  assert.equal(resolved.page.status, 'config_error');
  assert.equal(resolved.page.last_success_at, '');
});

test('AC-11 / B-07：结构非法（pages 缺失）→ 显式降级', () => {
  setConfig('{"time_label":"上海"}');
  const loaded = loadFooterConfig();
  assert.equal(loaded.ok, false);
  assert.equal(loaded.configError, true);
});

test('AC-22：缺页显式未配置，绝不静默回落首页', () => {
  setConfig(JSON.stringify({
    pages: { '/': { owner: '值守BOT', last_success_at: '2026-12-20T12:13:00+08:00', status: 'success' } },
  }));
  const loaded = loadFooterConfig();
  const resolved = resolveFooterPage(loaded.config, '/no-such-page/');
  assert.equal(resolved.configMissing, true);
  assert.equal(resolved.configError, false);
  assert.equal(resolved.page.last_success_at, '');
  assert.equal(resolved.page.status, 'unknown');
  assert.notEqual(resolved.page.last_success_at, loaded.config.pages['/'].last_success_at);
});

test.after(() => {
  if (original === undefined) delete process.env.FOOTER_CONFIG_PATH;
  else process.env.FOOTER_CONFIG_PATH = original;
  rmSync(dir, { recursive: true, force: true });
});
