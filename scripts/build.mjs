// Lanxu Icons 镜像构建脚本（零依赖，Node 18+）
import { readFile, writeFile, mkdir, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
const ROOT = process.cwd();
const REPO = 'Valiumlove/lanxu-icons';
const CDN = `https://cdn.jsdelivr.net/gh/${REPO}@main`;
const CONCURRENCY = 8;
const RETRIES = 3;
async function fetchBuf(url, timeoutMs = 45000) {
  let lastErr;
  for (let i = 0; i < RETRIES; i++) {
    try {
      const ctl = new AbortController();
      const t = setTimeout(() => ctl.abort(), timeoutMs);
      const res = await fetch(url, { signal: ctl.signal, redirect: 'follow', headers: { 'user-agent': 'lanxu-icons-build/1.0' } });
      clearTimeout(t);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return Buffer.from(await res.arrayBuffer());
    } catch (e) { lastErr = e; await new Promise(r => setTimeout(r, 1000 * (i + 1))); }
  }
  throw lastErr;
}
async function pool(items, size, fn) {
  const out = new Array(items.length);
  let next = 0;
  async function worker() { while (next < items.length) { const i = next++; out[i] = await fn(items[i], i); } }
  await Promise.all(Array.from({ length: Math.min(size, items.length) }, worker));
  return out;
}
function fileNameFor(url, used) {
  let base = decodeURIComponent(path.basename(new URL(url).pathname)) || 'icon.png';
  if (!/\.(png|jpg|jpeg|gif|webp|svg)$/i.test(base)) base += '.png';
  base = base.replace(/[\\/:*?"<>|]/g, '_');
  if (!used.has(base)) { used.add(base); return base; }
  const ext = path.extname(base);
  const stem = base.slice(0, base.length - ext.length);
  let n = 2;
  while (used.has(`${stem}-${n}${ext}`)) n++;
  const name = `${stem}-${n}${ext}`;
  used.add(name);
  return name;
}
const sets = JSON.parse(await readFile(path.join(ROOT, 'config/sets.json'), 'utf8'));
await mkdir(path.join(ROOT, 'sets'), { recursive: true });
await mkdir(path.join(ROOT, 'icons'), { recursive: true });
const results = [];
for (const set of sets) {
  const label = `${set.id} (${set.name})`;
  try {
    const raw = await fetchBuf(set.source);
    const upstream = JSON.parse(raw.toString('utf8'));
    const icons = Array.isArray(upstream.icons) ? upstream.icons : [];
    if (!icons.length) throw new Error('上游 icons 为空');
    const dir = path.join(ROOT, 'icons', set.id);
    const tmpDir = path.join(ROOT, 'icons', `.tmp-${set.id}`);
    await rm(tmpDir, { recursive: true, force: true });
    await mkdir(tmpDir, { recursive: true });
    const used = new Set();
    const files = icons.map(ic => fileNameFor(String(ic.url), used));
    await pool(icons, CONCURRENCY, async (ic, i) => {
      const buf = await fetchBuf(String(ic.url), 60000);
      await writeFile(path.join(tmpDir, files[i]), buf);
    });
    await rm(dir, { recursive: true, force: true });
    const { rename } = await import('node:fs/promises');
    await rename(tmpDir, dir);
    const outIcons = icons.map((ic, i) => ({ name: String(ic.name ?? ''), url: `${CDN}/icons/${set.id}/${encodeURIComponent(files[i])}` }));
    const out = { name: set.name, icons: outIcons };
    await writeFile(path.join(ROOT, 'sets', `${set.id}.json`), JSON.stringify(out, null, 1) + '\n');
    results.push({ ...set, ok: true, count: outIcons.length });
    console.log(`OK   ${label}: ${outIcons.length} icons`);
  } catch (e) {
    const hasPrev = existsSync(path.join(ROOT, 'sets', `${set.id}.json`));
    let prevCount = 0;
    if (hasPrev) { try { prevCount = JSON.parse(await readFile(path.join(ROOT, 'sets', `${set.id}.json`), 'utf8')).icons.length; } catch {} }
    results.push({ ...set, ok: false, carriedOver: hasPrev, count: prevCount, error: String(e && e.message || e) });
    console.log(`FAIL ${label}: ${e && e.message || e}`);
  }
}
const okSets = results.filter(r => r.ok || r.carriedOver);
const index = { name: 'Lanxu Icons', site: 'https://lanxu-space.pages.dev', updated: new Date().toISOString(), totalSets: okSets.length, totalIcons: okSets.reduce((a, r) => a + r.count, 0), sets: okSets.map(r => ({ id: r.id, name: r.name, author: r.author, repositoryUrl: r.repositoryUrl, iconCount: r.count, subscribe: { jsdelivr: `${CDN}/sets/${r.id}.json`, raw: `https://raw.githubusercontent.com/${REPO}/main/sets/${r.id}.json` } })) };
await writeFile(path.join(ROOT, 'index.json'), JSON.stringify(index, null, 1) + '\n');
const readmePath = path.join(ROOT, 'README.md');
if (existsSync(readmePath)) {
  const md = await readFile(readmePath, 'utf8');
  const rows = okSets.map(r => `| ${r.name} | ${r.author} | ${r.count} | [jsDelivr](${CDN}/sets/${r.id}.json) · [raw](https://raw.githubusercontent.com/${REPO}/main/sets/${r.id}.json) |`).join('\n');
  const table = `| 图标集 | 原作者 | 图标数 | 订阅链接 |\n| --- | --- | ---: | --- |\n${rows}\n\n共 ${index.totalSets} 套、${index.totalIcons} 个图标 · 更新于 ${index.updated.slice(0, 10)}`;
  const replaced = md.replace(/<!-- SETS:START -->[\s\S]*?<!-- SETS:END -->/, `<!-- SETS:START -->\n${table}\n<!-- SETS:END -->`);
  if (replaced !== md) await writeFile(readmePath, replaced);
}
const failed = results.filter(r => !r.ok);
console.log(`完成：${results.filter(r => r.ok).length} 套成功，${failed.filter(r => r.carriedOver).length} 套沿用旧版，${failed.filter(r => !r.carriedOver).length} 套缺席；共 ${index.totalIcons} 个图标。`);
if (failed.length) { console.log('失败明细：'); for (const f of failed) console.log(`- ${f.id}: ${f.error}`); }
