/* Orchestrator: fetch the same-origin engine projection, render the kill-line
 * section in the fixed order (conclusion -> chart -> table), and wire all
 * controls. No inline styles are created at runtime (strict CSP style-src 'self').
 */
import {
  type Model, type Snapshot, type Rect, STATE, stateInfo, decodeModels,
  fmtCost, fmtNum, fmtPct, fmtRatio, shortTime, computeQuadrant, byId,
} from './core';
import { KillLineChart, readTokens } from './chart';

const DATA_URL = '/data/kill-line/snapshot.json';

type Method = 'absolute' | 'anchored';
type LineStyle = 'step' | 'smooth' | 'linear';
type LicenseFilter = 'all' | 'open' | 'closed';
type StatusFilter = 'all' | 'frontier' | 'new' | 'fell';

interface UIState {
  method: Method; costThresh: number; intelThresh: number; line: LineStyle;
  showFrontier: boolean; showQuad: boolean; showLabels: boolean; bestOnly: boolean;
  license: LicenseFilter; status: StatusFilter; search: string; onlyExcluded: boolean;
  vendors: Set<number> | null; sortKey: string; sortDir: 'asc' | 'desc';
  sampling: boolean; heat: boolean; firstRun: boolean;
}

let snap: Snapshot | null = null;
let models: Model[] = [];
let chart: KillLineChart | null = null;
let quad: { rect: Rect; count: number } | null = null;
let state: UIState;

function el(tag: string, cls?: string, text?: string): any {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined && text !== null) n.textContent = String(text);
  return n;
}
function press(group: string, value: string, on: boolean) {
  for (const b of document.querySelectorAll<HTMLButtonElement>(`[data-${group}]`)) {
    b.setAttribute('aria-pressed', String(b.dataset[group] === value && on));
  }
}
function badge(m: Model | { state: string | null }): HTMLElement {
  const info = stateInfo(m.state, state?.firstRun ?? false);
  const b = el('span', `kl-badge kl-tone-${info.tone}`);
  b.append(el('span', 'kl-badge-ico', info.icon), el('span', '', info.label));
  return b;
}
function setText(id: string, text: string) {
  const n = byId(id); if (n) n.textContent = text;
}
function clear(id: string) { const n = byId(id); if (n) n.replaceChildren(); }

const INSIGHT_ICON: Record<string, string> = {
  value_king: '◆', cheapest_at_tier: '◎', best_at_budget: '$', top_killer: '×',
  provider_dominance: '▦', open_weights_parity: '⌘', free_lunch_alternative: '⊕',
  crowded_zone: '▤', data_quality: '!', rank_move: '↑', biggest_jump: '↑',
  biggest_drop: '↓', frontier_shift: '↗',
};

function providerName(index: number): string {
  return (snap && snap.providers[index]) || '其他';
}

function applyFirstRun(force?: boolean): boolean {
  const forced = new URLSearchParams(location.search).get('kl_demo') === 'firstrun';
  return force ?? Boolean((snap && (snap.meta.is_first_run || snap.conclusions.is_first_run)) || forced);
}

