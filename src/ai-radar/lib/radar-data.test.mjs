// 雷达数据加载单测：node --test src/ai-radar/lib/radar-data.test.mjs
// 数据文件不入库，因此这里在临时目录里自备夹具，不依赖真实上游产物。
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { loadDataFile, loadRadarData } from './radar-data.mjs';

const tmp = mkdtempSync(join(tmpdir(), 'radar-data-'));

test('loadDataFile: 文件缺失返回 null', () => {
  assert.equal(loadDataFile('report.json', tmp), null);
});

test('loadDataFile: 非法 JSON 返回 null 而不抛异常', () => {
  writeFileSync(join(tmp, 'metrics.json'), '{not json');
  assert.equal(loadDataFile('metrics.json', tmp), null);
});

test('loadRadarData: 合法的两个文件被解析', () => {
  writeFileSync(join(tmp, 'report.json'), '{"sections":{}}');
  writeFileSync(join(tmp, 'metrics.json'), '{"modules":{}}');
  const { report, metrics } = loadRadarData(tmp);
  assert.deepEqual(report, { sections: {} });
  assert.deepEqual(metrics, { modules: {} });
});
