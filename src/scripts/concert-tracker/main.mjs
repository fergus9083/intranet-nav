/**
 * concert-tracker 页面脚本（16:9 舞台 + 共享时间轴 + 艺人泳道）。
 *
 * 时间域 buildTimeDomain(state.all) 只在数据加载时算一次；筛选只增减行/点，
 * 不重算 tMin/tMax/pxPerMs（D4）。所有行/标尺/网格共用 xAt()。
 * 零内联：动态几何全部走 SVG 属性，JS 不写 style=，信息卡固定定位。
 */
import {
  DATA_URLS,
  REFRESH_MS,
  UNDISCLOSED,
  normalizeStatus,
  normalizeHistory,
  applyFilters,
  buildArtistGroups,
  uniqueSorted,
  parseTime,
  spotlightFor,
  buildTimeDomain,
  xAt as xAtRaw,
  formatStamp,
  syncState,
  activeFilterSummary,
} from './model.mjs';

const SVG_NS = 'http://www.w3.org/2000/svg';
// t_19be9f08 DESIGN §4 / HANDOFF 必做 1：x(t) 左右安全内边距 plotLeft+=8 / plotW-=16。
// 只在本页脚本层包装 xAt，model.mjs 的原始 xAt 契约不变（model-time.test.mjs 仍验 0..plotWidth）。
// 左右各缩 8px，首/末 glyph 不再越界；映射只依赖 domain 与 plotWidth，筛选前后/跨行同列仍 ≤1px。
const PLOT_PAD = 8;
const xAt = (domain, t, plotWidth) =>
  PLOT_PAD + xAtRaw(domain, t, Math.max(0, plotWidth - PLOT_PAD * 2));
const HISTORY_LIMIT = 10;
const UNDISCLOSED_LIMIT = 8;
const COLLISION_PX = 14;
const STAGGER_PX = 12;

const STATUS_ORDER = [
  ['onsale', '已开售'],
  ['announced', '已官宣'],
  ['soldout', '已售罄'],
  ['postponed', '已延期'],
  ['ended', '已结束'],
];

const state = {
  all: [],
  history: [],
  filtered: [],
  groups: [],
  domain: null,
  spot: null,
  sync: { level: 'ok', message: '', stampText: '同步失败' },
  filters: { artist: '', month: '', city: '', query: '', includeEnded: false },
  legendOn: { onsale: true, announced: true, soldout: true, postponed: true, ended: false },
  selectedArtist: '',
  plotWidth: 0,
  loaded: false,
};

let refreshTimer = null;
let loadSeq = 0;
let historyLimit = HISTORY_LIMIT;
let undisclosedLimit = UNDISCLOSED_LIMIT;
let artistSignature = '';
let hoverTimer = null;
let resizeTimer = null;

function $(id) {
  return document.getElementById(id);
}

function make(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined && text !== null) el.textContent = String(text);
  return el;
}

function svg(tag, attrs = {}) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
  return el;
}

function clear(node) {
  if (node) node.replaceChildren();
}

function pad2(n) {
  return String(n).padStart(2, '0');
}

function safeLink(target, url, label = '来源') {
  const v = String(url ?? '');
  if (/^https?:\/\//i.test(v)) {
    const a = make('a', '', label);
    a.href = v;
    a.target = '_blank';
    a.rel = 'noopener';
    target.append(a);
  } else {
    target.append(document.createTextNode(v === '' ? UNDISCLOSED : v));
  }
}

/* ---------------- 同步状态条 / 最后更新时间 ---------------- */

function setStatus(level, message) {
  const el = $('ct-error');
  if (!el) return;
  if (!message) {
    el.hidden = true;
    el.textContent = '';
    el.setAttribute('aria-expanded', 'false');
    el.setAttribute('role', 'status');
    return;
  }
  el.setAttribute('role', level === 'error' || level === 'stale' ? 'alert' : 'status');
  el.textContent = message;
  el.setAttribute('aria-expanded', 'true');
  el.hidden = false;
}

function setLastUpdate() {
  const el = $('ct-last-update');
  if (!el) return;
  const stamp = state.sync.stampText;
  el.textContent = stamp;
  if (stamp !== '同步失败' && state.sync.iso) {
    el.setAttribute('datetime', state.sync.iso);
  } else {
    el.removeAttribute('datetime');
  }
}

function fetchJson(url) {
  return fetch(url, { cache: 'no-store', credentials: 'omit' }).then((res) => {
    if (!res.ok) throw new Error(`${url} 返回 HTTP ${res.status}`);
    return res.json().catch(() => {
      throw new Error(`${url} 返回的内容不是合法 JSON`);
    });
  }, () => {
    throw new Error(`${url} 无法访问（网络错误）`);
  });
}

