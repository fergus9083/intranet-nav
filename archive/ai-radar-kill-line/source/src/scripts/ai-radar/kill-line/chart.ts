/* Canvas scatter chart for the kill-line section.
 * Strict CSP: every colour is read from the page's scoped CSS custom properties
 * (no hardcoded hex in JS); the tooltip is painted on the canvas so no runtime
 * inline `style` attribute is ever created. The host is role=img + tabindex=0
 * and announces hover/focus text into an aria-live node owned by main.ts.
 */
import { type Model, type Rect, type Snapshot, fmtCost, fmtNum, fmtRatio, fmtPct, stateInfo, strideSample } from './core';

export interface Tokens {
  text: string; muted: string; faint: string; panel: string; panel2: string; accent: string;
  accentHi: string; line: string; grid: string; halo: string; quadFill: string;
  quadLine: string; danger: string; ok: string; bg: string;
  vendors: string[]; other: string;
}

interface Pt { m: Model; x: number; y: number }

export class KillLineChart {
  private canvas: HTMLCanvasElement;
  private host: HTMLElement;
  private ctx: CanvasRenderingContext2D;
  private tokens: Tokens;
  private announce: (text: string) => void;
  private onSelect: (sid: string | null) => void;
  private snap: Snapshot | null = null;
  private models: Model[] = [];
  private visible: Set<string> | null = null;
  private lineStyle: 'step' | 'smooth' | 'linear' = 'step';
  private quad: Rect | null = null;
  private showFrontier = true;
  private showLabels = false;
  private showQuad = true;
  private sampling = true;
  private heat = false;
  private hovered: string | null = null;
  private selected: string | null = null;
  private keyIndex = 0;
  private pts: Pt[] = [];
  private w = 0;
  private h = 0;
  private ro: ResizeObserver | null = null;

  constructor(canvas: HTMLCanvasElement, host: HTMLElement, tokens: Tokens,
    announce: (text: string) => void, onSelect: (sid: string | null) => void) {
    this.canvas = canvas;
    this.host = host;
    this.tokens = tokens;
    this.announce = announce;
    this.onSelect = onSelect;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('canvas 2d context unavailable');
    this.ctx = ctx;
    host.addEventListener('pointermove', (e) => this.onMove(e));
    host.addEventListener('pointerleave', () => this.setHover(null));
    host.addEventListener('click', (e) => this.onClick(e));
    host.addEventListener('keydown', (e) => this.onKey(e));
    this.ro = new ResizeObserver(() => this.draw());
    this.ro.observe(host);
  }

  setData(snap: Snapshot, models: Model[]) {
    this.snap = snap;
    this.models = models;
    this.pts = [];
    this.draw();
  }
  setLineStyle(style: 'step' | 'smooth' | 'linear') { this.lineStyle = style; this.draw(); }
  setQuadrant(rect: Rect | null, visible: boolean) { this.quad = rect; this.showQuad = visible; this.draw(); }
  setVisible(sids: Set<string> | null) { this.visible = sids; this.hovered = null; this.draw(); }
  setShow(frontier: boolean, labels: boolean) { this.showFrontier = frontier; this.showLabels = labels; this.draw(); }
  setSampling(enabled: boolean) { this.sampling = enabled; this.draw(); }
  setHeat(enabled: boolean) { this.heat = enabled; this.draw(); }
  focus(sid: string) {
    const pt = this.pts.find((p) => p.m.sid === sid);
    if (!pt) return;
    this.selected = sid;
    this.hovered = sid;
    this.keyIndex = Math.max(0, this.pts.indexOf(pt));
    this.draw();
    this.announce(this.describe(pt.m));
    this.onSelect(sid);
  }
  clearSelection() { this.selected = null; this.hovered = null; this.draw(); this.onSelect(null); }
  destroy() { if (this.ro) this.ro.disconnect(); }