function renderConclusion() {
  if (!snap) return;
  const c = snap.conclusions;
  const m = snap.meta;
  setText('kl-eyebrow', `AI 雷达 / 大模型斩杀线 · 数据截至 ${shortTime(m.snapshot_time)} · v${m.index_version}`);
  setText('kl-eyebrow-side', state.firstRun ? '首次建库' : `对比上期 ${shortTime(m.prev_snapshot_time)}`);
  setText('kl-headline', state.firstRun
    ? '首次建库，尚无趋势对比；下次更新起提供上/下线对比。'
    : (c.headline || '本期斩杀线数据已更新。'));

  const maxIntel = models.reduce((a, b) => Math.max(a, b.intel ?? 0), 0);
  const vk = (c.insights || []).find((i: any) => i.type === 'value_king');
  const king = vk?.model ? (models.find((x) => x.sid === vk.model)?.name ?? '—') : '—';
  const shift = c.frontier_shift || {};
  const kpis: Array<[string, string]> = [
    ['模型 / 有效 / 排除', `${m.total_models} / ${m.valid_models} / ${m.excluded_models}`],
    ['前沿模型', String(m.frontier_size)],
    ['最有吸引力象限', String(quad?.count ?? c.attractive_quadrant?.length ?? 0)],
    ['能力上限', fmtNum(maxIntel, 1)],
    ['性价比之王', king],
    ['前沿较上期', state.firstRun ? '首次基线'
      : `智能 ${shift.max_intelligence_delta >= 0 ? '+' : ''}${fmtNum(shift.max_intelligence_delta)} / 成本 ${fmtNum(shift.min_cost_at_tier50_delta, 4)}`],
  ];
  const host = byId('kl-kpis');
  if (host) {
    host.replaceChildren();
    for (const [label, value] of kpis) {
      const cell = el('div', 'kl-kpi');
      cell.append(el('span', 'kl-kpi-label', label), el('strong', 'kl-kpi-value', value));
      host.append(cell);
    }
  }

  // L3 column 1: new on frontier
  const colNew = byId('kl-col-new');
  if (colNew) {
    colNew.replaceChildren(el('h3', 'kl-col-title', `成功上线 (${state.firstRun ? 0 : (c.new_on_frontier || []).length})`));
    const list = el('div', 'kl-mini-list');
    const rows = state.firstRun ? [] : (c.new_on_frontier || []);
    if (!rows.length) list.append(el('p', 'kl-empty', state.firstRun ? '首次基线，暂无上线对比' : '本期榜单无变化'));
    for (const row of rows) {
      const item = el('article', 'kl-mini');
      const head = el('div', 'kl-mini-head');
      head.append(modelButton(row), badge(row));
      item.append(head);
      item.append(el('p', 'kl-mini-meta', `${fmtCost(row.cost)} · ${fmtNum(row.intel)} 分 · 斩杀 ${row.kill_count ?? 0} 个`));
      list.append(item);
    }
    colNew.append(list);
  }

  // L3 column 2: fell off / newly dominated
  const colFell = byId('kl-col-fell');
  if (colFell) {
    const rows = (c.fell_off_frontier || []).concat(state.firstRun ? (c.newly_dominated || []) : []);
    colFell.replaceChildren(el('h3', 'kl-col-title', `落刀 / 被斩 (${rows.length})`));
    const list = el('div', 'kl-mini-list');
    if (!rows.length) list.append(el('p', 'kl-empty', '本期无落刀模型'));
    for (const row of rows) {
      const item = el('article', 'kl-mini');
      const head = el('div', 'kl-mini-head');
      head.append(modelButton(row), badge(row));
      item.append(head);
      item.append(el('p', 'kl-mini-meta',
        `${fmtNum(row.gap_to_frontier)} 分落后 · 多付 ${fmtPct(row.extra_cost_pct)}`));
      list.append(item);
    }
    colFell.append(list);
  }

  // L3 column 3: insights (all types, no type dropped)
  const colIns = byId('kl-col-insights');
  if (colIns) {
    const rows = c.insights || [];
    colIns.replaceChildren(el('h3', 'kl-col-title', `重点洞察 (${rows.length})`));
    const list = el('div', 'kl-mini-list');
    if (!rows.length) list.append(el('p', 'kl-empty', '本期暂无可追溯洞察'));
    for (const ins of rows) {
      const item = el('article', 'kl-mini kl-insight');
      const head = el('div', 'kl-mini-head');
      const ico = el('span', 'kl-ico', INSIGHT_ICON[ins.type] ?? '·');
      ico.setAttribute('aria-hidden', 'true'); // 字形仅装饰，语义由紧随的标题文字承载
      head.append(ico, el('strong', '', ins.title || '其它洞察'));
      item.append(head);
      item.append(el('p', 'kl-mini-meta', ins.detail || ''));
      if (ins.model) {
        const m = models.find((x) => x.sid === ins.model);
        if (m) item.append(modelButton({ sid: m.sid, name: m.name }));
      }
      list.append(item);
    }
    colIns.append(list);
  }

  // L4 comparability
  const cmp = byId('kl-compare-body');
  if (cmp) {
    cmp.replaceChildren();
    const notes = c.comparability_notes || [];
    cmp.append(el('p', '', `index_version v${m.index_version} · ${state.firstRun ? '首次建库' : `对比快照 #${m.prev_snapshot_time}`} · 已排除 ${m.excluded_models} 条无法定位模型。`));
    if (snap.quality?.cross_version) cmp.append(el('p', 'kl-warn', '跨评测版本，趋势类结论仅供参考。'));
    if (snap.quality?.monotonicity && snap.quality.monotonicity !== 'ok') {
      cmp.append(el('p', 'kl-warn', `单调性校验：${snap.quality.monotonicity}`));
    }
    for (const note of notes) cmp.append(el('p', '', String(note)));
  }
}

function modelButton(row: any): HTMLElement {
  const b = el('button', 'kl-model-link', row.name || row.sid || '模型');
  b.type = 'button';
  b.setAttribute('aria-label', `在图表定位 ${row.name || row.sid}`);
  b.dataset.sid = row.sid ?? '';
  b.addEventListener('click', () => focusModel(row.sid));
  return b;
}
function focusModel(sid: string) {
  if (!sid || !chart) return;
  const host = byId('kl-chart');
  host?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  chart.focus(sid);
}
function onChartSelect(sid: string | null) {
  for (const row of document.querySelectorAll<HTMLElement>('#kl-table-body tr')) {
    row.classList.toggle('is-selected', Boolean(sid) && row.dataset.sid === sid);
  }
}

function renderInvalid() {
  if (!snap) return;
  const total = snap.excluded.length;
  setText('kl-invalid-summary', `已排除 ${snap.meta.excluded_models} 条无法定位的模型（成本为 0 / 缺失 / 非数值），未参与对数轴绘制。`);
  setText('kl-invalid-detail-label', `查看排除清单（${total} 条）`);
  const host = byId('kl-invalid-list');
  if (host) {
    host.replaceChildren();
    for (const x of snap.excluded) {
      const row = el('div', 'kl-invalid-row');
      row.append(el('span', '', x.name || x.sid));
      row.append(el('span', '', x.provider || '其他'));
      row.append(el('span', 'kl-muted', `${x.reason || '未知原因'}${x.secondary?.length ? ` · ${x.secondary.join('/')}` : ''}`));
      host.append(row);
    }
  }
}

function renderLegend() {
  if (!snap) return;
  const host = byId('kl-vendor-legend');
  if (!host) return;
  host.replaceChildren();
  const counts = new Array(snap.providers.length).fill(0);
  for (const m of models) if (m.provider >= 0) counts[m.provider] += 1;
  const order = counts.map((n, i) => ({ n, i })).sort((a, b) => b.n - a.n);
  const all = el('button', 'kl-chip kl-chip-all', '全选');
  all.type = 'button';
  all.addEventListener('click', () => { state.vendors = null; syncVendorChips(); applyFilters(); });
  const none = el('button', 'kl-chip', '清空');
  none.type = 'button';
  none.addEventListener('click', () => { state.vendors = new Set(); syncVendorChips(); applyFilters(); });
  host.append(all, none);
  for (const { i } of order) {
    const chip = el('button', 'kl-chip kl-vendor-chip');
    chip.type = 'button';
    chip.dataset.vendor = String(i);
    const dot = el('span', `kl-dot kl-v-${i}`);
    dot.setAttribute('aria-hidden', 'true');
    chip.append(dot, el('span', '', `${providerName(i)} (${counts[i]})`));
    chip.setAttribute('aria-pressed', 'true');
    chip.addEventListener('click', () => {
      if (!state.vendors) state.vendors = new Set(order.map((o) => o.i));
      if (state.vendors.has(i)) state.vendors.delete(i); else state.vendors.add(i);
      syncVendorChips(); applyFilters();
    });
    host.append(chip);
  }
}
function syncVendorChips() {
  const filtered = !!state.vendors;
  for (const chip of document.querySelectorAll<HTMLButtonElement>('.kl-vendor-chip')) {
    const i = Number(chip.dataset.vendor);
    chip.setAttribute('aria-pressed', String(!state.vendors || state.vendors.has(i)));
    // 默认全选为中性态；只有用户显式筛选后才用强调边框，避免图例整排全橙
    chip.classList.toggle('is-filter-active', filtered && state.vendors!.has(i));
  }
}

type Column = { key: string; label: string; cls: string; value: (m: Model) => string };
const COLUMNS: Column[] = [
  { key: 'name', label: '模型', cls: 'kl-c0', value: (m) => `${m.name}${m.reasoning ? ` · ${m.reasoning}` : ''}` },
  { key: 'provider', label: '厂商', cls: 'kl-c0', value: (m) => providerName(m.provider) },
  { key: 'intel', label: '智能指数', cls: 'kl-c0 num', value: (m) => fmtNum(m.intel) },
  { key: 'cost', label: '单任务成本', cls: 'kl-c0 num', value: (m) => fmtCost(m.cost) },
  { key: 'state', label: '状态', cls: 'kl-c0', value: () => '' },
  { key: 'frontier', label: '前沿', cls: 'kl-c0', value: (m) => m.frontier ? '是' : '否' },
  { key: 'gap', label: '落后前沿', cls: 'kl-c1 num', value: (m) => `${fmtNum(m.gap)} 分` },
  { key: 'value', label: '性价比', cls: 'kl-c1 num', value: (m) => fmtRatio(m.value) },
  { key: 'kill', label: '一击斩杀', cls: 'kl-c1 num', value: (m) => String(m.kill) },
  { key: 'extraPct', label: '多付溢价', cls: 'kl-c2 num', value: (m) => fmtPct(m.extraPct) },
  { key: 'rankI', label: '智能名次', cls: 'kl-c2 num', value: (m) => m.rankI === null ? '—' : `#${m.rankI}` },
  { key: 'rankC', label: '成本名次', cls: 'kl-c2 num', value: (m) => m.rankC === null ? '—' : `#${m.rankC}` },
];

function renderTableHead() {
  const head = byId('kl-table-head');
  if (!head) return;
  head.replaceChildren();
  const tr = el('tr');
  for (const col of COLUMNS) {
    const th = el('th', col.cls);
    th.setAttribute('scope', 'col');
    th.setAttribute('aria-sort', state.sortKey === col.key
      ? (state.sortDir === 'asc' ? 'ascending' : 'descending') : 'none');
    const b = el('button', 'kl-sort', col.label);
    b.type = 'button';
    b.dataset.sort = col.key;
    b.addEventListener('click', () => {
      if (state.sortKey === col.key) state.sortDir = state.sortDir === 'asc' ? 'desc' : 'asc';
      else { state.sortKey = col.key; state.sortDir = 'desc'; }
      renderTableHead(); renderTable();
    });
    th.append(b);
    tr.append(th);
  }
  head.append(tr);
}

function filteredModels(): Model[] {
  let out = models.filter((m) => {
    if (state.vendors && !state.vendors.has(m.provider)) return false;
    if (state.license === 'open' && !m.open) return false;
    if (state.license === 'closed' && m.open) return false;
    if (state.status === 'frontier' && !m.frontier) return false;
    if (state.status === 'new' && m.state !== 'NM' && m.state !== 'FE') return false;
    if (state.status === 'fell' && m.state !== 'FX' && m.state !== 'ND') return false;
    if (state.search && !`${m.name} ${providerName(m.provider)}`.toLowerCase().includes(state.search)) return false;
    return true;
  });
  if (state.bestOnly) {
    const best = new Map<string, Model>();
    for (const m of out) {
      const cur = best.get(m.name);
      if (!cur || (m.intel ?? -1) > (cur.intel ?? -1)) best.set(m.name, m);
    }
    out = [...best.values()];
  }
  const k = state.sortKey as keyof Model;
  out.sort((a, b) => {
    let av: any = (a as any)[k]; let bv: any = (b as any)[k];
    if (k === 'name') { av = String(av); bv = String(bv); }
    if (k === 'provider') { av = providerName(a.provider); bv = providerName(b.provider); }
    if (k === 'state') { av = stateInfo(a.state, state.firstRun).label; bv = stateInfo(b.state, state.firstRun).label; }
    if (k === 'frontier') { av = a.frontier ? 1 : 0; bv = b.frontier ? 1 : 0; }
    const an = typeof av === 'number' && Number.isFinite(av);
    const bn = typeof bv === 'number' && Number.isFinite(bv);
    let r = 0;
    if (an && bn) r = (av as number) - (bv as number);
    else r = String(av ?? '').localeCompare(String(bv ?? ''), 'zh-CN');
    // frontier always first on default sort; numeric nulls sink to the bottom
    if (state.sortKey === 'name' && !an) r = String(av ?? '').localeCompare(String(bv ?? ''), 'zh-CN');
    return state.sortDir === 'asc' ? r : -r;
  });
  return out;
}

function renderTable() {
  const body = byId('kl-table-body');
  if (!body) return;
  const list = filteredModels();
  body.replaceChildren();
  setText('kl-table-count', `显示 ${list.length} / ${models.length} 个模型${state.onlyExcluded ? ` · 已排除 ${snap?.excluded.length ?? 0} 条` : ''}`);
  const rows = state.onlyExcluded ? [] : list;
  if (!rows.length) {
    const tr = el('tr');
    const td = el('td', 'kl-empty', state.onlyExcluded ? '当前筛选无已排除模型' : '当前筛选无匹配模型');
    td.setAttribute('colspan', String(COLUMNS.length));
    tr.append(td); body.append(tr);
  }
  for (const m of rows) {
    const tr = el('tr');
    tr.dataset.sid = m.sid;
    for (const col of COLUMNS) {
      const td = el('td', col.cls);
      td.dataset.label = col.label;
      if (col.key === 'state') td.append(badge(m));
      else if (col.key === 'name') {
        const b = el('button', 'kl-model-link', col.value(m));
        b.type = 'button';
        b.addEventListener('click', () => focusModel(m.sid));
        td.append(b);
      } else td.textContent = col.value(m);
      tr.append(td);
    }
    tr.addEventListener('click', () => focusModel(m.sid));
    body.append(tr);
  }
  applyVisibility(list);
}

function applyVisibility(list?: Model[]) {
  const list2 = list ?? filteredModels();
  chart?.setVisible(new Set(list2.map((m) => m.sid)));
  const total = list2.length;
  const shown = state.sampling ? Math.min(800, total) : total;
  setText('kl-density-note', total > 800 && state.sampling
    ? `已抽样显示 ${shown}/${total}（缩放下采样）· 前沿、象限内与选中点不抽样`
    : `显示 ${total} 个点`);
  const btn = byId<HTMLButtonElement>('kl-show-all');
  if (btn) btn.setAttribute('aria-pressed', String(!state.sampling));
}

function recomputeQuad() {
  if (!snap) return;
  quad = computeQuadrant(models, snap.frontier.levels, state.method, state.costThresh, state.intelThresh);
  chart?.setQuadrant(quad.rect, state.showQuad);
  setText('kl-quad-count', `${quad.count} 个模型`);
}

function wireControls() {
  const radios = document.querySelectorAll<HTMLInputElement>('[name="kl-method"]');
  radios.forEach((r) => r.addEventListener('change', () => {
    if (!r.checked) return;
    state.method = r.value as Method;
    recomputeQuad();
  }));

  byId('kl-cost-p25')?.addEventListener('click', () => setCost('p25'));
  byId('kl-cost-2')?.addEventListener('click', () => setCost('2'));
  byId<HTMLInputElement>('kl-cost-custom')?.addEventListener('input', (e) => {
    const v = Number((e.target as HTMLInputElement).value);
    if (v > 0 && Number.isFinite(v)) { state.costThresh = v; press('seg', 'custom', true); recomputeQuad(); }
  });
  byId('kl-intel-med')?.addEventListener('click', () => setIntel('median'));
  byId<HTMLInputElement>('kl-intel-custom')?.addEventListener('input', (e) => {
    const v = Number((e.target as HTMLInputElement).value);
    if (Number.isFinite(v)) { state.intelThresh = v; press('seg2', 'custom', true); recomputeQuad(); }
  });

  for (const v of ['step', 'smooth', 'linear']) {
    byId(`kl-line-${v}`)?.addEventListener('click', () => {
      state.line = v as LineStyle; chart?.setLineStyle(state.line);
      press('line', v, true);
    });
  }
  const toggles: Array<[string, keyof UIState, () => void]> = [
    ['kl-chk-frontier', 'showFrontier', () => chart?.setShow(state.showFrontier, state.showLabels)],
    ['kl-chk-labels', 'showLabels', () => chart?.setShow(state.showFrontier, state.showLabels)],
    ['kl-chk-quad', 'showQuad', () => chart?.setQuadrant(quad?.rect ?? null, state.showQuad)],
    ['kl-chk-heat', 'heat', () => chart?.setHeat(state.heat)],
  ];
  for (const [id, key, fn] of toggles) {
    byId<HTMLInputElement>(id)?.addEventListener('change', (e) => {
      (state[key] as boolean) = (e.target as HTMLInputElement).checked; fn();
    });
  }
  byId<HTMLInputElement>('kl-chk-best')?.addEventListener('change', (e) => {
    state.bestOnly = (e.target as HTMLInputElement).checked; applyFilters();
  });
  byId<HTMLInputElement>('kl-chk-excluded')?.addEventListener('change', (e) => {
    state.onlyExcluded = (e.target as HTMLInputElement).checked; renderTable();
  });
  byId('kl-show-all')?.addEventListener('click', () => {
    state.sampling = !state.sampling; chart?.setSampling(state.sampling); applyVisibility();
  });

  for (const [id, value] of [['kl-lic-all', 'all'], ['kl-lic-open', 'open'], ['kl-lic-closed', 'closed']]) {
    byId(id)?.addEventListener('click', () => {
      state.license = value as LicenseFilter; press('lic', value, true); applyFilters();
    });
  }
  for (const [id, value] of [['kl-st-all', 'all'], ['kl-st-frontier', 'frontier'], ['kl-st-new', 'new'], ['kl-st-fell', 'fell']]) {
    byId(id)?.addEventListener('click', () => {
      state.status = value as StatusFilter; press('st', value, true); applyFilters();
    });
  }
  byId<HTMLInputElement>('kl-search')?.addEventListener('input', (e) => {
    state.search = (e.target as HTMLInputElement).value.trim().toLowerCase(); applyFilters();
  });
  byId('kl-reset')?.addEventListener('click', resetControls);
}

function setCost(mode: 'p25' | '2') {
  if (!snap) return;
  state.costThresh = mode === 'p25' ? (snap.thresholds.cost_value_usd ?? 2) : 2;
  press('seg', mode, true); recomputeQuad();
}
function setIntel(mode: 'median') {
  if (!snap) return;
  state.intelThresh = snap.thresholds.intel_value ?? 50;
  press('seg2', mode, true); recomputeQuad();
}
function resetControls() {
  if (!snap) return;
  state.method = (snap.config.quadrant.method === 'anchored' ? 'anchored' : 'absolute');
  state.costThresh = snap.thresholds.cost_value_usd ?? 2;
  state.intelThresh = snap.thresholds.intel_value ?? 50;
  state.line = 'step'; state.showFrontier = true; state.showQuad = true;
  state.showLabels = false; state.bestOnly = false; state.license = 'all';
  state.status = 'all'; state.search = ''; state.onlyExcluded = false;
  state.vendors = null; state.sortKey = 'frontier'; state.sortDir = 'desc';
  state.sampling = true; state.heat = false;
  for (const r of document.querySelectorAll<HTMLInputElement>('[name="kl-method"]')) {
    r.checked = r.value === state.method;
  }
  for (const [id, key] of [['kl-chk-frontier', 'showFrontier'], ['kl-chk-quad', 'showQuad'],
    ['kl-chk-heat', 'heat']] as Array<[string, keyof UIState]>) {
    const n = byId<HTMLInputElement>(id); if (n) n.checked = state[key] as boolean;
  }
  for (const [id, key] of [['kl-chk-labels', 'showLabels'], ['kl-chk-best', 'bestOnly'],
    ['kl-chk-excluded', 'onlyExcluded']] as Array<[string, keyof UIState]>) {
    const n = byId<HTMLInputElement>(id); if (n) n.checked = state[key] as boolean;
  }
  const s = byId<HTMLInputElement>('kl-search'); if (s) s.value = '';
  press('seg', 'p25', true); press('seg2', 'median', true);
  press('line', 'step', true); press('lic', 'all', true); press('st', 'all', true);
  syncVendorChips();
  chart?.setLineStyle(state.line); chart?.setShow(true, false); chart?.setSampling(true); chart?.setHeat(false);
  recomputeQuad(); renderTableHead(); applyFilters();
}

function applyFilters() {
  renderTable();
}

function showError(message: string) {
  const bar = byId('kl-error');
  if (!bar) return;
  bar.textContent = `数据加载失败：${message}。请点击重试。`;
  bar.hidden = false;
  const retry = byId<HTMLButtonElement>('kl-retry');
  if (retry) retry.hidden = false;
}
function clearError() {
  const bar = byId('kl-error'); if (bar) { bar.hidden = true; bar.textContent = ''; }
  const retry = byId<HTMLButtonElement>('kl-retry'); if (retry) retry.hidden = true;
  const host = byId('kl-chart'); if (host) host.removeAttribute('aria-busy');
}

export function initKillLine() {
  const root = byId('kl-root');
  if (!root) return;
  boot().catch((error) => {
    showError(error instanceof Error ? error.message : String(error));
  });
  byId('kl-retry')?.addEventListener('click', () => { clearError(); boot().catch((e) => showError(String(e))); });
}

async function boot() {
  const response = await fetch(DATA_URL, { cache: 'no-store', credentials: 'omit' });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const data = await response.json() as Snapshot;
  if (!data || !Array.isArray(data.models) || !data.conclusions) throw new Error('数据不符合契约');

  snap = data;
  models = decodeModels(data);
  state = {
    method: data.config?.quadrant?.method === 'anchored' ? 'anchored' : 'absolute',
    costThresh: data.thresholds?.cost_value_usd ?? 2,
    intelThresh: data.thresholds?.intel_value ?? 50,
    line: 'step', showFrontier: true, showQuad: true, showLabels: false,
    bestOnly: false, license: 'all', status: 'all', search: '', onlyExcluded: false,
    vendors: null, sortKey: 'frontier', sortDir: 'desc', sampling: true,
    heat: false, firstRun: applyFirstRun(),
  };

  const host = byId('kl-chart');
  const canvas = byId<HTMLCanvasElement>('kl-canvas');
  if (host && canvas) {
    const tokens = readTokens(rootEl());
    chart = new KillLineChart(canvas, host, tokens,
      (text) => setText('kl-live', text), onChartSelect);
    chart.setData(data, models);
  }
  recomputeQuad();
  renderConclusion();
  renderInvalid();
  renderLegend();
  renderTableHead();
  renderTable();
  wireControls();
  press('seg', 'p25', true); press('seg2', 'median', true);
  press('line', 'step', true); press('lic', 'all', true); press('st', 'all', true);
  clearError();
}

function rootEl(): HTMLElement {
  return byId('kl-root') ?? document.documentElement;
}

void STATE;