/* ---------------- 图例（与节点共用 .ct-glyph 类，D5） ---------------- */

function glyph(kind) {
  const el = make('span', `ct-glyph ct-glyph-${kind}`);
  el.setAttribute('aria-hidden', 'true');
  return el;
}

function legendItem(kind, label, count) {
  const btn = make('button', 'ct-legend-item');
  btn.type = 'button';
  btn.dataset.legendKind = kind;
  btn.setAttribute('aria-pressed', String(Boolean(state.legendOn[kind])));
  btn.setAttribute('aria-label', `${label}，${count} 场，点击切换显示`);
  btn.append(glyph(kind));
  btn.append(make('span', '', label));
  btn.append(make('span', 'ct-legend-count', String(count)));
  return btn;
}

function renderLegend() {
  const host = $('ct-legend');
  if (!host) return;
  clear(host);
  const counts = { onsale: 0, announced: 0, soldout: 0, postponed: 0, ended: 0, default: 0 };
  const unavailable = Boolean(state.sync.unavailable);
  const source = !state.loaded || unavailable ? [] : state.all;
  for (const ev of source) {
    const k = counts[ev.statusKind] === undefined ? 'default' : ev.statusKind;
    counts[k] += 1;
  }
  for (const [kind, label] of STATUS_ORDER) host.append(legendItem(kind, label, counts[kind]));
  syncLegendControls();
}

function syncLegendControls() {
  for (const btn of document.querySelectorAll('[data-legend-kind]')) {
    const kind = btn.getAttribute('data-legend-kind') || '';
    btn.setAttribute('aria-pressed', String(Boolean(state.legendOn[kind])));
  }
}

function applyLaneStates() {
  const host = $('ct-lanes');
  if (!host) return;
  for (const [kind] of STATUS_ORDER) host.classList.toggle(`dim-${kind}`, !state.legendOn[kind]);
  // 「含已结束」关闭时结束点压暗而非删除（§4.2/§5）：以复选框为准，图例开关与之同步。
  host.classList.toggle('dim-ended', !state.filters.includeEnded);
  host.classList.toggle('has-selection', Boolean(state.selectedArtist));
  for (const lane of host.querySelectorAll('.ct-lane')) {
    lane.classList.toggle('is-selected', lane.getAttribute('data-artist') === state.selectedArtist);
  }
}

/* ---------------- 聚光卡（#ct-spotlight / #ct-countdown） ---------------- */

function renderSpotlight() {
  const host = $('ct-spotlight');
  if (!host) return;
  const spot = state.spot;
  clear(host);
  host.hidden = !spot;
  if (!spot) return;

  const e = spot.event;
  const head = make('p', 'ct-spot-eyebrow');
  head.append(make('span', 'ct-spot-kind', spot.title));
  head.append(make('span', 'ct-spot-sep', '/'));
  head.append(make('span', 'ct-spot-artist', e.artist));

  const main = make('p', 'ct-spot-line');
  main.append(make('span', 'ct-spot-date', spot.dateShort));
  main.append(make('span', 'ct-spot-city', e.city || UNDISCLOSED));
  const count = make('span', '', spot.countdownText);
  count.id = 'ct-countdown';
  main.append(count);

  const meta = make('p', 'ct-spot-meta');
  meta.append(make('span', '', e.venue || UNDISCLOSED));
  if (spot.kind === 'performance' && e.onsaleMs !== null) {
    meta.append(make('span', 'ct-spot-sep', '/'));
    meta.append(make('span', '', `开售 ${e.onsaleLabel}`));
  }

  host.append(head, main, meta);
}

/* ---------------- 筛选：一套状态，桌面索引 + 移动 chips ---------------- */

function artistCounts(events) {
  const map = new Map();
  for (const e of events) map.set(e.artist, (map.get(e.artist) || 0) + 1);
  return map;
}

function setArtist(artist) {
  state.filters.artist = state.filters.artist === artist ? '' : artist;
  state.selectedArtist = state.filters.artist;
  syncArtistControls();
  renderAll();
}

function syncArtistControls() {
  for (const btn of document.querySelectorAll('[data-artist-chip]')) {
    const name = btn.getAttribute('data-artist-chip') || '';
    const active = state.filters.artist === name;
    btn.setAttribute('aria-pressed', String(active));
    btn.classList.toggle('is-active', active);
  }
}

