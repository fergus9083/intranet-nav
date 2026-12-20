// 纯渲染模型单测：node --test src/ai-radar/lib/report-model.test.mjs
// 数据文件不入库（真实产物留在私有层），因此这里用自造的最小夹具验证投影逻辑，
// 另加缺失/畸形字段的防御性用例。
import test from 'node:test';
import assert from 'node:assert/strict';

import {
  CANNOT,
  answers,
  changeItems,
  costRows,
  fmtNum,
  fmtUtc8,
  latestMeta,
  maxOf,
  minOf,
  newModels,
  normalizeClaim,
  priceBands,
  reportSections,
  scaleLinear,
  scaleLog,
  truncate,
  valueRows,
  vendorRows,
  windowReadiness,
} from './report-model.mjs';

// ---- 夹具：结构与上游产物一致的最小报告/指标（数值均为示例，非真实数据） ----

const report = {
  generated_at: '2026-12-20T01:30:00+00:00',
  source: {
    snapshot_version: '#2@2026-12-20T01:24:34+00:00',
    ii_version: '5.0',
    metric_count: 3,
    data_basis: { current_captured_at: '2026-12-20T01:24:34+00:00', variant_policy: 'separate' },
  },
  sections: {
    s1_core_conclusion: { title: '核心结论', text: '本期结论示例。', claims: [] },
    s2_top5_changes: {
      title: '本期五大重要变化',
      has_real_change: false,
      items: [
        { what_happened: '观察一', who: '厂商甲', data_change: 'II 10 → 10', why_matters: '示例' },
        { what_happened: '观察二', who: '厂商乙', data_change: '价格 1 → 1', why_matters: '示例' },
      ],
    },
    s3_competitive_landscape: { title: '竞争格局', claims: [{ conclusion: '示例结论' }] },
  },
};

const metrics = {
  computed_at: '2026-12-20T01:26:00+00:00',
  snapshot_version: '#2@2026-12-20T01:24:34+00:00',
  ii_version: '5.0',
  metric_count: 3,
  sufficiency: 'ok',
  data_basis: {
    model_count: 10,
    history_span_days: 1.5,
    current_captured_at: '2026-12-20T01:24:34+00:00',
    variant_policy: 'separate',
  },
  thresholds: { band_width_ii: 5, rank_jump_min: 3, price_step_pct: 5 },
  caveats: ['示例注意事项'],
  modules: {
    A: {
      metrics: {
        landscape_overview: { value: { leader: '厂商甲', leader_max_ii: 60, scored_models: 5, total_models: 10 } },
        capability_gap: { value: { leader: '厂商甲', second: '厂商乙', max_ii_gap: 2, median_ii_gap: 1 } },
        head_rank_changes: { value: [{ name: '厂商乙' }] },
        vendor_capability: {
          value: [
            { creator: '厂商乙', max_ii: 50, median_ii: 40, n_scored: 2, top_model: '模型2' },
            { creator: '厂商甲', max_ii: 60, median_ii: 55, n_scored: 3, top_model: '模型1' },
          ],
        },
      },
    },
    B: {
      metrics: {
        period_delta: { value: { matched_models: 4, top_gainers: [{ name: '模型1', delta: 0 }], top_decliners: [{ name: '模型2', delta: 0 }] } },
        rank_movement: { value: { leaderboard_size: 5, new_to_leaderboard: 0, out_of_leaderboard: 0, top_moves: [] } },
        absolute_vs_speed: { value: { absolute_top: [{ name: '模型1', ii: 60 }], speed_top: [{ name: '模型1', delta: 0 }] } },
      },
    },
    C: {
      metrics: {
        composite_value: { value: [{ name: '模型1', ii: 60, blend: 2, speed: 100, cost_per_point: 0.0333, value_score: 0.8 }] },
        cost_per_intelligence: {
          value: [
            { name: '模型2', creator: '厂商乙', ii: 50, blend: 4, cost_per_point: 0.08 },
            { name: '模型1', creator: '厂商甲', ii: 60, blend: 2, cost_per_point: 0.0333 },
          ],
        },
        same_capability_bands: {
          value: [
            { band: '55-60', n: 3, min_blend: 1.5, median_blend: 2.5, cheapest: '模型1', reason: '', },
            { band: '60-65', n: 1, min_blend: null, median_blend: null, cheapest: '', reason: '样本不足' },
          ],
        },
        recent_price_drops: { value: [] },
      },
    },
    D: {
      metrics: {
        cost_trend_7d: { value: { deflation: CANNOT }, sufficiency: 'insufficient', reason: '历史不足' },
      },
    },
    E: {
      metrics: {
        new_models: { value: [] },
        landscape_impact: { value: { major_count: 0 } },
      },
    },
  },
};

test('fmtUtc8: ISO 转 UTC+8，缺失/非法返回无法判断', () => {
  assert.equal(fmtUtc8('2026-12-20T01:24:34+00:00'), '2026-12-20 09:24 UTC+8');
  assert.equal(fmtUtc8('2026-12-20T00:00:00+00:00'), '2026-12-20 08:00 UTC+8');
  assert.equal(fmtUtc8(null), CANNOT);
  assert.equal(fmtUtc8(''), CANNOT);
  assert.equal(fmtUtc8('not-a-date'), CANNOT);
});

test('fmtNum: 整数无小数点，小数 1 位，非数字 → 无法判断', () => {
  assert.equal(fmtNum(62), '62');
  assert.equal(fmtNum(62.25), '62.3');
  assert.equal(fmtNum(null), CANNOT);
  assert.equal(fmtNum(Number.NaN), CANNOT);
});