  private layout() {
    const pad = this.w < 560
      ? { l: 46, r: 12, t: 16, b: 46 }
      : { l: 58, r: 22, t: 20, b: 56 };
    return { pad, pw: this.w - pad.l - pad.r, ph: this.h - pad.t - pad.b };
  }
  private domain() {
    const costs = this.models.map((m) => m.cost).filter((c): c is number => typeof c === 'number' && c > 0 && Number.isFinite(c));
    const intels = this.models.map((m) => m.intel).filter((i): i is number => typeof i === 'number' && Number.isFinite(i));
    const floor = this.snap?.axis?.x_min_default ?? 0.05;
    const xMin = costs.length ? Math.max(1e-6, Math.min(floor, Math.min(...costs) * 0.8)) : floor;
    const xMax = costs.length ? Math.pow(10, Math.ceil(Math.log10(Math.max(...costs) * 1.05))) : 100;
    const cap = this.snap?.axis?.y_max_cap ?? 100;
    const yMax = intels.length ? Math.min(cap, Math.max(10, Math.ceil(Math.max(...intels) / 10) * 10)) : cap;
    return { xMin, xMax, yMax };
  }
  private xOf(cost: number, xMin: number, xMax: number, l: number, pw: number) {
    const c = Math.max(xMin, Math.min(xMax, cost));
    return l + (Math.log10(c) - Math.log10(xMin)) / (Math.log10(xMax) - Math.log10(xMin)) * pw;
  }
  private yOf(intel: number, yMax: number, t: number, ph: number) {
    const v = Math.max(0, Math.min(yMax, intel));
    return t + (1 - v / yMax) * ph;
  }

