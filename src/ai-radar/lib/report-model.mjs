// AI 格局雷达展示层的纯渲染模型：把阶段 3 指标（metrics.json）与
// 阶段 4 报告（report.json）投影成页面可直接渲染的视图数据。
//
// 约束：
// - 纯函数、无 DOM、无网络、无副作用；缺失字段一律返回「无法判断」，不补 0、不外推。
// - 只读入参，绝不改写上游 JSON。
// - 所有数字保留上游原始值；格式化只发生在展示边界（fmt* 函数）。

export const CANNOT = '无法判断';

/** 是否为有限数字（排除 null / NaN / Infinity / 数字字符串）。 */
export function isNum(v) {
  return typeof v === 'number' && Number.isFinite(v);
}

/** 有限数字原样返回，否则返回 fallback。 */
export function numOr(v, fallback = null) {
  return isNum(v) ? v : fallback;
}

export function clamp(v, min, max) {
  if (!isNum(v)) return min;
  return Math.min(max, Math.max(min, v));
}

/** 1 位小数格式化；整数不带小数点。非数字 → 无法判断。 */
export function fmtNum(v, digits = 1) {
  if (!isNum(v)) return CANNOT;
  return Number.isInteger(v) ? String(v) : v.toFixed(digits);
}

/** 固定小数位（价格等小数值）。 */
export function fmtFixed(v, digits = 2) {
  if (!isNum(v)) return CANNOT;
  return v.toFixed(digits);
}

/** ISO 时间 → UTC+8 本地展示；缺失/非法 → 无法判断。 */
export function fmtUtc8(iso) {
  if (typeof iso !== 'string' || iso.trim() === '') return CANNOT;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return CANNOT;
  const shifted = new Date(d.getTime() + 8 * 3600 * 1000).toISOString();
  return `${shifted.slice(0, 10)} ${shifted.slice(11, 16)} UTC+8`;
}

/** 取某个指标的完整条目（含 value / sufficiency / data_basis 等）。 */
export function metricEntry(metrics, moduleKey, name) {
  const m = metrics?.modules?.[moduleKey]?.metrics?.[name];
  return m && typeof m === 'object' ? m : null;
}

/** 取某个指标的 value；不存在时返回 null。 */
export function metricValue(metrics, moduleKey, name) {
  const m = metricEntry(metrics, moduleKey, name);
  return m && Object.prototype.hasOwnProperty.call(m, 'value') ? m.value : null;
}

export function moduleSections(metrics) {
  const modules = metrics?.modules;
  if (!modules || typeof modules !== 'object') return [];
  return ['A', 'B', 'C', 'D', 'E']
    .filter((k) => modules[k])
    .map((k) => ({
      key: k,
      title: modules[k].title ?? k,
      sufficiency: modules[k].sufficiency ?? CANNOT,
      caveats: Array.isArray(modules[k].caveats) ? modules[k].caveats : [],
    }));
}

// ---------------------------------------------------------------- A 竞争格局

export function landscapeOverview(metrics) {
  const v = metricValue(metrics, 'A', 'landscape_overview');
  return v && typeof v === 'object' ? v : {};
}

export function capabilityGap(metrics) {
  const v = metricValue(metrics, 'A', 'capability_gap');
  return v && typeof v === 'object' ? v : {};
}

export function headRankChanges(metrics) {
  const v = metricValue(metrics, 'A', 'head_rank_changes');
  return Array.isArray(v) ? v : [];
}

/**
 * 厂商能力行：按 II 最大值降序（同分看中位数）。
 * 只保留有 max_ii 的厂商，避免用模型数量替代能力。
 */
export function vendorRows(metrics, limit = 8) {
  const rows = metricValue(metrics, 'A', 'vendor_capability');
  if (!Array.isArray(rows)) return [];
  return rows
    .map((r) => ({
      creator: typeof r?.creator === 'string' && r.creator ? r.creator : '未核验',
      max: numOr(r?.max_ii),
      median: numOr(r?.median_ii),
      n: numOr(r?.n_scored, 0),
      top: typeof r?.top_model === 'string' ? r.top_model : '',
    }))
    .filter((r) => r.max !== null)
    .sort((a, b) => b.max - a.max || (b.median ?? -1) - (a.median ?? -1) || a.creator.localeCompare(b.creator))
    .slice(0, limit);
}

