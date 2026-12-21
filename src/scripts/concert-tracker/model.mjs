/**
 * concert-tracker 数据模型（纯函数，无 DOM）。
 * 输入：status/history/artists 原始 JSON；输出：可渲染的规范化结构。
 * 时间口径：北京时间（UTC+8）展示；比较用 epoch ms。
 */

export const UNDISCLOSED = '未披露';
export const REFRESH_MS = 60_000;
// 采集任务 09:00 / 21:00（Asia/Shanghai），留一倍余量后视为过期。
export const STALE_MS = 24 * 60 * 60 * 1000;
export const DATA_URLS = Object.freeze({
  status: 'data/status.json',
  history: 'data/history.json',
});

const TIME_FIELDS = new Set([
  'onsale_at',
  'performance_at',
  'last_updated_at',
  'first_seen_at',
  'timestamp',
  'added_at',
]);

const FIELD_LABELS = {
  id: '标识',
  artist: '艺人',
  city: '城市',
  venue: '场地',
  platform: '平台',
  status: '状态',
  price_range: '票价',
  onsale_at: '开售',
  performance_at: '演出',
  last_updated_at: '更新',
  source_url: '来源',
  notes: '备注',
};

// 卡片展示字段顺序（与旧页语义一致，补充平台/状态/票价等关键字段）
const CARD_FIELD_ORDER = [
  'city',
  'venue',
  'platform',
  'status',
  'price_range',
  'onsale_at',
  'performance_at',
  'last_updated_at',
  'source_url',
];

const EVENT_TYPE_LABELS = {
  new: '新增',
  changed: '变更',
  failed: '失败',
  weekly: '周报',
};

export function parseTime(value) {
  if (value == null || value === '' || value === UNDISCLOSED) return null;
  const t = Date.parse(value);
  return Number.isNaN(t) ? null : t;
}

function shanghaiParts(t) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date(t));
  const m = {};
  for (const p of parts) m[p.type] = p.value;
  return m;
}

export function formatTime(value) {
  const t = parseTime(value);
  if (t === null) return UNDISCLOSED;
  const m = shanghaiParts(t);
  return `${m.year}-${m.month}-${m.day} ${m.hour}:${m.minute}`;
}

/** 短日期 MM.DD（时间轴刻度、聚光卡用）。 */
export function formatShort(value) {
  const t = parseTime(value);
  if (t === null) return '--.--';
  const m = shanghaiParts(t);
  return `${m.month}.${m.day}`;
}

export function monthKey(value) {
  const t = parseTime(value);
  if (t === null) return '';
  const m = shanghaiParts(t);
  return `${m.year}-${m.month}`;
}

export function normalizeCity(value) {
  const s = String(value ?? '').trim();
  return s || '其他';
}

export function normalizeArtist(value) {
  const s = String(value ?? '').trim();
  return s || UNDISCLOSED;
}

export function isEnded(status) {
  const s = String(status ?? '').trim();
  return s === '已结束' || s === '已取消';
}

export function eventSortMs(event) {
  // 用演出时间作为主排序键（行程视角）；缺失排最后
  const perf = parseTime(event?.performance_at);
  const onsale = parseTime(event?.onsale_at);
  if (perf !== null) return perf;
  if (onsale !== null) return onsale;
  return Infinity;
}

export function compareEvents(a, b) {
  const ta = eventSortMs(a);
  const tb = eventSortMs(b);
  if (ta !== tb) {
    if (ta === Infinity) return 1;
    if (tb === Infinity) return -1;
    return ta - tb;
  }
  const aa = normalizeArtist(a?.artist);
  const ab = normalizeArtist(b?.artist);
  if (aa !== ab) return aa.localeCompare(ab, 'zh-Hans-CN');
  const ca = normalizeCity(a?.city);
  const cb = normalizeCity(b?.city);
  return ca.localeCompare(cb, 'zh-Hans-CN');
}

