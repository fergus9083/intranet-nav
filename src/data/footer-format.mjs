// 统一页脚时间口径：所有时间均按 Asia/Shanghai 格式化。
// 单一实现供 Astro 组件、正文时间与静态页脚生成器共用，避免多口径漂移。

export const TZ = 'Asia/Shanghai';

const PARTS = new Intl.DateTimeFormat('en-GB', {
  timeZone: TZ,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

/** 把 ISO 时间拆成上海时区的 { date, time }，无效值返回 null。 */
export function shanghaiParts(iso) {
  if (typeof iso !== 'string') return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  const parts = PARTS.formatToParts(d);
  const get = (type) => parts.find((p) => p.type === type)?.value ?? '';
  const date = `${get('year')}-${get('month')}-${get('day')}`;
  const time = `${get('hour')}:${get('minute')}`;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) return null;
  return { date, time };
}

/** 页脚展示值：YYYY-MM-DD HH:mm（上海）。 */
export function formatShanghai(iso, label = '上海') {
  const p = shanghaiParts(iso);
  return p ? `${p.date} ${p.time}（${label}）` : '';
}

/** <time datetime> 值：带 +08:00 偏移的本地时间。 */
export function toDatetimeAttr(iso) {
  const p = shanghaiParts(iso);
  return p ? `${p.date}T${p.time}:00+08:00` : '';
}

/** 是否未排期：字面量「未排期」或空值都归一为未排期，绝不留空。 */
export function isUnscheduled(value) {
  return value === '未排期' || typeof value !== 'string' || value.trim() === '';
}

/** 展示「下次预计更新」：<time> 或「未排期」<span> 的文本值。 */
export function nextExpectedLabel(value) {
  return isUnscheduled(value) ? '未排期' : formatShanghai(value);
}
