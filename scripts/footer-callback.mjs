#!/usr/bin/env node
// 页脚回写接口：仅成功流程可写 last_success_at；失败只写状态与原因并保留最近成功时间。
// 字段白名单：success = {page_id, at, source_task_id}；failure = {page_id, reason, source_task_id, at?}。
// 不接收/不记录密钥、真值、授权信息；日志只输出 page_id 与结果码。
// 机制闭环（QA run578 / t_b55871ff）：
//   AC-09 幂等：事件日志 events[] + 幂等键 (page_key, source_task_id, occurred_at)，重复回调不新增事件。
//   AC-10 回退：写入前比较，早于已存 last_success_at 则拒绝并留 rejected_regression 事件。
//   AC-14 并发：独占文件锁 + 读-改-写临界区 + 唯一临时文件 + 原子 rename。
//   B-07 损坏：解析失败拒绝写入并告警，不静默覆盖、不沿用旧缓存。
import { readFileSync, writeFileSync, renameSync, unlinkSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

const DEFAULT_CONFIG = fileURLToPath(new URL('../src/data/footer-config.json', import.meta.url));
const configPath = () => process.env.FOOTER_CONFIG_PATH
  ? resolve(process.env.FOOTER_CONFIG_PATH)
  : DEFAULT_CONFIG;

const FORBIDDEN = [
  /(?:sk|pk)-[A-Za-z0-9_-]{12,}/i,
  /AKIA[0-9A-Z]{16}/,
  /-----BEGIN [A-Z ]+PRIVATE KEY-----/,
  /\bBearer\s+[A-Za-z0-9._-]{16,}/i,
  /\b(?:password|passwd|secret|api[_-]?key|access[_-]?token)\s*[:=]/i,
  /\b[0-9a-f]{40,}\b/i,
];

function assertClean(args, allowed) {
  for (const key of Object.keys(args)) {
    if (!allowed.includes(key)) throw new Error(`拒绝未知字段：${key}（字段白名单校验）`);
  }
  for (const value of Object.values(args)) {
    if (typeof value !== 'string') continue;
    if (FORBIDDEN.some((re) => re.test(value))) {
      throw new Error('拒绝疑似密钥/真值字段（内容已丢弃，不记录）');
    }
  }
}

function readConfig() {
  try {
    return JSON.parse(readFileSync(configPath(), 'utf8'));
  } catch {
    // B-07：任务失败并告警；只输出类型，不回显任何配置内容/真值。
    console.error('footer-callback: 配置解析失败（B-07），写入已拒绝并告警');
    throw new Error('配置解析失败（B-07），拒绝写入');
  }
}

// ---- 并发安全：独占锁 + 唯一临时文件 + 原子 rename ----
const LOCK_TIMEOUT_MS = 15_000;
const LOCK_STALE_MS = 60_000;
const sleep = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);

function pidAlive(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (err) {
    // EPERM = 进程存在但无权发信号，视为存活；ESRCH = 已退出。
    return err.code === 'EPERM';
  }
}

function acquireLock(target) {
  const lock = `${target}.lock`;
  const token = { pid: process.pid, acquired_at: new Date().toISOString() };
  const deadline = Date.now() + LOCK_TIMEOUT_MS;
  for (;;) {
    try {
      // O_EXCL 原子创建并写入 token：同一时刻只有一个写者拿到锁。
      // 用 writeFileSync 的 wx flag 而非 open+write，缩短「文件已存在但 token 未写」的窗口。
      writeFileSync(lock, `${JSON.stringify(token)}\n`, { flag: 'wx', encoding: 'utf8' });
      return { lock, token };
    } catch (err) {
      if (err.code !== 'EEXIST') throw err;
      let owner = null;
      let age = 0;
      try {
        age = Date.now() - statSync(lock).mtimeMs;
        owner = JSON.parse(readFileSync(lock, 'utf8'));
      } catch {
        owner = null;
      }
      const parsed = owner && Number.isInteger(owner.pid);
      // 只有「持锁进程已退出」或「无法解析且明显过期」才算陈旧；
      // 刚刚创建、token 尚未写完的锁必须等待，绝不能被误判为陈旧而并发进入临界区。
      const stale = (parsed && !pidAlive(owner.pid))
        || (!parsed && age > LOCK_STALE_MS);
      if (stale) {
        try {
          unlinkSync(lock);
        } catch (e2) {
          if (e2.code !== 'ENOENT') throw e2;
        }
        continue;
      }
      if (Date.now() >= deadline) throw new Error('配置写入锁等待超时（并发冲突）');
      // 随机退避，避免 20 个写者同时重试形成惊群。
      sleep(5 + Math.floor(Math.random() * 10));
    }
  }
}

function releaseLock(handle) {
  let current = null;
  try {
    current = JSON.parse(readFileSync(handle.lock, 'utf8'));
  } catch {
    return;
  }
  // 锁已被陈旧回收并被他人接管时，绝不删除别人的锁。
  if (current.pid !== handle.token.pid || current.acquired_at !== handle.token.acquired_at) return;
  try {
    unlinkSync(handle.lock);
  } catch (err) {
    if (err.code !== 'ENOENT') throw err;
  }
}

function withConfigLock(fn) {
  const handle = acquireLock(configPath());
  try {
    return fn();
  } finally {
    releaseLock(handle);
  }
}