export function buildEventId(event, index) {
  const artist = normalizeArtist(event?.artist);
  const city = normalizeCity(event?.city);
  const perf = String(event?.performance_at ?? '');
  const onsale = String(event?.onsale_at ?? '');
  // 稳定、可读、可用于 DOM data 属性（不含空格）
  const raw = `${artist}|${city}|${perf}|${onsale}|${index}`;
  let hash = 0;
  for (let i = 0; i < raw.length; i += 1) {
    hash = ((hash << 5) - hash + raw.charCodeAt(i)) | 0;
  }
  const suffix = Math.abs(hash).toString(36);
  return `ct-${index}-${suffix}`;
}

/**
 * 状态归一：返回纯形状类别 + 原文。
 * 颜色只给“已开售”；其余用形状（空心/斜线/虚线/实心灰）+ 文字区分。
 */
export function statusKind(status) {
  const s = String(status ?? '').trim();
  if (s.includes('开售')) return 'onsale';
  if (s.includes('售罄')) return 'soldout';
  if (s.includes('延期') || s.includes('取消')) return 'postponed';
  if (s.includes('结束')) return 'ended';
  if (s.includes('官宣')) return 'announced';
  return 'default';
}

/** 终态文案（业务规则）：演出日已过当前时刻 → 渲染为已结束。 */
export const ENDED_STATUS = '已结束';

/**
 * 状态自动流转：演出日已过 nowMs 且源状态非终态 → 派生「已结束」；
 * 已是已结束/已取消 → 按真实数据库状态保持原样；未披露时间不流转（返回 null）。
 */
export function autoEndedStatus(status, performanceMs, nowMs = Date.now()) {
  if (performanceMs === null || performanceMs >= nowMs) return null;
  if (isEnded(String(status ?? '').trim())) return null;
  return ENDED_STATUS;
}

export function normalizeEvent(raw, index, nowMs = Date.now()) {
  const e = typeof raw === 'object' && raw ? raw : {};
  const performanceMs = parseTime(e.performance_at);
  const onsaleMs = parseTime(e.onsale_at);
  const month = performanceMs !== null ? monthKey(e.performance_at) : (onsaleMs !== null ? monthKey(e.onsale_at) : '');
  const artist = normalizeArtist(e.artist);
  const city = normalizeCity(e.city);
  // 过期演出按业务规则流转为已结束（灰实心 + 含已结束筛选），不改源 JSON。
  const autoEnded = autoEndedStatus(e.status, performanceMs, nowMs);
  const status = autoEnded ?? String(e.status ?? UNDISCLOSED);
  const ended = isEnded(status);
  const hasTime = performanceMs !== null || onsaleMs !== null;

  const fields = CARD_FIELD_ORDER.map((key) => {
    const value = e[key];
    const missing = value == null || value === '';
    const display = missing
      ? UNDISCLOSED
      : (TIME_FIELDS.has(key) ? formatTime(value) : String(value));
    return {
      key,
      label: FIELD_LABELS[key] ?? key,
      value: missing ? UNDISCLOSED : value,
      display,
      isTime: TIME_FIELDS.has(key),
    };
  });

  return {
    ...e,
    ctId: buildEventId(e, index),
    index,
    artist,
    city,
    status,
    statusKind: statusKind(status),
    ended,
    hasTime,
    month,
    performanceMs,
    onsaleMs,
    performanceLabel: formatTime(e.performance_at),
    onsaleLabel: formatTime(e.onsale_at),
    performanceShort: formatShort(e.performance_at),
    onsaleShort: formatShort(e.onsale_at),
    fields,
    searchText: `${artist} ${city} ${String(e.venue ?? '')}`.toLowerCase(),
  };
}

export function normalizeStatus(payload) {
  const events = Array.isArray(payload?.events) ? payload.events : [];
  return events.map((e, i) => normalizeEvent(e, i)).sort(compareEvents);
}