// ---------------------------------------------------------------- B 能力进化

export function periodDelta(metrics) {
  const v = metricValue(metrics, 'B', 'period_delta');
  return v && typeof v === 'object' ? v : {};
}

export function rankMovement(metrics) {
  const v = metricValue(metrics, 'B', 'rank_movement');
  return v && typeof v === 'object' ? v : {};
}

export function absoluteTop(metrics, limit = 5) {
  const v = metricValue(metrics, 'B', 'absolute_vs_speed');
  const rows = v && Array.isArray(v.absolute_top) ? v.absolute_top : [];
  return rows.slice(0, limit).map((r) => ({
    name: typeof r?.name === 'string' ? r.name : '未核验',
    ii: numOr(r?.ii),
  }));
}

export function speedTop(metrics, limit = 5) {
  const v = metricValue(metrics, 'B', 'absolute_vs_speed');
  const rows = v && Array.isArray(v.speed_top) ? v.speed_top : [];
  return rows.slice(0, limit).map((r) => ({
    name: typeof r?.name === 'string' ? r.name : '未核验',
    delta: numOr(r?.delta),
  }));
}

// ---------------------------------------------------------------- C 价格性价比

export function valueRows(metrics, limit = 5) {
  const v = metricValue(metrics, 'C', 'composite_value');
  if (!Array.isArray(v)) return [];
  return v.slice(0, limit).map((r) => ({
    name: typeof r?.name === 'string' ? r.name : '未核验',
    ii: numOr(r?.ii),
    blend: numOr(r?.blend),
    speed: numOr(r?.speed),
    costPerPoint: numOr(r?.cost_per_point),
    score: numOr(r?.value_score),
  }));
}

export function costRows(metrics, limit = 5) {
  const v = metricValue(metrics, 'C', 'cost_per_intelligence');
  if (!Array.isArray(v)) return [];
  return v
    .map((r) => ({
      name: typeof r?.name === 'string' ? r.name : '未核验',
      creator: typeof r?.creator === 'string' ? r.creator : '未核验',
      ii: numOr(r?.ii),
      blend: numOr(r?.blend),
      cpp: numOr(r?.cost_per_point),
    }))
    .filter((r) => r.cpp !== null)
    .sort((a, b) => a.cpp - b.cpp)
    .slice(0, limit);
}

/**
 * 同能力档价格带：n ≥ 阈值时给出最低/中位混合价，否则标记样本不足。
 * 阈值由上游判定（value 里已有 reason），这里只透传，不自行改判。
 */
export function priceBands(metrics) {
  const v = metricValue(metrics, 'C', 'same_capability_bands');
  if (!Array.isArray(v)) return [];
  return v.map((b) => ({
    band: typeof b?.band === 'string' ? b.band : '未核验',
    n: numOr(b?.n, 0),
    min: numOr(b?.min_blend),
    median: numOr(b?.median_blend),
    cheapest: typeof b?.cheapest === 'string' ? b.cheapest : '',
    reason: typeof b?.reason === 'string' ? b.reason : '',
    ok: isNum(b?.min_blend) && isNum(b?.median_blend),
  }));
}

export function priceDrops(metrics) {
  const v = metricValue(metrics, 'C', 'recent_price_drops');
  return Array.isArray(v) ? v : [];
}

/** 性能-成本散点：x=混合价（USD/1M），y=II；只取两者均正的点。 */
export function scatterPoints(metrics) {
  const v = metricValue(metrics, 'C', 'cost_per_intelligence');
  if (!Array.isArray(v)) return [];
  return v
    .filter((p) => isNum(p?.ii) && isNum(p?.blend) && p.ii > 0 && p.blend > 0)
    .map((p) => ({
      name: typeof p?.name === 'string' ? p.name : '未核验',
      creator: typeof p?.creator === 'string' ? p.creator : '未核验',
      ii: p.ii,
      blend: p.blend,
      cpp: numOr(p?.cost_per_point),
    }));
}