function renderArtistFilter(events) {
  const counts = artistCounts(events);
  const names = [...counts.keys()].sort((a, b) => a.localeCompare(b, 'zh-Hans-CN'));
  const signature = names.map((n) => `${n}:${counts.get(n)}`).join('|') + `#${events.length}`;
  if (signature === artistSignature) {
    syncArtistControls();
    return;
  }
  artistSignature = signature;

  const index = $('ct-artist-index');
  if (index) {
    clear(index);
    const all = make('button', 'ct-index-item ct-index-all');
    all.type = 'button';
    all.dataset.artistChip = '';
    all.append(make('span', 'ct-index-num', '--'));
    all.append(make('span', 'ct-index-name', '全部艺人'));
    all.append(make('span', 'ct-index-count', String(events.length)));
    index.append(all);
    names.forEach((name, i) => {
      const btn = make('button', 'ct-index-item');
      btn.type = 'button';
      btn.dataset.artistChip = name;
      btn.append(make('span', 'ct-index-num', pad2(i + 1)));
      btn.append(make('span', 'ct-index-name', name));
      btn.append(make('span', 'ct-index-count', String(counts.get(name))));
      index.append(btn);
    });
  }

  const chips = $('ct-artist-chips');
  if (chips) {
    clear(chips);
    const all = make('button', 'ct-chip');
    all.type = 'button';
    all.dataset.artistChip = '';
    all.textContent = `全部 ${events.length}`;
    chips.append(all);
    for (const name of names) {
      const btn = make('button', 'ct-chip');
      btn.type = 'button';
      btn.dataset.artistChip = name;
      btn.textContent = `${name} ${counts.get(name)}`;
      chips.append(btn);
    }
  }

  syncArtistControls();
}

function updateSelects() {
  const monthSel = $('ct-month');
  const citySel = $('ct-region');
  if (monthSel) {
    const months = uniqueSorted(state.all.map((e) => e.month));
    refillSelect(monthSel, months, state.filters.month);
    state.filters.month = monthSel.value;
  }
  if (citySel) {
    const cities = uniqueSorted(state.all.map((e) => e.city));
    refillSelect(citySel, cities, state.filters.city);
    state.filters.city = citySel.value;
  }
}

function refillSelect(select, values, current) {
  const prev = current ?? select.value;
  clear(select);
  const all = make('option', '', '全部');
  all.value = '';
  select.append(all);
  for (const v of values) {
    const opt = make('option', '', v);
    opt.value = v;
    select.append(opt);
  }
  select.value = values.includes(prev) ? prev : '';
}

/* ---------------- 信息卡（固定定位，无内联样式） ---------------- */

function hoverField(dl, key, value) {
  dl.append(make('dt', '', key));
  dl.append(make('dd', '', value));
}

function showEventHover(ev) {
  const host = $('ct-hovercard');
  if (!host) return;
  clearTimeout(hoverTimer);
  clear(host);

  host.append(make('p', 'ct-hover-title', `${ev.artist} · ${ev.city || UNDISCLOSED}`));
  const dl = make('dl', 'ct-hover-fields');
  hoverField(dl, '艺人', ev.artist);
  hoverField(dl, '城市', ev.city || UNDISCLOSED);
  hoverField(dl, '开售', ev.onsaleMs !== null ? ev.onsaleLabel : UNDISCLOSED);
  hoverField(dl, '演出', ev.performanceMs !== null ? ev.performanceLabel : UNDISCLOSED);
  const statusCell = make('dd', 'ct-hover-status');
  statusCell.append(glyph(ev.statusKind));
  statusCell.append(document.createTextNode(ev.status || UNDISCLOSED));
  dl.append(make('dt', '', '状态'), statusCell);
  host.append(dl);
  host.hidden = false;
}

function showClusterHover(members) {
  const host = $('ct-hovercard');
  if (!host) return;
  clearTimeout(hoverTimer);
  clear(host);
  host.append(make('p', 'ct-hover-title', `聚簇 · ${members.length} 场`));
  const list = make('ul', 'ct-empty-list');
  for (const ev of members) {
    list.append(make('li', '', `${ev.artist} · ${ev.city || UNDISCLOSED} · ${ev.performanceShort} · ${ev.status}`));
  }
  host.append(list);
  host.hidden = false;
}

function hideHover() {
  clearTimeout(hoverTimer);
  hoverTimer = setTimeout(() => {
    const host = $('ct-hovercard');
    if (host) host.hidden = true;
  }, 80);
}

function closeHoverNow() {
  clearTimeout(hoverTimer);
  const host = $('ct-hovercard');
  if (host) host.hidden = true;
}

/* ---------------- 共享标尺与全高网格 ---------------- */

function plotWidthNow() {
  const el = $('ct-ruler');
  const w = Math.round(el?.clientWidth || 0);
  return w > 0 ? w : 1000;
}

