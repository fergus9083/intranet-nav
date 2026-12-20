// 雷达数据加载：把上游导出的 report.json / metrics.json（不入库）读成对象。
//
// 约束：
// - 纯函数、无网络、无副作用；只读 src/ai-radar/data/ 下的两个文件。
// - 数据文件由上游私有层导出后复制进来（见 README「数据契约」），仓库不保存副本。
// - 文件缺失或 JSON 非法时返回 null，由页面用 EmptyState 兜底，构建不因此失败。
//
// 注意：数据目录按 process.cwd() 解析（Astro 构建在项目根执行）。
// 不用 import.meta.url：经 Vite 打包后它不再指向源码目录，会导致构建期找不到数据。

import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

export const DATA_DIR = join(process.cwd(), 'src', 'ai-radar', 'data');

/**
 * 读取一个数据文件；缺失或非法 JSON 返回 null。
 * @param {string} name 文件名（report.json / metrics.json）
 * @param {string} [dir] 数据目录（测试可传临时目录）
 */
export function loadDataFile(name, dir = DATA_DIR) {
  const file = join(dir, name);
  if (!existsSync(file)) return null;
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch {
    return null;
  }
}

/**
 * 读取雷达数据。两个文件都合法时返回对象，否则对应字段为 null。
 * @param {string} [dir] 数据目录（测试可传临时目录）
 */
export function loadRadarData(dir = DATA_DIR) {
  return {
    report: loadDataFile('report.json', dir),
    metrics: loadDataFile('metrics.json', dir),
  };
}
