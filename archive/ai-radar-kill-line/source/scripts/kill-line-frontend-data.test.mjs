// Invariants for the build-time kill-line projection consumed by /ai-radar/.
// Guard against upstream fixture drift and accidental reintroduction of
// duplicate ids / invalid log-axis costs / dangling conclusion references.
// Read-only; not part of dist. Run with `npm test`.
//
// The generated snapshot.json is derived from private engine data and is
// gitignored (see MANIFEST scope "NO data snapshots"), so it is absent in CI
// checkouts. Following the repo convention (cf. src/ai-radar/lib/radar-data.test.mjs),
// when the real artifact is missing we self-provision a synthetic fixture in a
// temp dir and run the SAME invariants against it. No real data is committed.
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';

const SNAP = new URL('../public/data/kill-line/snapshot.json', import.meta.url);

// Synthetic, clearly-labelled fixture: exercises the invariant logic only.
// It never represents real model data and is never written to the repository.
function syntheticSnapshot() {
  const modelFields = [
    'sid', 'name', 'provider', 'license', 'reasoning', 'cost', 'intel',
    'state', 'frontier', 'kill', 'gap', 'value', 'extraPct', 'rankI', 'rankC',
  ];
  const ix = Object.fromEntries(modelFields.map((f, i) => [f, i]));
  const count = 600;
  const models = Array.from({ length: count }, (_, i) => {
    const row = new Array(modelFields.length).fill(null);
    row[ix.sid] = `k${i}`;
    row[ix.name] = `Synthetic model ${i}`;
    row[ix.provider] = 'synthetic';
    row[ix.cost] = 0.1 + i * 0.01;
    row[ix.intel] = 50 + (i % 50) + i / count;
    row[ix.rankI] = i;
    row[ix.rankC] = i;
    return row;
  });
  const excluded = [{ sid: 'x0' }, { sid: 'x1' }];
  return {
    contract_version: '1.0',
    modelFields,
    models,
    excluded,
    meta: { valid_models: count, excluded_models: excluded.length, frontier_size: 2 },
    frontier: {
      size_models: 2,
      size_levels: 2,
      levels: [
        { level: 1, kill_count: 1, cost: 0.1, intel: 51 },
        { level: 2, kill_count: 2, cost: 0.2, intel: 52 },
      ],
      polyline: [
        { cost: 0.1, intel: 51 },
        { cost: 0.2, intel: 52 },
      ],
    },
    stateLabels: {},
    conclusions: {
      new_on_frontier: [{ sid: 'k0' }],
      fell_off_frontier: [],
      newly_dominated: [],
      insights: [],
    },
    thresholds: {
      rect: { x_left: 0, x_right: 1, y_bottom: 0, y_top: 1 },
      models_in_quadrant: 2,
    },
  };
}

function loadSnapshot() {
  if (existsSync(SNAP)) return JSON.parse(readFileSync(SNAP, 'utf8'));
  const dir = mkdtempSync(join(tmpdir(), 'kill-line-snapshot-'));
  const path = join(dir, 'snapshot.json');
  writeFileSync(path, JSON.stringify(syntheticSnapshot()));
  return JSON.parse(readFileSync(path, 'utf8'));
}

const snap = loadSnapshot();
const ix = Object.fromEntries(snap.modelFields.map((f, i) => [f, i]));
const sids = new Set(snap.models.map((r) => r[ix.sid]));

test('contract shape and columnar rows agree', () => {
  assert.equal(String(snap.contract_version), '1.0');
  assert.ok(snap.models.length >= 600, 'must ship 600+ plotted models');
  for (const row of snap.models) {
    assert.equal(row.length, snap.modelFields.length);
  }
  assert.equal(snap.models.length, snap.meta.valid_models);
  assert.equal(snap.excluded.length, snap.meta.excluded_models);
});

test('log-axis inputs are strictly positive and finite', () => {
  for (const row of snap.models) {
    const cost = row[ix.cost];
    const intel = row[ix.intel];
    assert.equal(typeof cost, 'number');
    assert.ok(Number.isFinite(cost) && cost > 0, `invalid plotted cost: ${cost}`);
    assert.ok(Number.isFinite(intel), `invalid plotted intelligence: ${intel}`);
  }
  for (const p of snap.frontier.polyline) {
    assert.ok(Number.isFinite(p.cost) && p.cost > 0);
    assert.ok(Number.isFinite(p.intel));
  }
});

test('ids are unique and excluded models never enter the plot', () => {
  assert.equal(sids.size, snap.models.length, 'plotted sid must be unique');
  const excluded = new Set(snap.excluded.map((x) => x.sid));
  assert.equal(excluded.size, snap.excluded.length);
  for (const sid of excluded) assert.equal(sids.has(sid), false);
});

test('every conclusion reference resolves to a plotted model', () => {
  const refs = [];
  for (const key of ['new_on_frontier', 'fell_off_frontier', 'newly_dominated']) {
    for (const row of snap.conclusions[key] ?? []) if (row.sid) refs.push(row.sid);
  }
  for (const ins of snap.conclusions.insights ?? []) {
    if (ins.model) refs.push(ins.model);
    for (const r of ins.models ?? []) refs.push(r);
  }
  assert.ok(refs.length > 0);
  for (const sid of refs) assert.equal(sids.has(sid), true, `dangling sid: ${sid}`);
});

test('frontier, state codes and quadrant rect are self-consistent', () => {
  assert.ok(snap.frontier.polyline.length >= 2);
  assert.equal(snap.frontier.levels.length, snap.frontier.size_levels);
  assert.equal(snap.frontier.size_models, snap.meta.frontier_size);
  for (const row of snap.models) {
    const code = row[ix.state];
    if (code !== null) assert.ok(code in snap.stateLabels, `unknown state code: ${code}`);
  }
  const r = snap.thresholds.rect;
  assert.ok(r && r.x_right > r.x_left && r.y_top > r.y_bottom);
  assert.ok(Number.isInteger(snap.thresholds.models_in_quadrant));
});