  private resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(1, this.host.clientWidth);
    const h = Math.max(1, this.host.clientHeight);
    if (w === this.w && h === this.h && this.canvas.width === Math.round(w * dpr)) return;
    this.w = w; this.h = h;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
  }

  draw() {
    this.resize();
    const c = this.ctx;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, this.w, this.h);
    const { pad, pw, ph } = this.layout();
    const { xMin, xMax, yMax } = this.domain();
    this.drawGrid(c, pad, pw, ph, xMin, xMax, yMax);
    if (this.showQuad && this.quad) this.drawQuadrant(c, pad, pw, ph, xMin, xMax, yMax);

    const eligible = this.models.filter((m) => this.visible ? this.visible.has(m.sid) : true)
      .filter((m) => typeof m.cost === 'number' && m.cost > 0 && Number.isFinite(m.cost)
        && typeof m.intel === 'number' && Number.isFinite(m.intel));
    const shown = this.sampling ? strideSample(eligible, 800) : eligible;
    const shownSet = new Set(shown.map((m) => m.sid));
    this.pts = shown.map((m) => ({
      m,
      x: this.xOf(m.cost as number, xMin, xMax, pad.l, pw),
      y: this.yOf(m.intel as number, yMax, pad.t, ph),
    }));

    if (this.selected) this.drawDominance(c, pad, pw, ph, xMin, xMax, yMax);
    if (this.heat) this.drawHeat(c, this.pts, pad, pw, ph);

    // layer: non-frontier points
    c.save();
    for (const pt of this.pts) {
      if (pt.m.frontier) continue;
      c.beginPath();
      c.arc(pt.x, pt.y, this.w < 560 ? 2 : 2.5, 0, Math.PI * 2);
      // 聚焦模式：非 hover 点降为 --kl-faint（图形对象仍 >=3:1），hover/前沿/象限点保持全色
      c.fillStyle = this.hovered && pt.m.sid !== this.hovered ? this.tokens.faint : this.vendorColor(pt.m.provider);
      c.fill();
      c.lineWidth = 0.5;
      c.strokeStyle = this.tokens.bg;
      c.stroke();
    }
    c.restore();

    this.drawFrontier(c, pad, pw, ph, xMin, xMax, yMax);

    // layer: frontier points (diamond + ring + halo)
    for (const pt of this.pts) {
      if (!pt.m.frontier) continue;
      const r = this.w < 560 ? 3.4 : 4.5;
      c.beginPath();
      c.moveTo(pt.x, pt.y - r); c.lineTo(pt.x + r, pt.y);
      c.lineTo(pt.x, pt.y + r); c.lineTo(pt.x - r, pt.y); c.closePath();
      c.fillStyle = this.vendorColor(pt.m.provider);
      c.fill();
      c.lineWidth = 3; c.strokeStyle = this.tokens.halo; c.stroke();
      c.lineWidth = 1.4; c.strokeStyle = this.tokens.accent; c.stroke();
    }

    this.drawLabels(c, shownSet);
    this.drawTooltip(c, pad, pw, ph);
    if (!eligible.length) {
      c.fillStyle = this.tokens.muted;
      c.font = '13px system-ui, sans-serif';
      c.textAlign = 'center';
      c.fillText('暂无可定位的模型数据 · 检查数据源或稍后重试', this.w / 2, this.h / 2);
      c.textAlign = 'left';
    }
  }

  private drawHeat(c: CanvasRenderingContext2D, pts: Pt[], pad: any, pw: number, ph: number) {
    const cell = 26;
    const cols = Math.max(1, Math.ceil(pw / cell));
    const rows = Math.max(1, Math.ceil(ph / cell));
    const bins = new Uint16Array(cols * rows);
    for (const p of pts) {
      const cx = Math.min(cols - 1, Math.max(0, Math.floor((p.x - pad.l) / cell)));
      const cy = Math.min(rows - 1, Math.max(0, Math.floor((p.y - pad.t) / cell)));
      bins[cy * cols + cx] += 1;
    }
    let max = 1;
    for (const n of bins) if (n > max) max = n;
    c.save();
    c.fillStyle = this.tokens.accent;
    for (let r = 0; r < rows; r += 1) {
      for (let col = 0; col < cols; col += 1) {
        const n = bins[r * cols + col];
        if (!n) continue;
        c.globalAlpha = 0.04 + 0.28 * n / max;
        c.fillRect(pad.l + col * cell, pad.t + r * cell, cell - 1, cell - 1);
      }
    }
    c.restore();
  }

  private vendorColor(p: number): string {
    if (p < 0 || p >= this.tokens.vendors.length) return this.tokens.other;
    return this.tokens.vendors[p] ?? this.tokens.other;
  }

  private drawGrid(c: CanvasRenderingContext2D, pad: any, pw: number, ph: number,
    xMin: number, xMax: number, yMax: number) {
    // 功能文本 12px 下限：10/11px 在 375 视口不可读
    const font = '12px ui-monospace, monospace';
    c.font = font;
    c.fillStyle = this.tokens.muted;
    c.strokeStyle = this.tokens.grid;
    c.lineWidth = 1;
    // 375 视口绘图区约 283px：15 个刻度以约 19px 间距互相重叠；窄屏只保留 5 个十进刻度
    const candidates = this.w < 560
      ? [0.002, 0.02, 0.2, 2, 20]
      : [0.001, 0.002, 0.005, 0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100];
    c.textAlign = 'center';
    for (const t of candidates) {
      if (t < xMin || t > xMax) continue;
      const x = this.xOf(t, xMin, xMax, pad.l, pw);
      c.beginPath(); c.moveTo(x, pad.t); c.lineTo(x, pad.t + ph); c.stroke();
      c.fillText(t < 1 ? `$${t}` : `$${t}`, x, pad.t + ph + 15);
    }
    c.textAlign = 'right';
    for (let v = 0; v <= yMax; v += 10) {
      const y = this.yOf(v, yMax, pad.t, ph);
      c.beginPath(); c.moveTo(pad.l, y); c.lineTo(pad.l + pw, y); c.stroke();
      c.fillText(String(v), pad.l - 7, y + 3);
    }
    // axes + direction annotations
    c.strokeStyle = this.tokens.line;
    c.beginPath(); c.moveTo(pad.l, pad.t); c.lineTo(pad.l, pad.t + ph); c.lineTo(pad.l + pw, pad.t + ph); c.stroke();
    c.fillStyle = this.tokens.muted;
    c.font = font;
    c.textAlign = 'left';
    c.fillText('↑ smarter / better', pad.l + 2, pad.t - 5);
    c.textAlign = 'right';
    c.fillText('← cheaper / better', pad.l + pw, pad.t + ph + 32);
    c.textAlign = 'center';
    c.fillText('Cost per Task (USD, log10)', pad.l + pw / 2, this.h - 6);
    c.save();
    c.translate(11, pad.t + ph / 2);
    c.rotate(-Math.PI / 2);
    c.fillText('Intelligence Index', 0, 0);
    c.restore();
    c.textAlign = 'left';
  }

  private drawQuadrant(c: CanvasRenderingContext2D, pad: any, pw: number, ph: number,
    xMin: number, xMax: number, yMax: number) {
    const r = this.quad!;
    if (!(r.x_right > r.x_left) || !(r.y_top > r.y_bottom)) return;
    const x0 = this.xOf(r.x_left, xMin, xMax, pad.l, pw);
    const x1 = this.xOf(r.x_right, xMin, xMax, pad.l, pw);
    const y1 = this.yOf(r.y_bottom, yMax, pad.t, ph);
    const y0 = this.yOf(r.y_top, yMax, pad.t, ph);
    c.fillStyle = this.tokens.quadFill;
    c.fillRect(x0, y0, x1 - x0, y1 - y0);
    c.save();
    c.setLineDash([5, 4]);
    c.strokeStyle = this.tokens.quadLine;
    c.lineWidth = 1;
    c.strokeRect(x0, y0, x1 - x0, y1 - y0);
    c.restore();
    c.font = '12px system-ui, sans-serif';
    const text = `最有吸引力象限 · ${this.w < 560 ? '' : (this.snap?.config?.quadrant?.method === 'anchored' ? '前沿锚定' : '绝对阈值') + ' · '}${this.currentQuadCount()} 个模型`;
    const tw = c.measureText(text).width;
    c.fillStyle = this.tokens.panel2;
    c.fillRect(x0, y0, Math.min(tw + 12, x1 - x0), 18);
    c.fillStyle = this.tokens.text;
    c.textAlign = 'left';
    c.fillText(text, x0 + 6, y0 + 13);
  }
  private currentQuadCount() {
    const r = this.quad!;
    return this.models.filter((m) => typeof m.cost === 'number' && typeof m.intel === 'number'
      && m.cost > 0 && m.cost <= r.x_right && m.intel >= r.y_bottom).length;
  }

  private drawDominance(c: CanvasRenderingContext2D, pad: any, pw: number, ph: number,
    xMin: number, xMax: number, yMax: number) {
    const pt = this.pts.find((p) => p.m.sid === this.selected);
    if (!pt) return;
    const x1 = pad.l + pw;
    const y0 = pad.t;
    c.save();
    c.globalAlpha = 0.08;
    c.fillStyle = this.tokens.danger;
    c.fillRect(pt.x, y0, Math.max(0, x1 - pt.x), pt.y - y0);
    c.restore();
    c.save();
    c.setLineDash([4, 4]);
    c.strokeStyle = this.tokens.danger;
    c.lineWidth = 1;
    c.strokeRect(pt.x, y0, Math.max(0, x1 - pt.x), pt.y - y0);
    c.restore();
  }

  private frontierAnchors(): Array<{ cost: number; intel: number }> {
    const snap = this.snap;
    if (!snap) return [];
    if (this.lineStyle === 'step') return snap.frontier.polyline;
    return snap.frontier.levels
      .slice().sort((a, b) => a.level - b.level)
      .map((l) => ({ cost: l.cost, intel: l.intel }));
  }

  private drawFrontier(c: CanvasRenderingContext2D, pad: any, pw: number, ph: number,
    xMin: number, xMax: number, yMax: number) {
    if (!this.showFrontier) return;
    const anchors = this.frontierAnchors();
    if (anchors.length < 2) return;
    const xy = anchors.map((a) => ({
      x: this.xOf(a.cost, xMin, xMax, pad.l, pw),
      y: this.yOf(a.intel, yMax, pad.t, ph),
    }));
    const stroke = () => {
      c.beginPath(); c.moveTo(xy[0].x, xy[0].y);
      if (this.lineStyle === 'smooth') {
        for (let i = 1; i < xy.length - 1; i += 1) {
          const mx = (xy[i].x + xy[i + 1].x) / 2;
          const my = (xy[i].y + xy[i + 1].y) / 2;
          c.quadraticCurveTo(xy[i].x, xy[i].y, mx, my);
        }
        const last = xy[xy.length - 1];
        c.lineTo(last.x, last.y);
      } else {
        for (let i = 1; i < xy.length; i += 1) c.lineTo(xy[i].x, xy[i].y);
      }
    };
    c.save();
    c.lineJoin = 'round'; c.lineCap = 'round';
    stroke(); c.lineWidth = 5; c.strokeStyle = this.tokens.halo; c.stroke();
    stroke(); c.lineWidth = 2; c.strokeStyle = this.tokens.accent;
    c.setLineDash([6, 4]); c.stroke();
    c.restore();
  }

  private drawLabels(c: CanvasRenderingContext2D, shown: Set<string>) {
    if (!this.showLabels) return;
    const cap = this.snap?.config?.display?.label_max ?? 20;
    let used = 0;
    c.font = '12px system-ui, sans-serif';
    c.fillStyle = this.tokens.text;
    for (const pt of this.pts) {
      if (used >= cap) break;
      const inQuad = this.quad && pt.m.cost! <= this.quad.x_right && pt.m.intel! >= this.quad.y_bottom;
      if (!pt.m.frontier && !inQuad && pt.m.sid !== this.hovered) continue;
      if (!shown.has(pt.m.sid) && pt.m.sid !== this.hovered) continue;
      c.fillText(pt.m.name, pt.x + 7, pt.y - 6);
      used += 1;
    }
  }

  private describe(m: Model): string {
    const s = stateInfo(m.state, Boolean(this.snap?.meta?.is_first_run));
    return `${m.name}，${this.snap?.providers?.[m.provider] ?? '其他'}，${s.label}，智能指数 ${fmtNum(m.intel)}，单任务成本 ${fmtCost(m.cost)}，前沿 ${m.frontier ? '是' : '否'}，落后 ${fmtNum(m.gap)} 分，一击斩杀 ${m.kill} 个，性价比 ${fmtRatio(m.value)}，多付溢价 ${fmtPct(m.extraPct)}`;
  }

  private drawTooltip(c: CanvasRenderingContext2D, pad: any, pw: number, ph: number) {
    const sid = this.hovered ?? this.selected;
    const pt = this.pts.find((p) => p.m.sid === sid);
    if (!pt) return;
    const m = pt.m;
    const s = stateInfo(m.state, Boolean(this.snap?.meta?.is_first_run));
    const rows: Array<[string, string, string?]> = [
      ['智能指数', fmtNum(m.intel)],
      ['单任务成本', fmtCost(m.cost)],
      ['帕累托前沿', m.frontier ? '是' : '否'],
      ['落后前沿', `${fmtNum(m.gap)} 分`],
      ['一击斩杀', `${m.kill} 个`],
      ['性价比', fmtRatio(m.value)],
      ['多付溢价', fmtPct(m.extraPct)],
    ];
    const w = 248;
    const rowH = 18;
    // 行基线统一由 rowsTop 推导；底部提示独占 rowsBottom 之下的一整行净空，
    // 避免旧算法（h=30+rows*rowH+18、提示 y+h-8）把提示压在末两行指标上。
    const rowsTop = 68;
    const rowsBottom = rowsTop + rows.length * rowH;
    const h = rowsBottom + 24;
    let x = pt.x + 14; let y = pt.y - h / 2;
    if (x + w > this.w - 6) x = pt.x - w - 14;
    if (x < 6) x = 6;
    if (y < 6) y = 6;
    if (y + h > this.h - 6) y = this.h - h - 6;
    c.save();
    c.fillStyle = this.tokens.panel;
    c.fillRect(x, y, w, h);
    c.strokeStyle = this.tokens.line; c.lineWidth = 1; c.strokeRect(x, y, w, h);
    c.font = '600 13px system-ui, sans-serif';
    c.fillStyle = this.tokens.text;
    c.fillText(m.name, x + 10, y + 19);
    c.font = '12px system-ui, sans-serif';
    c.fillStyle = this.tokens.vendors[m.provider] ?? this.tokens.other;
    c.beginPath(); c.arc(x + 14, y + 37, 3, 0, Math.PI * 2); c.fill();
    c.fillStyle = this.tokens.text;
    c.fillText(this.snap?.providers?.[m.provider] ?? '其他', x + 22, y + 41);
    c.fillStyle = s.tone === 'ok' ? this.tokens.ok : (s.tone === 'danger' ? this.tokens.danger : this.tokens.muted);
    c.fillText(`${s.icon} ${s.label}`, x + 96, y + 41);
    c.strokeStyle = this.tokens.line;
    c.beginPath(); c.moveTo(x + 10, y + 51); c.lineTo(x + w - 10, y + 51); c.stroke();
    c.font = '11px ui-monospace, monospace';
    rows.forEach(([k, v], i) => {
      const ry = y + rowsTop + i * rowH;
      c.fillStyle = this.tokens.muted; c.fillText(k, x + 10, ry);
      c.fillStyle = this.tokens.text; c.textAlign = 'right'; c.fillText(v, x + w - 10, ry); c.textAlign = 'left';
    });
    c.fillStyle = this.tokens.muted;
    c.fillText('点击定位 · 显示支配象限  ·  Esc 清除', x + 10, y + rowsBottom + 16);
    c.restore();
  }

  private setHover(sid: string | null) {
    if (this.hovered === sid) return;
    this.hovered = sid;
    const pt = this.pts.find((p) => p.m.sid === sid);
    if (pt) this.announce(this.describe(pt.m));
    this.draw();
  }
  private nearest(e: PointerEvent | MouseEvent): Pt | null {
    const box = this.canvas.getBoundingClientRect();
    const px = e.clientX - box.left;
    const py = e.clientY - box.top;
    let best: Pt | null = null; let bd = 12 * 12;
    for (const pt of this.pts) {
      const d = (pt.x - px) ** 2 + (pt.y - py) ** 2;
      if (d < bd) { bd = d; best = pt; }
    }
    return best;
  }
  private onMove(e: PointerEvent) { this.setHover(this.nearest(e)?.m.sid ?? null); }
  private onClick(e: MouseEvent) {
    const pt = this.nearest(e);
    this.selected = pt ? (this.selected === pt.m.sid ? null : pt.m.sid) : null;
    if (pt) { this.keyIndex = Math.max(0, this.pts.indexOf(pt)); this.announce(this.describe(pt.m)); }
    this.onSelect(this.selected);
    this.draw();
  }
  private onKey(e: KeyboardEvent) {
    if (!this.pts.length) return;
    const nav = ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'];
    if (nav.includes(e.key)) {
      e.preventDefault();
      const dir = (e.key === 'ArrowRight' || e.key === 'ArrowDown') ? 1 : -1;
      this.keyIndex = (this.keyIndex + dir + this.pts.length) % this.pts.length;
      const pt = this.pts[this.keyIndex];
      this.hovered = pt.m.sid;
      this.announce(this.describe(pt.m));
      this.draw();
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      const pt = this.pts[this.keyIndex];
      this.selected = this.selected === pt.m.sid ? null : pt.m.sid;
      this.announce(`${this.selected ? '已固定' : '已清除'} ${pt.m.name}`);
      this.onSelect(this.selected);
      this.draw();
    } else if (e.key === 'Escape') {
      e.preventDefault(); this.clearSelection(); this.announce('已清除选中');
    }
  }
}

