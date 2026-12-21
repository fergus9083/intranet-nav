import { test } from 'node:test';
import assert from 'node:assert/strict';
import { copyFileSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { writeFooterSuccess, reportFooterFailure, getHermesTaskMap } from './footer-callback.mjs';

const source = fileURLToPath(new URL('../src/data/footer-config.json', import.meta.url));
const dir = mkdtempSync(join(tmpdir(), 'footer-cb-test-'));
const target = join(dir, 'footer-config.json');
process.env.FOOTER_CONFIG_PATH = target;

const read = () => JSON.parse(readFileSync(target, 'utf8'));
const reset = () => copyFileSync(source, target);

test('成功回调写入 last_success_at、status=success、清空 reason', () => {
  reset();
  const before = read().pages['/'].last_success_at;
  const at = '2026-12-21T09:05:00+08:00';
  writeFooterSuccess({ page_id: '/', at, source_task_id: 'cron-footer-index' });
  const p = read().pages['/'];
  assert.equal(p.last_success_at, at);
  assert.notEqual(p.last_success_at, before);
  assert.equal(p.status, 'success');
  assert.equal(p.reason, '');
});

test('失败回调写 status/reason 且保留最近成功时间', () => {
  reset();
  const before = read().pages['/birthday/'].last_success_at;
  reportFooterFailure({ page_id: '/birthday/', reason: '源数据拉取超时', source_task_id: 'cron-footer-birthday' });
  const p = read().pages['/birthday/'];
  assert.equal(p.status, 'failure');
  assert.equal(p.reason, '源数据拉取超时');
  assert.equal(p.last_success_at, before);
});

test('失败后再成功才刷新时间；失败永不刷新', () => {
  reset();
  const first = read().pages['/go-quota/'].last_success_at;
  reportFooterFailure({ page_id: '/go-quota/', reason: '上游 502', source_task_id: 'cron-footer-go-quota' });
  assert.equal(read().pages['/go-quota/'].last_success_at, first);
  writeFooterSuccess({ page_id: '/go-quota/', at: '2026-12-22T08:00:00+08:00', source_task_id: 'cron-footer-go-quota' });
  assert.equal(read().pages['/go-quota/'].last_success_at, '2026-12-22T08:00:00+08:00');
  assert.equal(read().pages['/go-quota/'].status, 'success');
});

test('拒绝未知字段（防真值/密钥混入）、任务错配、非法时间、空原因', () => {
  reset();
  const before = read().pages['/'].last_success_at;
  assert.throws(() => writeFooterSuccess({ page_id: '/', at: '2026-12-21T09:05:00+08:00', source_task_id: 'cron-footer-index', token: 'x' }), /未知字段/);
  assert.throws(() => writeFooterSuccess({ page_id: '/', at: '2026-12-21T09:05:00Z', source_task_id: 'cron-footer-index' }), /\+08:00/);
  assert.throws(() => writeFooterSuccess({ page_id: '/', at: '2026-12-21T09:05:00+08:00', source_task_id: 'wrong-task' }), /映射不一致/);
  assert.throws(() => reportFooterFailure({ page_id: '/', reason: '', source_task_id: 'cron-footer-index' }), /必填/);
  assert.equal(read().pages['/'].last_success_at, before);
});

test('Hermes 映射六字段与统一配置一致（owner/周期/结果/下次）', () => {
  reset();
  const map = getHermesTaskMap();
  assert.equal(map.length, 11);
  for (const row of map) {
    const p = read().pages[row.page_id];
    assert.equal(row.owner, p.owner);
    assert.ok(row.owner && row.owner !== '未知');
    assert.equal(row.task_name, p.source_task_id);
    assert.equal(row.schedule, p.next_expected_at);
    assert.equal(row.next_run, p.next_expected_at);
    assert.equal(row.last_result, p.status);
  }
});

// ---- 机制闭环回归（QA run578: AC-09 / AC-10 / AC-14 / B-07）----
const callbackScript = fileURLToPath(new URL('./footer-callback.mjs', import.meta.url));
const childEnv = () => ({ ...process.env, FOOTER_CONFIG_PATH: target });
const timeAt = (i) => `2026-12-24T08:${String(i).padStart(2, '0')}:00+08:00`;

async function runConcurrent(ats) {
  const procs = ats.map((at) => spawn(
    process.execPath,
    [callbackScript, 'success', '/', at, 'cron-footer-index'],
    { env: childEnv(), stdio: 'ignore' },
  ));
  return Promise.all(procs.map((p) => new Promise((done) => {
    p.on('close', (code) => done(code));
    p.on('error', () => done(-1));
  })));
}

test('AC-09 同一成功事件两次回调幂等：结果一致且只留一条事件', () => {
  reset();
  const at = '2026-12-22T10:00:00+08:00';
  const args = { page_id: '/', at, source_task_id: 'cron-footer-index' };
  const first = writeFooterSuccess(args);
  const afterFirst = read();
  const second = writeFooterSuccess(args);
  const afterSecond = read();
  assert.equal(first.duplicate, undefined);
  assert.equal(second.duplicate, true);
  assert.equal(second.event_type, 'success');
  assert.equal(afterFirst.pages['/'].last_success_at, afterSecond.pages['/'].last_success_at);
  const events = afterSecond.events.filter((e) => e.event_id === `/|cron-footer-index|${at}`);
  assert.equal(events.length, 1);
  assert.equal(events[0].event_type, 'success');
});

test('AC-10 回退被拒：时间不变且留 rejected_regression 事件（重复回退不重复留痕）', () => {
  reset();
  writeFooterSuccess({ page_id: '/go-quota/', at: '2026-12-23T10:00:00+08:00', source_task_id: 'cron-footer-go-quota' });
  const earlier = { page_id: '/go-quota/', at: '2026-12-22T09:00:00+08:00', source_task_id: 'cron-footer-go-quota' };
  const result = writeFooterSuccess(earlier);
  assert.equal(result.rejected, 'regression');
  let cfg = read();
  assert.equal(cfg.pages['/go-quota/'].last_success_at, '2026-12-23T10:00:00+08:00');
  assert.equal(cfg.events.filter((e) => e.event_type === 'rejected_regression' && e.page_key === '/go-quota/').length, 1);
  writeFooterSuccess(earlier);
  cfg = read();
  assert.equal(cfg.pages['/go-quota/'].last_success_at, '2026-12-23T10:00:00+08:00');
  assert.equal(cfg.events.filter((e) => e.event_type === 'rejected_regression' && e.page_key === '/go-quota/').length, 1);
});

test('AC-14 20 并发写：0 失败 / 0 损坏 / 无残留锁，最终值=最晚合法成功（M8=0/0）', async () => {
  reset();
  const ats = Array.from({ length: 20 }, (_, i) => timeAt(i));
  const codes = await runConcurrent(ats);
  assert.equal(codes.filter((c) => c !== 0).length, 0);
  const cfg = read(); // 能解析即证明文件未损坏
  assert.equal(cfg.pages['/'].last_success_at, ats[ats.length - 1]);
  // 20 个事件全部留痕（成功 + 较早事件被拒回退）；锁序不确定，最终值必须等于最晚合法成功。
  const events = cfg.events.filter((e) => e.page_key === '/' && ['success', 'rejected_regression'].includes(e.event_type));
  assert.equal(events.length, 20);
  assert.ok(events.some((e) => e.event_type === 'success'));
  const leftovers = readdirSync(dir).filter((f) => f.startsWith('footer-config.json.tmp') || f === 'footer-config.json.lock');
  assert.deepEqual(leftovers, []);
});

test('AC-14 逆序并发：最终值仍取最晚合法成功，较早事件被拒回退', async () => {
  reset();
  const ats = Array.from({ length: 20 }, (_, i) => timeAt(i)).reverse();
  const codes = await runConcurrent(ats);
  assert.equal(codes.filter((c) => c !== 0).length, 0);
  const cfg = read();
  assert.equal(cfg.pages['/'].last_success_at, timeAt(19));
  assert.equal(cfg.events.filter((e) => e.page_key === '/' && ['success', 'rejected_regression'].includes(e.event_type)).length, 20);
  assert.ok(cfg.events.some((e) => e.event_type === 'rejected_regression' && e.page_key === '/'));
});

test('B-07 配置损坏：回调拒绝写入并告警，不覆盖、不沿用旧缓存', () => {
  writeFileSync(target, '{ 这不是合法 JSON', 'utf8');
  assert.throws(
    () => writeFooterSuccess({ page_id: '/', at: '2026-12-25T08:00:00+08:00', source_task_id: 'cron-footer-index' }),
    /配置解析失败/,
  );
  reset();
});

test.after(() => rmSync(dir, { recursive: true, force: true }));