function renderRuler() {
  const host = $('ct-ruler');
  const domain = state.domain;
  if (!host || !domain) return;
  const plotW = state.plotWidth;
  const h = cssPx('--ct-ruler-h', 48);
  clear(host);

  const root = svg('svg', {
    class: 'ct-ruler-svg',
    viewBox: `0 0 ${plotW} ${h}`,
    width: plotW,
    height: h,
    'aria-hidden': 'true',
    focusable: 'false',
    preserveAspectRatio: 'none',
  });

  root.append(svg('line', { x1: 0, y1: h - 1, x2: plotW, y2: h - 1, class: 'ct-baseline' }));

  domain.months.forEach((mo, i) => {
    const x = xAt(domain, mo.startMs, plotW);
    const isYear = mo.month === '01';
    root.append(svg('line', {
      x1: x, y1: h - 10, x2: x, y2: h - 1,
      class: isYear ? 'ct-tick-year' : 'ct-tick-line',
    }));

    const slotW = ((mo.endMs - mo.startMs) / domain.span) * plotW;
    let label = `${mo.year}.${pad2(mo.month)}`;
    if (slotW < 96) label = pad2(mo.month);
    if (slotW < 64 && i % 2 === 1) label = '';
    if (label) {
      const text = svg('text', {
        x: x + slotW / 2, y: h - 14,
        class: isYear ? 'is-year-start' : 'ct-label',
        'text-anchor': 'middle',
      });
      text.textContent = label;
      root.append(text);
    }
  });

  for (const w of domain.weeks) {
    const x = xAt(domain, w, plotW);
    root.append(svg('line', { x1: x, y1: h - 5, x2: x, y2: h - 1, class: 'ct-tick-week' }));
  }

  root.append(svg('line', { x1: 0.5, y1: h - 16, x2: 0.5, y2: h - 1, class: 'ct-cap' }));
  root.append(svg('line', { x1: plotW - 0.5, y1: h - 16, x2: plotW - 0.5, y2: h - 1, class: 'ct-cap' }));
  for (const [x, label, anchor] of [[4, '起', 'start'], [plotW - 4, '止', 'end']]) {
    const t = svg('text', { x, y: 11, class: 'ct-cap-label', 'text-anchor': anchor });
    t.textContent = label;
    root.append(t);
  }

  const now = Date.now();
  if (now >= domain.tMin && now <= domain.tMax) {
    const x = xAt(domain, now, plotW);
    root.append(svg('line', { x1: x, y1: 0, x2: x, y2: h - 1, class: 'ct-today-line' }));
    const t = svg('text', { x: x + 4, y: 11, class: 'ct-today-label', 'text-anchor': 'start' });
    t.textContent = '今日 TODAY';
    root.append(t);
  }

  if (state.spot && state.spot.targetMs >= domain.tMin && state.spot.targetMs <= domain.tMax) {
    const x = xAt(domain, state.spot.targetMs, plotW);
    root.append(svg('line', { x1: x, y1: h - 8, x2: x, y2: h - 1, class: 'ct-next-line' }));
    const t = svg('text', { x, y: 24, class: 'ct-next-label', 'text-anchor': 'middle' });
    t.textContent = '下一场';
    root.append(t);
  }

  const dir = svg('text', { x: plotW - 4, y: h - 17, class: 'ct-direction', 'text-anchor': 'end' });
  dir.textContent = '时间 →';
  root.append(dir);

  host.append(root);
}

function renderGrid() {
  const host = $('ct-grid');
  const domain = state.domain;
  if (!host || !domain) return;
  const plotW = state.plotWidth;
  const wrap = document.querySelector('.ct-lanes-wrap');
  const h = Math.max(220, Math.round(wrap?.clientHeight || 0));
  clear(host);

  const root = svg('svg', {
    viewBox: `0 0 ${plotW} ${h}`,
    width: plotW,
    height: h,
    'aria-hidden': 'true',
    focusable: 'false',
    preserveAspectRatio: 'none',
  });

  domain.months.forEach((mo) => {
    const x = xAt(domain, mo.startMs, plotW);
    root.append(svg('line', {
      x1: x, y1: 0, x2: x, y2: h,
      class: mo.month === '01' ? 'ct-grid-year' : 'ct-grid-month',
    }));
  });
  for (const w of domain.weeks) {
    const x = xAt(domain, w, plotW);
    root.append(svg('line', { x1: x, y1: 0, x2: x, y2: h, class: 'ct-grid-week' }));
  }
  root.append(svg('line', { x1: 0.5, y1: 0, x2: 0.5, y2: h, class: 'ct-grid-cap' }));
  root.append(svg('line', { x1: plotW - 0.5, y1: 0, x2: plotW - 0.5, y2: h, class: 'ct-grid-cap' }));

  const now = Date.now();
  if (now >= domain.tMin && now <= domain.tMax) {
    const x = xAt(domain, now, plotW);
    root.append(svg('line', { x1: x, y1: 0, x2: x, y2: h, class: 'ct-grid-today' }));
  }
  if (state.spot && state.spot.targetMs >= domain.tMin && state.spot.targetMs <= domain.tMax) {
    const x = xAt(domain, state.spot.targetMs, plotW);
    root.append(svg('line', { x1: x, y1: 0, x2: x, y2: h, class: 'ct-grid-next' }));
  }
  host.append(root);
}