test('scaleLinear: 正常映射与退化定义域', () => {
  assert.equal(scaleLinear(0, 10, 0, 100)(5), 50);
  assert.equal(scaleLinear(0, 10, 100, 0)(2.5), 75);
  assert.equal(scaleLinear(5, 5, 0, 100)(5), 50);
  assert.equal(scaleLinear(0, 10, 0, 100)(-5), 0); // clamp
});

test('scaleLog: 对数映射与非法定义域回退', () => {
  assert.equal(scaleLog(0.1, 10, 0, 100)(1), 50);
  assert.equal(scaleLog(0, 10, 0, 100)(1), 50);
});

test('maxOf / minOf: 忽略非数字', () => {
  assert.equal(maxOf([1, null, 5, Number.NaN, 3]), 5);
  assert.equal(maxOf([], 9), 9);
  assert.equal(minOf([1, null, 5, 3]), 1);
});

test('truncate: 超长截断，短串原样', () => {
  assert.equal(truncate('short', 10), 'short');
  assert.equal(truncate('abcdefghijklmnop', 10).length, 10);
});

test('vendorRows: 按 II 最大值降序', () => {
  const rows = vendorRows(metrics, 8);
  assert.equal(rows.length, 2);
  assert.equal(rows[0].creator, '厂商甲');
  for (let i = 1; i < rows.length; i += 1) {
    assert.ok(rows[i - 1].max >= rows[i].max, '必须降序');
  }
  assert.ok(rows.every((r) => typeof r.max === 'number' && r.n >= 0));
});

test('vendorRows: 缺失/畸形输入返回空数组', () => {
  assert.deepEqual(vendorRows(null), []);
  assert.deepEqual(vendorRows({ modules: { A: { metrics: { vendor_capability: { value: 'oops' } } } } }), []);
});

test('priceBands: 同时含达标档与样本不足档', () => {
  const bands = priceBands(metrics);
  assert.equal(bands.length, 2);
  assert.ok(bands.some((b) => b.ok));
  assert.ok(bands.some((b) => !b.ok && b.reason.includes('样本不足')));
  for (const b of bands) {
    if (b.ok) assert.ok(b.min <= b.median, '最低价不应高于中位价');
  }
});

test('costRows / valueRows: 排序与上限', () => {
  const costs = costRows(metrics, 1);
  assert.equal(costs.length, 1);
  assert.equal(costs[0].name, '模型1'); // 单位智力成本最低
  const values = valueRows(metrics, 3);
  assert.equal(values.length, 1);
  assert.ok(values.every((v) => typeof v.score === 'number'));
});

test('windowReadiness: 1.5 天历史下 7/30/90 全部未就绪', () => {
  const rows = windowReadiness(metrics);
  assert.equal(rows.length, 3);
  for (const r of rows) {
    assert.equal(r.ready, false);
    assert.ok(r.pct > 0 && r.pct < 100);
    assert.ok(r.remaining > 0);
  }
  assert.ok(rows[0].pct > rows[2].pct, '窗口越长就绪度越低');
});

test('windowReadiness: 历史足够时窗口就绪', () => {
  const rows = windowReadiness({ data_basis: { history_span_days: 40 } });
  assert.deepEqual(rows.map((r) => r.ready), [true, true, false]);
});

test('latestMeta: 快照、覆盖率与版本', () => {
  const meta = latestMeta(report, metrics);
  assert.equal(meta.modelCount, 10);
  assert.equal(meta.scoredModels, 5);
  assert.equal(meta.coveragePct, 50);
  assert.match(meta.snapshotVersion, /^#2@/);
  assert.equal(meta.historySpanDays, 1.5);
  assert.equal(meta.metricCount, 3);
  assert.equal(meta.iiVersion, '5.0');
  assert.equal(meta.capturedAt, '2026-12-20 09:24 UTC+8');
});

test('latestMeta: 空输入不崩溃，全部回退为无法判断', () => {
  const meta = latestMeta(null, null);
  assert.equal(meta.capturedAt, CANNOT);
  assert.equal(meta.modelCount, null);
  assert.equal(meta.coveragePct, null);
});

test('reportSections: 固定八章顺序，缺章跳过', () => {
  const keys = reportSections(report).map((s) => s.key);
  assert.deepEqual(keys, ['s1_core_conclusion', 's2_top5_changes', 's3_competitive_landscape']);
});

test('answers: 五问齐全且不把稳态观察包装成本期变化', () => {
  const rows = answers(report, metrics);
  assert.equal(rows.length, 5);
  assert.deepEqual(rows.map((r) => r.id), ['leader', 'fastest', 'caught', 'cheaper', 'new']);
  for (const r of rows) {
    assert.ok(r.q.length > 0 && r.answer.length > 0, `${r.id} 必须有答案`);
    assert.ok(!/本期五大变化/.test(r.answer), '不得包装成本期五大变化');
  }
  assert.match(rows[0].answer, /厂商甲/);
});

test('answers: 空输入不崩溃，全部回退为无法判断', () => {
  const rows = answers(null, null);
  assert.equal(rows.length, 5);
  for (const r of rows) assert.ok(r.answer.length > 0);
  assert.match(rows[0].answer, /无法判断/);
});

test('normalizeClaim / changeItems: 缺字段显示未核验而非伪造', () => {
  const c = normalizeClaim({ conclusion: '有结论' });
  assert.equal(c.conclusion, '有结论');
  assert.equal(c.dataBasis, '未核验');
  assert.deepEqual(c.sources, []);
  assert.equal(c.crossValidated, false);

  const items = changeItems(report);
  assert.equal(items.length, 2);
  for (const it of items) assert.ok(it.who && it.what);
});

test('newModels: 本期无新模型时返回空数组', () => {
  assert.deepEqual(newModels(metrics), []);
});