export function normalizeHistory(payload) {
  const events = Array.isArray(payload?.events) ? payload.events : [];
  return events.slice().map((e) => {
    const item = typeof e === 'object' && e ? e : {};
    const t = parseTime(item.timestamp);
    return {
      ...item,
      timestampMs: t ?? Infinity,
      timestampLabel: formatTime(item.timestamp),
      eventTypeLabel: EVENT_TYPE_LABELS[item.event_type] || String(item.event_type || '未知'),
    };
  }).sort((a, b) => {
    if (a.timestampMs === b.timestampMs) return 0;
    if (a.timestampMs === Infinity) return 1;
    if (b.timestampMs === Infinity) return -1;
    return b.timestampMs - a.timestampMs;
  });
}

export function uniqueSorted(values) {
  return [...new Set(values.filter(Boolean))].sort((a, b) => a.localeCompare(b, 'zh-Hans-CN'));
}

export function buildArtistGroups(events) {
  const map = new Map();
  for (const ev of events) {
    const name = ev.artist || UNDISCLOSED;
    if (!map.has(name)) map.set(name, []);
    map.get(name).push(ev);
  }
  const groups = [...map.entries()].map(([artist, items]) => {
    const sorted = items.slice().sort(compareEvents);
    const activeCount = sorted.filter((e) => !e.ended).length;
    return { artist, items: sorted, total: sorted.length, activeCount };
  });
  groups.sort((a, b) => a.artist.localeCompare(b.artist, 'zh-Hans-CN'));
  return groups;
}

export function applyFilters(events, { artist = '', month = '', city = '', query = '', includeEnded = false } = {}) {
  const q = String(query ?? '').trim().toLowerCase();
  // 结束态不在此剔除：关闭「含已结束」只压暗（CSS .ct-lanes.dim-ended，opacity:.15），不删除（DESIGN.md §4.2/§5）。
  // includeEnded 保留为公开参数以兼容既有调用方；显示态由 UI 层 applyLaneStates() 驱动。
  void includeEnded;
  return events.filter((e) => {
    if (artist && e.artist !== artist) return false;
    if (month && e.month !== month) return false;
    if (city && e.city !== city) return false;
    if (q && !e.searchText.includes(q)) return false;
    return true;
  });
}

/**
 * 顶部聚光卡：优先“下一场开售”，否则“下一场演出”。
 * 返回 { kind, event, targetMs, title, countdownText } 或 null。
 */
export function spotlightFor(events, nowMs = Date.now()) {
  const live = events.filter((e) => !e.ended);
  const picks = [
    { kind: 'onsale', ms: (e) => e.onsaleMs },
    { kind: 'performance', ms: (e) => e.performanceMs },
  ];
  for (const pick of picks) {
    const candidates = live
      .filter((e) => pick.ms(e) !== null && pick.ms(e) >= nowMs)
      .sort((a, b) => pick.ms(a) - pick.ms(b));
    if (candidates.length > 0) {
      const e = candidates[0];
      const diff = pick.ms(e) - nowMs;
      return {
        kind: pick.kind,
        event: e,
        targetMs: pick.ms(e),
        title: pick.kind === 'onsale' ? '下一场开售' : '下一场演出',
        dateShort: formatShort(pick.kind === 'onsale' ? e.onsale_at : e.performance_at),
        countdownText: countdownText(diff),
      };
    }
  }
  return null;
}

export function countdownText(diffMs) {
  const totalMinutes = Math.max(0, Math.ceil(diffMs / 60000));
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;
  if (days > 0) return `${days} 天后`;
  if (hours > 0) return `${hours} 小时后`;
  return `${Math.max(1, minutes)} 分钟后`;
}

/* ---------------- 共享时间域（只算一次，筛选不重算，D4） ---------------- */

/** 上海时区的月初 epoch ms。 */
export function monthStartOf(t) {
  const m = shanghaiParts(t);
  return Date.parse(`${m.year}-${m.month}-01T00:00:00+08:00`);
}