/* ---------------- 泳道行与方块点 ---------------- */

/** 同月密集：仅纵向错位或聚簇，x 永远为真实时间（§4.3）。 */
function layoutPoints(items) {
  const domain = state.domain;
  const pts = items
    .filter((ev) => ev.performanceMs !== null && ev.performanceMs >= domain.tMin && ev.performanceMs <= domain.tMax)
    .map((ev) => ({ ev, x: xAt(domain, ev.performanceMs, state.plotWidth) }))
    .sort((a, b) => a.x - b.x);

  const out = [];
  let i = 0;
  while (i < pts.length) {
    let j = i + 1;
    // 相邻链判定（§4.3）：与「前一个点」比较，而非簇首点。间距逐段 <14px 的点串成一条碰撞链，
    // 链长 >2 时按质心聚为 ×N 簇；4 连点（8.6px 间距）不再被误拆成两对纵向错位。
    while (j < pts.length && pts[j].x - pts[j - 1].x < COLLISION_PX) j += 1;
    const run = pts.slice(i, j);
    if (run.length === 1) {
      out.push({ ...run[0], offset: 0 });
    } else if (run.length === 2) {
      out.push({ ...run[0], offset: -1 }, { ...run[1], offset: 1 });
    } else {
      out.push({
        x: run.reduce((sum, p) => sum + p.x, 0) / run.length,
        offset: 0,
        members: run.map((p) => p.ev),
      });
    }
    i = j;
  }
  return out;
}

function bindPoint(hit, payload) {
  hit.addEventListener('mouseenter', () => {
    if (payload.members) showClusterHover(payload.members);
    else showEventHover(payload.ev);
  });
  hit.addEventListener('mouseleave', hideHover);
  hit.addEventListener('focus', () => {
    if (payload.members) showClusterHover(payload.members);
    else showEventHover(payload.ev);
  });
  hit.addEventListener('blur', hideHover);
}

function buildPoint(item, laneH) {
  const g = svg('g', { class: 'ct-glyph' });
  const cy = laneH / 2;
  const top = cy - 5 + item.offset * STAGGER_PX;
  const x = item.x;
  const isSpot = !item.members && state.spot && item.ev.ctId === state.spot.event.ctId;

  if (item.members) {
    const dominant = item.members.reduce((acc, ev) => {
      acc[ev.statusKind] = (acc[ev.statusKind] || 0) + 1;
      return acc;
    }, {});
    const kind = Object.keys(dominant).sort((a, b) => dominant[b] - dominant[a])[0] || 'default';
    g.classList.add(`ct-glyph-${kind}`);
    g.append(svg('rect', { class: 'ct-cluster-box', x: x - 13, y: cy - 9, width: 26, height: 18, rx: 2 }));
    const label = svg('text', { class: 'ct-cluster-text', x, y: cy + 4 });
    label.textContent = `×${item.members.length}`;
    g.append(label);
    const hit = svg('rect', {
      class: 'ct-glyph-hit', x: x - 22, y: cy - 22, width: 44, height: 44,
      tabindex: '0', role: 'button',
      'aria-label': `聚簇 ${item.members.length} 场，${item.members.map((e) => `${e.artist} ${e.city}`).join('，')}`,
    });
    bindPoint(hit, item);
    g.append(hit);
    return g;
  }

  const ev = item.ev;
  g.classList.add(`ct-glyph-${ev.statusKind}`);
  g.append(svg('rect', { class: 'ct-glyph-box', x: x - 5, y: top, width: 10, height: 10, rx: 2 }));
  if (ev.statusKind === 'soldout') {
    g.append(svg('line', { class: 'ct-glyph-slash', x1: x - 5, y1: top + 10, x2: x + 5, y2: top }));
  }
  if (isSpot) {
    g.append(svg('rect', { class: 'ct-glyph-ring', x: x - 8, y: top - 3, width: 16, height: 16, rx: 3 }));
    const flag = svg('text', {
      class: 'ct-next-flag ct-next-flag-breathe',
      x, y: Math.max(10, top - 8), 'text-anchor': 'middle',
    });
    flag.textContent = '下一场';
    g.append(flag);
  }

  const hit = svg('rect', {
    class: 'ct-glyph-hit', x: x - 22, y: cy - 22, width: 44, height: 44,
    tabindex: '0', role: 'button',
    'aria-label': `${ev.artist}，${ev.city || UNDISCLOSED}，演出 ${ev.performanceLabel}，开售 ${ev.onsaleMs !== null ? ev.onsaleLabel : UNDISCLOSED}，${ev.status}`,
  });
  bindPoint(hit, { ev });
  g.append(hit);
  return g;
}

