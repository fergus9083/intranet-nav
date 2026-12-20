/* Kill-line front-end core: decode the compact projection, formatting, state
 * semantics, quadrant recomputation (contract §8.6 allows only rect + count),
 * vendor palette index and a deterministic stride sampler.
 * No network, no secrets, no recomputation of frontier/dominance/ranking.
 */

export interface Model {
  sid: string;
  name: string;
  provider: number;       // index into `providers`
  open: boolean;          // license === open_weights
  reasoning: string | null;
  cost: number | null;
  intel: number | null;
  state: string | null;   // short code (FE/FX/...) or null
  frontier: boolean;
  kill: number;
  gap: number | null;
  value: number | null;
  extraPct: number | null;
  rankI: number | null;
  rankC: number | null;
}

export interface Rect { x_left: number; x_right: number; y_bottom: number; y_top: number }

export interface Snapshot {
  contract_version: string | number;
  meta: {
    index_version: string; is_first_run: boolean; snapshot_time: string;
    updated_at: string; prev_snapshot_time: string | null;
    total_models: number; valid_models: number; excluded_models: number;
    frontier_size: number;
  };
  axis: { x_min_default: number; x_scale: string; y_min: number; y_max_cap: number };
  config: {
    quadrant: {
      method: string;
      absolute: any;
      frontier_anchored: any;
      min_valid_models_for_percentile: number;
    };
    display: { label_max: number; variant_policy: string };
    frontier: { line_style: string; rank_jump_min: number };
  };
  thresholds: {
    method: string; cost_value_usd: number | null; cost_mode: string;
    intel_value: number | null; intel_mode: string; rect: Rect | null;
    models_in_quadrant: number; population_n: number;
  };
  frontier: {
    size_models: number; size_levels: number;
    levels: Array<{ level: number; cost: number; intel: number; kill_count: number }>;
    polyline: Array<{ cost: number; intel: number }>;
  };
  modelFields: string[];
  providers: string[];
  stateLabels: Record<string, string>;
  models: any[][];
  excluded: Array<{ sid: string; name: string; provider: string; reason: string; secondary: string[] }>;
  conclusions: any;
  quality: { cross_version: boolean; monotonicity: string };
}

export const STATE: Record<string, { label: string; tone: string; icon: string }> = {
  FE: { label: '成功上线', tone: 'ok', icon: '↑' },
  FX: { label: '落刀', tone: 'danger', icon: '↓' },
  FH: { label: '稳居前沿', tone: 'faint', icon: '◆' },
  ND: { label: '新近落刀', tone: 'warn', icon: '↓' },
  NM: { label: '新增', tone: 'info', icon: '+' },
  RM: { label: '数据移除', tone: 'faint', icon: '−' },
  RU: { label: '名次跃升', tone: 'info', icon: '↑' },
  RD: { label: '名次下滑', tone: 'danger', icon: '↓' },
};

export function stateInfo(code: string | null, firstRun: boolean) {
  if (firstRun) return { label: '首次基线', tone: 'faint', icon: '◇' };
  return STATE[code ?? ''] ?? { label: '常态', tone: 'faint', icon: '·' };
}

export function decodeModels(snap: Snapshot): Model[] {
  const ix: Record<string, number> = {};
  snap.modelFields.forEach((f, i) => { ix[f] = i; });
  const at = (row: any[], key: string) => row[ix[key]];
  const reasoning: Record<string, string> = {
    h: 'high', l: 'low', m: 'medium', n: 'none', x: 'xhigh',
  };
  return snap.models.map((row) => ({
    sid: String(at(row, 'sid')),
    name: typeof at(row, 'name') === 'number'
      ? `${snap.providers[Number(at(row, 'provider'))] ?? '其他'}-${at(row, 'name')}`
      : String(at(row, 'name') ?? '未命名模型'),
    provider: Number(at(row, 'provider') ?? -1),
    open: at(row, 'license') === 1 || at(row, 'open') === 1,
    reasoning: reasoning[at(row, 'reasoning')] ?? at(row, 'reasoning') ?? null,
    cost: at(row, 'cost') ?? null,
    intel: at(row, 'intel') ?? null,
    state: at(row, 'state') ?? null,
    frontier: Boolean(at(row, 'frontier')),
    kill: Number(at(row, 'kill') ?? 0),
    gap: at(row, 'gap') ?? null,
    value: at(row, 'value') ?? null,
    extraPct: at(row, 'extraPct') ?? null,
    rankI: at(row, 'rankI') ?? null,
    rankC: at(row, 'rankC') ?? null,
  }));
}

export function fmtCost(v: number | null): string {
  if (v === null || !Number.isFinite(v)) return '—';
  if (v >= 10) return `$${v.toFixed(2)}`;
  if (v >= 1) return `$${v.toFixed(3)}`;
  if (v >= 0.01) return `$${v.toFixed(4)}`;
  return `$${v.toPrecision(3)}`;
}
export function fmtNum(v: number | null, digits = 1): string {
  return v === null || !Number.isFinite(v) ? '—' : Number(v).toFixed(digits);
}
export function fmtPct(v: number | null): string {
  return v === null || !Number.isFinite(v) ? '—' : `${Number(v).toFixed(1)}%`;
}
export function fmtRatio(v: number | null): string {
  return v === null || !Number.isFinite(v) ? '—' : Number(v).toFixed(2);
}

export function shortTime(iso: string | null): string {
  if (!iso) return '未知';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

/** Recompute ONLY the attractive-quadrant rectangle and its in-rect count. */
export function computeQuadrant(
  models: Model[], levels: Snapshot['frontier']['levels'],
  method: 'absolute' | 'anchored', costThresh: number, intelThresh: number,
): { rect: Rect; count: number } {
  const costs = models.map((m) => m.cost).filter((c): c is number => typeof c === 'number' && c > 0 && Number.isFinite(c));
  const intels = models.map((m) => m.intel).filter((i): i is number => typeof i === 'number' && Number.isFinite(i));
  const minCost = costs.length ? Math.min(...costs) : 0.05;
  const maxIntel = intels.length ? Math.max(...intels) : 100;
  let xRight = costThresh;
  if (method === 'anchored') {
    const ordered = levels.slice().sort((a, b) => a.level - b.level);
    const hit = ordered.find((l) => l.intel >= intelThresh);
    xRight = hit ? hit.cost : (costs.length ? Math.max(...costs) : costThresh);
  }
  const rect: Rect = {
    x_left: minCost, x_right: xRight, y_bottom: intelThresh, y_top: maxIntel,
  };
  const count = models.filter((m) => typeof m.cost === 'number' && typeof m.intel === 'number'
    && m.cost > 0 && m.cost <= xRight && m.intel >= intelThresh).length;
  return { rect, count };
}

/** Stride sample for very dense views. Frontier/quadrant/hover are added by the chart. */
export function strideSample<T>(items: T[], limit: number): T[] {
  if (items.length <= limit) return items.slice();
  const out: T[] = [];
  const step = items.length / limit;
  for (let i = 0; i < limit; i += 1) out.push(items[Math.floor(i * step)]);
  return out;
}

export function byId<T extends HTMLElement = HTMLElement>(id: string): T | null {
  return document.getElementById(id) as T | null;
}