// ---------------------------------------------------------------- D 通缩 / 窗口

/** 7/30/90 天窗口就绪度：真实历史 3.97 天时全部未就绪。 */
export function windowReadiness(metrics, windows = [7, 30, 90]) {
  const span = numOr(metrics?.data_basis?.history_span_days, 0);
  return windows.map((w) => {
    const ready = span >= w;
    const pct = w > 0 ? Math.min(100, Math.max(0, (span / w) * 100)) : 0;
    return {
      label: `${w} 天`,
      window: w,
      have: span,
      need: w,
      remaining: Math.max(0, Number((w - span).toFixed(2))),
      pct: Number(pct.toFixed(1)),
      ready,
    };
  });
}

export function deflationVerdict(metrics) {
  const m = metricEntry(metrics, 'D', 'cost_trend_7d');
  if (!m) return { text: CANNOT, suff: CANNOT };
  return {
    text: typeof m.value === 'object' && m.value && 'deflation' in m.value ? m.value.deflation : m.value ?? CANNOT,
    suff: m.sufficiency ?? CANNOT,
    reason: typeof m.reason === 'string' ? m.reason : '',
  };
}

// ---------------------------------------------------------------- E 新模型

export function newModels(metrics) {
  const v = metricValue(metrics, 'E', 'new_models');
  return Array.isArray(v) ? v : [];
}

export function landscapeImpact(metrics) {
  const v = metricValue(metrics, 'E', 'landscape_impact');
  return v && typeof v === 'object' ? v : {};
}

// ---------------------------------------------------------------- 元数据 / 报告

export function latestMeta(report, metrics) {
  const db = metrics?.data_basis ?? {};
  const repDb = report?.source?.data_basis ?? {};
  const lo = landscapeOverview(metrics);
  const total = numOr(db.model_count) ?? numOr(lo.total_models);
  const scored = numOr(lo.scored_models);
  const coverage = total && scored !== null ? Number(((scored / total) * 100).toFixed(1)) : null;
  return {
    capturedAt: fmtUtc8(db.current_captured_at ?? repDb.current_captured_at),
    computedAt: fmtUtc8(metrics?.computed_at ?? report?.source?.metrics_computed_at),
    generatedAt: fmtUtc8(report?.generated_at),
    snapshotVersion: report?.source?.snapshot_version ?? metrics?.snapshot_version ?? CANNOT,
    historySpanDays: numOr(db.history_span_days),
    modelCount: total,
    scoredModels: scored,
    coveragePct: coverage,
    iiVersion: metrics?.ii_version ?? report?.source?.ii_version ?? CANNOT,
    metricCount: numOr(metrics?.metric_count ?? report?.source?.metric_count),
    sufficiency: metrics?.sufficiency ?? CANNOT,
    variantPolicy: db.variant_policy ?? repDb.variant_policy ?? CANNOT,
    dataSource: 'Artificial Analysis 公开 API → AI 雷达权威库（SQLite 只读副本）',
    reportFingerprint: typeof report?.fingerprint === 'string' ? report.fingerprint : '',
  };
}

const SECTION_ORDER = [
  's1_core_conclusion',
  's2_top5_changes',
  's3_competitive_landscape',
  's4_capability_evolution',
  's5_price_value',
  's6_new_model_impact',
  's7_risks_anomalies',
  's8_next_period_focus',
];

/** 固定顺序的报告章节（缺章不补占位，直接跳过）。 */
export function reportSections(report) {
  const sections = report?.sections;
  if (!sections || typeof sections !== 'object') return [];
  return SECTION_ORDER.filter((k) => sections[k]).map((k) => ({ key: k, ...sections[k] }));
}