/** 上海时区的月末最后一毫秒。 */
export function monthEndOf(t) {
  const m = shanghaiParts(t);
  const year = Number(m.year);
  const month = Number(m.month);
  const next = month === 12
    ? Date.parse(`${year + 1}-01-01T00:00:00+08:00`)
    : Date.parse(`${year}-${String(month + 1).padStart(2, '0')}-01T00:00:00+08:00`);
  return next - 1;
}

/**
 * 以「有演出时间的场次」建立时间域：tMin = 最早场次的月初，tMax = 最晚场次的月末。
 * 返回 { tMin, tMax, span, months, weeks }；months/weeks 只含边界 ms，x 由调用方按宽度映射。
 */
export function buildTimeDomain(events) {
  const times = events.map((e) => e?.performanceMs).filter((t) => typeof t === 'number' && Number.isFinite(t));
  if (times.length === 0) return null;
  const tMin = monthStartOf(Math.min(...times));
  const tMax = monthEndOf(Math.max(...times));

  const months = [];
  for (let cursor = tMin; cursor <= tMax;) {
    const m = shanghaiParts(cursor);
    months.push({
      key: `${m.year}-${m.month}`,
      year: m.year,
      month: m.month,
      startMs: cursor,
      endMs: monthEndOf(cursor),
    });
    cursor = monthEndOf(cursor) + 1;
  }

  // 周界：从域内第一个周一开始，每 7 天一条（上海时区）。
  const weeks = [];
  const m0 = shanghaiParts(tMin);
  const localMidnight = Date.UTC(Number(m0.year), Number(m0.month) - 1, Number(m0.day));
  const weekday = new Date(localMidnight).getUTCDay();
  const toMonday = (weekday + 6) % 7;
  let w = localMidnight + toMonday * 86400000 - 8 * 3600000;
  while (w > tMin && w < tMax) {
    weeks.push(w);
    w += 7 * 86400000;
  }

  return { tMin, tMax, span: tMax - tMin, months, weeks };
}

/** 时间 → 绘图区像素坐标（所有行、标尺、网格共用）。 */
export function xAt(domain, t, plotWidth) {
  if (!domain || typeof t !== 'number') return 0;
  return ((t - domain.tMin) / domain.span) * plotWidth;
}

/** 数据时间戳展示：上海时区 YYYY-MM-DD HH:mm。 */
export function formatStamp(value) {
  const t = parseTime(value);
  if (t === null) return '同步失败';
  const m = shanghaiParts(t);
  return `${m.year}-${m.month}-${m.day} ${m.hour}:${m.minute}`;
}

/**
 * 同步状态：success/error/stale。error 优先，其次过期；无数据不是错误。
 * 返回 { level, message, stampText }，message 为空表示状态条隐藏。
 */
export function syncState(payload, nowMs = Date.now()) {
  const stampText = payload?.updated_at ? formatStamp(payload.updated_at) : '同步失败';
  const updated = parseTime(payload?.updated_at);
  const lastError = String(payload?.last_error ?? '').trim();

  if (!payload || updated === null) {
    return { level: 'error', message: '数据同步失败或已过期：未取得有效数据时间', stampText };
  }
  if (lastError) {
    return { level: 'error', message: `数据同步失败或已过期：${lastError}`, stampText };
  }
  if (nowMs - updated > STALE_MS) {
    return { level: 'stale', message: `数据已过期（最后成功采集 ${stampText}）`, stampText };
  }
  return { level: 'success', message: '', stampText };
}

export function activeFilterSummary(filters) {
  const parts = [];
  if (filters.artist) parts.push(`艺人=${filters.artist}`);
  if (filters.month) parts.push(`月份=${filters.month}`);
  if (filters.city) parts.push(`城市=${filters.city}`);
  if (filters.query) parts.push(`搜索=${filters.query}`);
  if (filters.includeEnded) parts.push('含已结束');
  return parts.length ? parts.join(' · ') : '无（当前为全部场次）';
}