function writeConfig(cfg) {
  const target = configPath();
  const tmp = `${target}.tmp-${process.pid}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  try {
    writeFileSync(tmp, `${JSON.stringify(cfg, null, 2)}\n`, 'utf8');
    renameSync(tmp, target);
  } catch (err) {
    try {
      unlinkSync(tmp);
    } catch {
      // tmp 可能根本没创建成功；清理失败不覆盖原始异常。
    }
    throw err;
  }
}

function resolvePage(cfg, page_id, source_task_id) {
  const page = cfg.pages?.[page_id];
  if (!page) throw new Error(`未知 page_id：${page_id}`);
  if (!source_task_id || page.source_task_id !== source_task_id) {
    throw new Error(`source_task_id 与页面映射不一致：${page_id}`);
  }
  return page;
}

const SHANGHAI_ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\+08:00$/;
const eventId = (page_id, source_task_id, occurred_at) => `${page_id}|${source_task_id}|${occurred_at}`;

function appendEvent(cfg, event) {
  if (!Array.isArray(cfg.events)) cfg.events = [];
  // 幂等键 = (page_key, source_task_id, occurred_at)，见 PRD §4.7 / B-05。
  if (cfg.events.some((e) => e && e.event_id === event.event_id)) return false;
  cfg.events.push(event);
  return true;
}

function assertShanghaiAt(at) {
  if (typeof at !== 'string' || !SHANGHAI_ISO.test(at)) {
    throw new Error('at 必须是带 +08:00 偏移的 Asia/Shanghai ISO 时间');
  }
  if (Number.isNaN(new Date(at).getTime())) throw new Error('at 不是合法时间');
}

/** 成功回调：写 last_success_at、status=success、清空 reason；幂等 + 回退拒绝 + 留痕。 */
export function writeFooterSuccess(args = {}) {
  assertClean(args, ['page_id', 'at', 'source_task_id']);
  const { page_id, at, source_task_id } = args;
  assertShanghaiAt(at);

  return withConfigLock(() => {
    const cfg = readConfig();
    const page = resolvePage(cfg, page_id, source_task_id);
    const id = eventId(page_id, source_task_id, at);
    const dup = (cfg.events ?? []).find((e) => e && e.event_id === id);
    if (dup) {
      // 同一事件重复回调：结果与首次一致，不新增事件、不重复刷新（B-05 / AC-09）。
      console.log(`writeFooterSuccess: ${page_id} duplicate(no-op)`);
      return { ok: true, page_id, duplicate: true, event_type: dup.event_type };
    }

    const prev = page.last_success_at;
    if (typeof prev === 'string' && prev && Date.parse(at) < Date.parse(prev)) {
      // B-04 / AC-10：拒绝回退，时间不变，留 rejected_regression 事件。
      appendEvent(cfg, {
        event_id: id,
        page_key: page_id,
        event_type: 'rejected_regression',
        occurred_at: at,
        source_task_id,
        note: '回退被拒：早于已存最近成功时间',
      });
      writeConfig(cfg);
      console.log(`writeFooterSuccess: ${page_id} regression_rejected`);
      return { ok: true, page_id, rejected: 'regression', last_success_at: prev };
    }

    page.last_success_at = at;
    page.status = 'success';
    page.reason = '';
    appendEvent(cfg, {
      event_id: id,
      page_key: page_id,
      event_type: 'success',
      occurred_at: at,
      source_task_id,
      note: '成功回写',
    });
    writeConfig(cfg);
    console.log(`writeFooterSuccess: ${page_id} ok`);
    return { ok: true, page_id };
  });
}

/** 失败回调：写 status=failure 与 reason；绝不改 last_success_at（保留最近成功时间），并留失败事件。 */
export function reportFooterFailure(args = {}) {
  assertClean(args, ['page_id', 'reason', 'source_task_id', 'at']);
  const { page_id, reason, source_task_id } = args;
  if (typeof reason !== 'string' || !reason.trim()) throw new Error('reason 必填');
  if (reason.length > 300) throw new Error('reason 过长（上限 300 字）');
  // 失败事件也需要 occurred_at；缺省取当前上海时间（+08:00 偏移，不依赖服务器本地时区）。
  const at = args.at ?? new Date(Date.now() + 8 * 3600_000).toISOString().replace(/\.\d{3}Z$/, '+08:00');
  assertShanghaiAt(at);

  return withConfigLock(() => {
    const cfg = readConfig();
    const page = resolvePage(cfg, page_id, source_task_id);
    const before = page.last_success_at;
    page.status = 'failure';
    page.reason = reason;
    if (page.last_success_at !== before) throw new Error('失败回调不得改写 last_success_at');
    appendEvent(cfg, {
      event_id: eventId(page_id, source_task_id, at),
      page_key: page_id,
      event_type: 'failure',
      occurred_at: at,
      source_task_id,
      note: '失败回调，时间未刷新',
    });
    writeConfig(cfg);
    // 告警出口：只输出 page_id 与结果码，不输出原因内容或任何真值。
    console.error(`reportFooterFailure: ${page_id} failed (alert)`);
    return { ok: true, page_id };
  });
}

/** Hermes 任务映射：六字段全部从统一配置派生，保证页脚与任务一一一致。 */
export function getHermesTaskMap() {
  const cfg = readConfig();
  return Object.entries(cfg.pages).map(([page_id, page]) => ({
    task_name: page.source_task_id,
    page_id,
    owner: page.owner,
    schedule: page.next_expected_at,
    last_result: page.status,
    next_run: page.next_expected_at,
  }));
}

// CLI：node scripts/footer-callback.mjs success|failure|map <page_id> [at|reason] [source_task_id]
if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
  const [cmd, page_id, value, source_task_id] = process.argv.slice(2);
  try {
    if (cmd === 'success') writeFooterSuccess({ page_id, at: value, source_task_id });
    else if (cmd === 'failure') reportFooterFailure({ page_id, reason: value, source_task_id });
    else if (cmd === 'map') console.log(JSON.stringify(getHermesTaskMap(), null, 2));
    else throw new Error('用法：success|failure|map');
  } catch (err) {
    console.error(`footer-callback: ${err.message}`);
    process.exitCode = 1;
  }
}