function buildLane(group, i, laneH) {
  const lane = make('section', 'ct-lane');
  lane.dataset.artist = group.artist;
  lane.id = `ct-lane-${i + 1}`;

  const label = make('button', 'ct-lane-label');
  label.type = 'button';
  label.setAttribute('aria-pressed', 'false');
  label.setAttribute('aria-label', `选中艺人 ${group.artist}，共 ${group.total} 场`);
  label.append(make('span', 'ct-lane-num', pad2(i + 1)));
  label.append(make('span', 'ct-lane-name', group.artist));
  label.append(make('span', 'ct-lane-count', `· ${group.total}`));
  label.addEventListener('click', () => {
    state.selectedArtist = state.selectedArtist === group.artist ? '' : group.artist;
    applyLaneStates();
  });
  lane.append(label);

  const plot = make('div', 'ct-lane-plot');
  const root = svg('svg', {
    viewBox: `0 0 ${state.plotWidth} ${laneH}`,
    width: state.plotWidth,
    height: laneH,
    preserveAspectRatio: 'none',
  });
  const points = layoutPoints(group.items);
  for (const item of points) root.append(buildPoint(item, laneH));
  plot.append(root);
  lane.append(plot);
  return lane;
}

function laneHeightNow() {
  return cssPx('--ct-lane-h', 52);
}