/** 每条 claim 统一成可渲染结构；缺失字段显示「未核验」。 */
export function normalizeClaim(claim) {
  const c = claim && typeof claim === 'object' ? claim : {};
  return {
    conclusion: typeof c.conclusion === 'string' ? c.conclusion : CANNOT,
    dataBasis: typeof c.data_basis === 'string' ? c.data_basis : '未核验',
    magnitude: typeof c.magnitude === 'string' ? c.magnitude : '未核验',
    analysis: typeof c.analysis === 'string' ? c.analysis : '未核验',
    confidence: typeof c.confidence === 'string' ? c.confidence : '未核验',
    claimType: typeof c.claim_type === 'string' ? c.claim_type : '未核验',
    sources: Array.isArray(c.sources) ? c.sources.filter((s) => typeof s === 'string') : [],
    crossValidated: c.cross_validated === true,
  };
}

/** s2 的条目（what_happened / who / data_change / why_matters）。 */
export function changeItems(report, limit = 5) {
  const s2 = report?.sections?.s2_top5_changes;
  const items = Array.isArray(s2?.items) ? s2.items : [];
  return items.slice(0, limit).map((it) => ({
    what: typeof it?.what_happened === 'string' ? it.what_happened : '未核验',
    who: typeof it?.who === 'string' ? it.who : '未核验',
    dataChange: typeof it?.data_change === 'string' ? it.data_change : '未核验',
    why: typeof it?.why_matters === 'string' ? it.why_matters : '未核验',
    claimType: typeof it?.claim_type === 'string' ? it.claim_type : '未核验',
    sources: Array.isArray(it?.sources) ? it.sources.filter((s) => typeof s === 'string') : [],
  }));
}

/**
 * 首页五问五答。每条都从指标派生，并在证据不足时明确说「无法判断」，
 * 不把稳态观察包装成「本期变化」。
 */
export function answers(report, metrics) {
  const lo = landscapeOverview(metrics);
  const gap = capabilityGap(metrics);
  const delta = periodDelta(metrics);
  const rank = rankMovement(metrics);
  const impact = landscapeImpact(metrics);
  const newcomers = newModels(metrics);
  const windows = windowReadiness(metrics);
  const cheap = costRows(metrics, 1)[0];
  const value = valueRows(metrics, 1)[0];
  const heads = headRankChanges(metrics);

  const matched = numOr(delta.matched_models);
  const gainers = Array.isArray(delta.top_gainers) ? delta.top_gainers : [];
  const decliners = Array.isArray(delta.top_decliners) ? delta.top_decliners : [];
  const maxGain = gainers.length ? Math.max(...gainers.map((g) => numOr(g.delta, 0))) : null;
  const maxDecline = decliners.length ? Math.min(...decliners.map((g) => numOr(g.delta, 0))) : null;
  const allWindowsShort = windows.every((w) => !w.ready);

  const leaderName = typeof lo.leader === 'string' && lo.leader ? lo.leader : null;
  const gapLeader = typeof gap.leader === 'string' ? gap.leader : null;
  const gapSecond = typeof gap.second === 'string' ? gap.second : null;

  const leader = leaderName
    ? `${leaderName} 当前最高：II ${fmtNum(lo.leader_max_ii)}（只统计有 II 评分的 ${fmtNum(lo.scored_models)} 款模型，覆盖率 ${fmtNum(lo.total_models ? (lo.scored_models / lo.total_models) * 100 : null)}%）`
    : CANNOT;

  const fastest = maxGain === null
    ? CANNOT
    : maxGain === 0
      ? `无法判断：${matched ?? '?'} 个可比模型的本期 II 增量全部为 0，没有模型提速。`
      : `本期 II 增量最大 ${fmtNum(maxGain)} 分（${gainers.find((g) => numOr(g.delta, 0) === maxGain)?.name ?? '未核验'}）。`;

  const caught = gapLeader && gapSecond
    ? `头部差距很小：${gapLeader} 与 ${gapSecond} 的最高 II 差 ${fmtNum(gap.max_ii_gap)} 分、中位 II 差 ${fmtNum(gap.median_ii_gap)} 分；本期头部排名跳变 ${heads.length} 项。`
    : `头部差距：${CANNOT}。`;

  const cheaper = allWindowsShort
    ? `无法判断：历史仅 ${fmtNum(metrics?.data_basis?.history_span_days, 2)} 天，成本与能力趋势需要 7/30/90 天窗口。`
    : `见 7/30/90 天成本趋势指标（当前充分性：${deflationVerdict(metrics).suff}）。`;
  const cheaperEvidence = cheap
    ? `当前单位智力成本最低：${cheap.name}（${fmtFixed(cheap.cpp, 4)} USD/智力点）；综合性价比最高：${value?.name ?? CANNOT}（${fmtFixed(value?.score, 4)}）。`
    : '当前单位智力成本：无法判断。';

  const major = numOr(impact.major_count);
  const newText = newcomers.length === 0
    ? `本期新检出 0 个模型${major === 0 ? '，重大冲击 0 个' : ''}；没有值得特别关注的新模型。`
    : `本期新检出 ${newcomers.length} 个模型${major ? `，其中重大冲击 ${major} 个` : ''}。`;

  return [
    {
      id: 'leader',
      q: '谁领先？',
      answer: leader,
      evidence: gapLeader ? `口径：II 为 Artificial Analysis 智能指数；厂商排名只含 II 非空模型。` : '',
      tone: 'fact',
      source: 'A.landscape_overview / A.capability_gap',
    },
    {
      id: 'fastest',
      q: '谁进步最快？',
      answer: fastest,
      evidence: `口径：同模型本期与上期 II 差（matched ${matched ?? '?'}）；排名变化不等于能力变化。`,
      tone: maxGain ? 'move' : 'flat',
      source: 'B.period_delta / B.rank_movement',
    },
    {
      id: 'caught',
      q: '谁被追赶？',
      answer: caught,
      evidence: '口径：最高 II 差看天花板，中位 II 差看厂商整体；单次排名变化不用于断言衰退。',
      tone: 'fact',
      source: 'A.capability_gap / A.head_rank_changes',
    },
    {
      id: 'cheaper',
      q: '能力是否更便宜？',
      answer: cheaper,
      evidence: cheaperEvidence,
      tone: allWindowsShort ? 'flat' : 'fact',
      source: 'C.cost_per_intelligence / C.composite_value / D.cost_trend_*',
    },
    {
      id: 'new',
      q: '哪些新模型值得关注？',
      answer: newText,
      evidence: '口径：新模型=本快照有、上一快照无（未合并原始行）；发布时间以 AA release_date 第三方字段为准。',
      tone: newcomers.length ? 'move' : 'flat',
      source: 'E.new_models / E.landscape_impact',
    },
  ];
}