/* Read scoped design tokens once; never hardcode a colour in JS. */
export function readTokens(root: HTMLElement): Tokens {
  const s = getComputedStyle(root);
  const v = (name: string, fallback: string) => (s.getPropertyValue(name).trim() || fallback);
  const vendors: string[] = [];
  for (let i = 0; i < 12; i += 1) vendors.push(v(`--kl-v-${i}`, v('--kl-v-other', '#8F8B84')));
  return {
    text: v('--kl-text', '#F2F0EA'), muted: v('--kl-muted', '#9B978F'),
    faint: v('--kl-faint', '#8F8B84'),
    panel: v('--kl-panel', '#111318'), panel2: v('--kl-panel-2', '#161920'),
    accent: v('--kl-accent', '#FF7A45'), accentHi: v('--kl-accent-hi', '#FF9566'),
    line: v('--kl-line', 'rgba(242,240,234,.10)'), grid: v('--kl-grid', 'rgba(242,240,234,.05)'),
    halo: v('--kl-frontier-halo', 'rgba(11,12,15,.92)'),
    quadFill: v('--kl-quad-fill', 'rgba(126,231,135,.10)'),
    quadLine: v('--kl-quad-line', 'rgba(126,231,135,.55)'),
    danger: v('--kl-danger', '#FF8A80'), ok: v('--kl-ok', '#7EE787'),
    bg: v('--kl-bg', '#0B0C0F'), vendors, other: v('--kl-v-other', '#8F8B84'),
  };
}