function cssPx(name, fallback) {
  const page = document.querySelector('.ct-page');
  const value = page ? parseFloat(getComputedStyle(page).getPropertyValue(name)) : NaN;
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

function renderLanes(groups) {
  const host = $('ct-lanes');
  if (!host) return;
  clear(host);
  const unavailable = Boolean(state.sync.unavailable);
  if (groups.length === 0 || unavailable) {
    host.hidden = true;
    return;
  }
  const laneH = laneHeightNow() || 52;
  for (let i = 0; i < groups.length; i += 1) host.append(buildLane(groups[i], i, laneH));
  host.hidden = false;
  applyLaneStates();
}

/* ---------------- 未披露 / 变更流水 ---------------- */

function statusTag(ev) {
  const wrap = make('span', 'ct-status');
  wrap.append(glyph(ev.statusKind));
  wrap.append(make('span', '', ev.status || UNDISCLOSED));
  return wrap;
}

function renderUndisclosed(events) {
  const host = $('ct-undisclosed');
  if (!host) return;
  clear(host);
  const items = events.filter((e) => e.onsaleMs === null || e.performanceMs === null);
  const count = $('ct-undisclosed-count');
  if (count) count.textContent = String(items.length);
  const more = $('ct-undisclosed-more');
  if (items.length === 0) {
    host.append(make('li', 'ct-empty', '暂无未披露场次'));
    if (more) more.hidden = true;
    return;
  }
  for (const ev of items.slice(0, undisclosedLimit)) {
    const li = make('li', 'ct-undisclosed-item');
    li.append(make('span', 'ct-un-artist', ev.artist || UNDISCLOSED));
    li.append(make('span', 'ct-un-city', ev.city || UNDISCLOSED));
    li.append(statusTag(ev));
    const missing = [];
    if (ev.onsaleMs === null) missing.push('开售');
    if (ev.performanceMs === null) missing.push('演出');
    li.append(make('span', 'ct-un-note', `${missing.join(' / ')}时间未披露`));
    host.append(li);
  }
  if (more) {
    more.hidden = items.length <= undisclosedLimit;
    more.textContent = `展开其余 ${items.length - undisclosedLimit} 条`;
  }
}

function renderHistory() {
  const host = $('ct-changelog');
  if (!host) return;
  clear(host);
  if (state.history.length === 0) {
    host.append(make('p', 'ct-empty', '暂无记录'));
    return;
  }
  for (const ev of state.history.slice(0, historyLimit)) {
    const row = make('article', 'ct-history-item');
    const head = make('div', 'ct-history-head');
    head.append(make('span', 'ct-history-time', ev.timestampLabel || UNDISCLOSED));
    head.append(make('span', `ct-history-type ct-history-type-${String(ev.event_type || '')}`, ev.eventTypeLabel || UNDISCLOSED));
    head.append(make('span', 'ct-history-key', ev.key || UNDISCLOSED));
    row.append(head);
    if (ev.note) row.append(make('p', 'ct-history-note', ev.note));
    const meta = make('p', 'ct-history-meta');
    meta.append(make('span', '', `推送：${ev.push_status || UNDISCLOSED}`));
    if (ev.source_url) {
      meta.append(make('span', 'ct-history-sep', '/'));
      safeLink(meta, ev.source_url);
    }
    row.append(meta);
    host.append(row);
  }
  const more = $('ct-history-more');
  if (more) {
    more.hidden = state.history.length <= historyLimit;
    more.textContent = `展开更多（${state.history.length - historyLimit}）`;
  }
}

/* ---------------- 占位态 ---------------- */

function resetButton() {
  const btn = make('button', 'ct-empty-reset', '重置筛选');
  btn.type = 'button';
  btn.setAttribute('aria-label', '重置全部筛选条件');
  btn.addEventListener('click', resetFilters);
  return btn;
}

function renderPlaceholders(groups) {
  const cards = $('ct-cards');
  if (!cards) return;
  clear(cards);

  const unavailable = Boolean(state.sync.unavailable);
  const noData = state.loaded && state.all.length === 0;
  const noMatch = state.loaded && !noData && state.groups.length === 0 && !unavailable;
  if (!unavailable && !noData && !noMatch) {
    cards.hidden = true;
    return;
  }

  cards.hidden = false;
  const box = make('div', 'ct-empty-card');
  if (unavailable) {
    box.append(make('h3', 'ct-empty-title', '数据暂不可用'));
    box.append(make('p', 'ct-empty-desc', `不将陈旧数据伪装为最新。最后成功采集：${state.sync.stampText}`));
    box.setAttribute('role', 'alert');
  } else if (noData) {
    box.append(make('h3', 'ct-empty-title', '暂无场次数据'));
    box.append(make('p', 'ct-empty-desc', '同步正常，当前无场次；标尺与网格保留当前月范围。'));
    box.setAttribute('role', 'status');
  } else {
    box.append(make('h3', 'ct-empty-title', '没有匹配的场次'));
    box.append(make('p', 'ct-empty-desc', `当前生效筛选：${activeFilterSummary(state.filters)}。时间域与刻度未改变。`));
    box.append(resetButton());
    box.setAttribute('role', 'status');
  }
  cards.append(box);
}

/* ---------------- 渲染总入口 ---------------- */

function renderAll() {
  const plotW = plotWidthNow();
  state.plotWidth = plotW;

  const filtered = applyFilters(state.all, state.filters);
  state.filtered = filtered;
  state.groups = buildArtistGroups(filtered);

  renderLegend();
  renderSpotlight();
  renderLanes(state.groups);
  renderRuler();
  renderGrid();
  renderPlaceholders(state.groups);
  renderUndisclosed(filtered);
  renderHistory();

  const summary = $('ct-summary');
  if (summary) summary.textContent = `${filtered.length} 场 · ${state.groups.length} 位艺人`;
  const counter = $('ct-timeline-count');
  if (counter) counter.textContent = `${filtered.length} 场 / ${state.groups.length} 行`;

  // 状态优先级：同步错误/过期 > 无数据 > 无匹配 > 正常。
  const unavailable = Boolean(state.sync.unavailable);
  const noData = state.loaded && state.all.length === 0;
  const noMatch = state.loaded && !noData && !unavailable && state.groups.length === 0;
  if (state.sync.message) setStatus(state.sync.level, state.sync.message);
  else if (noData) setStatus('status', '暂无场次数据（同步正常）');
  else if (noMatch) setStatus('status', `没有匹配的场次：${activeFilterSummary(state.filters)}`);
  else setStatus('status', '');

  setLastUpdate();
}

function readFiltersFromDom() {
  state.filters.month = $('ct-month')?.value || '';
  state.filters.city = $('ct-region')?.value || '';
  state.filters.query = $('ct-query')?.value || '';
  state.filters.includeEnded = Boolean($('ct-past')?.checked);
  // 「含已结束」与图例「已结束」chip 互为同一显示的两种入口，保持同步（§5）。
  state.legendOn.ended = state.filters.includeEnded;
}

function resetFilters() {
  state.filters = { artist: '', month: '', city: '', query: '', includeEnded: false };
  state.selectedArtist = '';
  if ($('ct-month')) $('ct-month').value = '';
  if ($('ct-region')) $('ct-region').value = '';
  if ($('ct-query')) $('ct-query').value = '';
  if ($('ct-past')) $('ct-past').checked = false;
  syncArtistControls();
  closeHoverNow();
  renderAll();
}

function bindControls() {
  const onChange = () => {
    readFiltersFromDom();
    state.selectedArtist = state.filters.artist;
    closeHoverNow();
    renderAll();
  };

  $('ct-month')?.addEventListener('change', onChange);
  $('ct-region')?.addEventListener('change', onChange);
  $('ct-past')?.addEventListener('change', onChange);

  let qTimer = null;
  $('ct-query')?.addEventListener('input', () => {
    clearTimeout(qTimer);
    qTimer = setTimeout(onChange, 150);
  });

  document.addEventListener('click', (e) => {
    const chip = e.target.closest('[data-artist-chip]');
    if (chip) {
      setArtist(chip.getAttribute('data-artist-chip') || '');
      return;
    }
    const legend = e.target.closest('[data-legend-kind]');
    if (legend) {
      const kind = legend.getAttribute('data-legend-kind') || '';
      state.legendOn[kind] = !state.legendOn[kind];
      if (kind === 'ended') {
        // 图例「已结束」与「含已结束」复选框同源联动（§5），两处入口状态一致。
        state.filters.includeEnded = state.legendOn.ended;
        if ($('ct-past')) $('ct-past').checked = state.legendOn.ended;
      }
      syncLegendControls();
      applyLaneStates();
    }
  });

  $('ct-chips-toggle')?.addEventListener('click', (e) => {
    const btn = e.currentTarget;
    const chips = $('ct-artist-chips');
    if (!chips) return;
    const open = btn.getAttribute('aria-expanded') === 'true';
    btn.setAttribute('aria-expanded', String(!open));
    chips.hidden = open;
    btn.textContent = open ? '筛选' : '收起';
  });

  $('ct-history-more')?.addEventListener('click', () => {
    historyLimit += 20;
    renderHistory();
  });

  $('ct-undisclosed-more')?.addEventListener('click', () => {
    undisclosedLimit += 12;
    renderUndisclosed(state.filtered);
  });

  $('ct-reset')?.addEventListener('click', resetFilters);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeHoverNow();
  });

  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      const w = plotWidthNow();
      if (w !== state.plotWidth) renderAll();
    }, 150);
  });
}