// ---------------------------------------------------------------- 图表比例尺

/** 线性比例尺；定义域退化（min===max）时返回区间中点，避免除零。 */
export function scaleLinear(d0, d1, r0, r1) {
  const span = d1 - d0;
  if (!isNum(span) || span === 0) {
    const mid = (r0 + r1) / 2;
    return () => mid;
  }
  return (v) => r0 + ((clamp(v, Math.min(d0, d1), Math.max(d0, d1)) - d0) / span) * (r1 - r0);
}

/** 对数比例尺（定义域必须 > 0）；退化或非法时回退为区间中点。 */
export function scaleLog(d0, d1, r0, r1) {
  if (!isNum(d0) || !isNum(d1) || d0 <= 0 || d1 <= 0 || d0 === d1) {
    const mid = (r0 + r1) / 2;
    return () => mid;
  }
  const l0 = Math.log10(d0);
  const l1 = Math.log10(d1);
  return (v) => {
    const x = clamp(v, Math.min(d0, d1), Math.max(d0, d1));
    return r0 + ((Math.log10(x) - l0) / (l1 - l0)) * (r1 - r0);
  };
}

/** 数值数组的最大值（空数组或全非数字 → fallback）。 */
export function maxOf(values, fallback = 0) {
  const nums = values.filter(isNum);
  return nums.length ? Math.max(...nums) : fallback;
}

/** 数值数组的最小值（空数组或全非数字 → fallback）。 */
export function minOf(values, fallback = 0) {
  const nums = values.filter(isNum);
  return nums.length ? Math.min(...nums) : fallback;
}

/** 截断长模型名，避免 SVG 文本溢出。 */
export function truncate(s, n = 18) {
  const text = typeof s === 'string' ? s : '';
  return text.length > n ? `${text.slice(0, n - 1)}…` : text;
}
