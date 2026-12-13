// Lanxu Icons 构建脚本 v4（冻结版，零依赖，Node 18+）
// 2026-12-13 起图标集冻结：不再抓取任何上游，全部以仓库内已保存的
// sets/<id>.json 与 icons/<id>/ 为准，仅重建 index.json 与 README 表格。
// config/sets.json 中尚无本地文件的条目（如 lodepuly-flags）会被跳过，
// 补种本地文件后重新运行即可纳入。
import { readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
const ROOT = process.cwd();
const REPO = 'Valiumlove/lanxu-icons';
const RAW = `https://raw.githubusercontent.com/${REPO}/main`;
const sets = JSON.parse(await readFile(path.join(ROOT, 'config/sets.json'), 'utf8'));
const okSets = [];
for (const set of sets) {
  const file = path.join(ROOT, 'sets', `${set.id}.json`);
  if (!existsSync(file)) { console.log(`SKIP ${set.id} (${set.name}): 无本地文件`); continue; }
  const data = JSON.parse(await readFile(file, 'utf8'));
  const count = Array.isArray(data.icons) ? data.icons.length : 0;
  okSets.push({ id: set.id, name: set.name, count });
  console.log(`OK   ${set.id} (${set.name}): ${count} icons`);
}
const index = { name: 'Lanxu Icons', site: 'https://lanxu-space.pages.dev', updated: new Date().toISOString(), totalSets: okSets.length, totalIcons: okSets.reduce((a, r) => a + r.count, 0), sets: okSets.map(r => ({ id: r.id, name: r.name, iconCount: r.count, subscribe: { raw: `${RAW}/sets/${r.id}.json` } })) };
await writeFile(path.join(ROOT, 'index.json'), JSON.stringify(index, null, 1) + '\n');
const readmePath = path.join(ROOT, 'README.md');
if (existsSync(readmePath)) {
  const md = await readFile(readmePath, 'utf8');
  const rows = okSets.map(r => `| ${r.name} | Valiumlove | ${r.count} | [订阅链接](${RAW}/sets/${r.id}.json) |`).join('\n');
  const table = `| 图标集 | 作者 | 图标数 | 订阅链接 |\n| --- | --- | ---: | --- |\n${rows}\n\n共 ${index.totalSets} 套、${index.totalIcons} 个图标 · 更新于 ${index.updated.slice(0, 10)}`;
  const replaced = md.replace(/<!-- SETS:START -->[\s\S]*?<!-- SETS:END -->/, `<!-- SETS:START -->\n${table}\n<!-- SETS:END -->`);
  if (replaced !== md) await writeFile(readmePath, replaced);
}
console.log(`完成（冻结模式，未抓取上游）：共 ${index.totalSets} 套、${index.totalIcons} 个图标。`);