async function loadAll() {
  const seq = ++loadSeq;
  const errors = [];

  const [statusRes, historyRes] = await Promise.allSettled([
    fetchJson(DATA_URLS.status),
    fetchJson(DATA_URLS.history),
  ]);

  if (seq !== loadSeq) return;

  let statusPayload = null;
  if (statusRes.status === 'fulfilled') {
    statusPayload = statusRes.value;
    state.all = normalizeStatus(statusPayload);
  } else {
    errors.push(statusRes.reason?.message || String(statusRes.reason));
    state.all = [];
  }

  if (historyRes.status === 'fulfilled') {
    state.history = normalizeHistory(historyRes.value);
  } else {
    errors.push(historyRes.reason?.message || String(historyRes.reason));
  }

  state.loaded = true;
  state.sync = syncState(statusPayload);
  state.sync.iso = statusPayload?.updated_at || '';
  state.sync.unavailable = state.sync.level === 'error' || state.sync.level === 'stale';
  if (errors.length > 0) {
    state.sync = {
      level: 'error',
      message: `数据同步失败或已过期：${errors.join('；')}`,
      stampText: state.sync.stampText,
      iso: state.sync.iso,
      // 只有主数据(status)失败才挡住泳道；history 失败仅报错，不隐藏场次。
      unavailable: statusRes.status !== 'fulfilled',
    };
  }

  // 时间域只在这里算一次；此后所有筛选复用同一 domain。
  // 无数据也保留「当前月」空域，标尺与空网格不塌缩（§7）。
  state.domain = buildTimeDomain(state.all)
    || buildTimeDomain([{ performanceMs: Date.now() }]);
  const unavailable = Boolean(state.sync.unavailable);
  state.spot = unavailable ? null : spotlightFor(state.all);

  updateSelects();
  renderArtistFilter(state.all);
  renderAll();
}

function start() {
  bindControls();
  readFiltersFromDom();
  renderLegend();
  loadAll();
  refreshTimer = window.setInterval(loadAll, REFRESH_MS);

  window.addEventListener('pagehide', () => {
    if (refreshTimer) {
      clearInterval(refreshTimer);
      refreshTimer = null;
    }
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      loadAll();
      if (!refreshTimer) refreshTimer = window.setInterval(loadAll, REFRESH_MS);
    } else if (refreshTimer) {
      clearInterval(refreshTimer);
      refreshTimer = null;
    }
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', start, { once: true });
} else {
  start();
}
