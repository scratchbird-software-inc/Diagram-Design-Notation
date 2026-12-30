#!/usr/bin/env node
// Design checks for the built website (website review, section 9 and 11). Loads pages in a real browser at eight widths in the dark and
// light themes and writes a Markdown report. It only reports; it fixes nothing.
//
// Usage: node tooling/website/design-check.mjs <baseUrl> <reportPath> [--jobs 4] [--max-pages 150] [--widths 360,390,...] [--themes dark,light]
//   <baseUrl>   where website/ is served, for example http://127.0.0.1:8793 (python3 -m http.server 8793 --bind 127.0.0.1 in website/)
// Needs only the Playwright already installed under .work (run it from the repository root).
// The pages are every .html file under website/, except download/**, modules/** and gallery/views/**. When there are more than
// --max-pages of them, an even sample (every n-th page of the sorted list) is used; the report says so.
// Checks that need only one look per page (missing local files, alt text, images without dimensions, focus) run once per page at
// 1280 wide, in each theme; the others run at every width and theme.
import {pathToFileURL} from 'node:url';
import {join, relative, sep, dirname} from 'node:path';
import {readdirSync, existsSync, statSync, writeFileSync, mkdirSync} from 'node:fs';

const {chromium} = await import(pathToFileURL(join(process.cwd(), '.work/tools/browser/node_modules/playwright/index.mjs')));
const args = process.argv.slice(2);
const positional = args.filter((a, i) => !a.startsWith('--') && !(i > 0 && args[i - 1].startsWith('--') && ['--jobs', '--max-pages', '--widths', '--themes'].includes(args[i - 1])));
const option = (name, fallback) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : fallback; };
const [baseUrl, reportPath] = positional;
if (!baseUrl || !reportPath) { console.error('Usage: node tooling/website/design-check.mjs <baseUrl> <reportPath> [--jobs 4] [--max-pages 150]'); process.exit(2); }
const JOBS = Number(option('--jobs', 4)), MAX_PAGES = Number(option('--max-pages', 150));
const WIDTHS = option('--widths', '360,390,768,1024,1280,1440,1920,2560').split(',').map(Number);
const THEMES = option('--themes', 'dark,light').split(',');
const ONCE_WIDTH = WIDTHS.includes(1280) ? 1280 : WIDTHS[Math.floor(WIDTHS.length / 2)];
const siteRoot = join(process.cwd(), 'website');

function allPages(dir = siteRoot, out = []) {
  for (const name of readdirSync(dir).sort()) {
    const full = join(dir, name), rel = relative(siteRoot, full).split(sep).join('/');
    if (statSync(full).isDirectory()) {
      if (rel === 'download' || rel === 'modules' || rel === 'gallery/views') continue;
      allPages(full, out);
    } else if (name.endsWith('.html')) out.push(rel);
  }
  return out;
}
const everything = allPages();
let pages = everything, sampled = false;
if (everything.length > MAX_PAGES) {
  sampled = true;
  pages = Array.from({length: MAX_PAGES}, (_, i) => everything[Math.floor(i * everything.length / MAX_PAGES)]);
}

const findings = new Map(); // key -> {kind, page, detail, where:Set}
function add(kind, page, detail, where) {
  const key = kind + '|' + page + '|' + detail;
  if (!findings.has(key)) findings.set(key, {kind, page, detail, where: new Set()});
  findings.get(key).where.add(where);
}

// Runs in the page. Returns lists of problems found at this width and theme.
function inPage({once}) {
  const out = [];
  const visible = el => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; };
  const describe = el => {
    let s = el.tagName.toLowerCase();
    if (el.id) s += '#' + el.id;
    else if (el.className && typeof el.className === 'string') s += '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.');
    const t = (el.textContent || el.getAttribute('aria-label') || el.getAttribute('alt') || '').trim().replace(/\s+/g, ' ').slice(0, 40);
    return t ? `${s} "${t}"` : s;
  };
  const de = document.documentElement;
  if (de.scrollWidth > innerWidth + 1) {
    let worst = null;
    for (const el of document.body.querySelectorAll('*')) { const r = el.getBoundingClientRect(); if (r.right > innerWidth + 1 && r.width > 0 && visible(el) && (!worst || r.right > worst.right)) worst = {el, right: r.right}; }
    out.push(['horizontal-overflow', `page is ${de.scrollWidth}px wide in ${innerWidth}px` + (worst ? `; widest: ${describe(worst.el)}` : '')]);
  }
  const clipped = new Set();
  for (const el of document.body.querySelectorAll('*')) {
    if (clipped.size >= 8) break;
    const s = getComputedStyle(el);
    if ((s.overflowX === 'hidden' || s.overflowX === 'clip') && el.scrollWidth > el.clientWidth + 1 && el.clientWidth > 0 && visible(el) && (el.textContent || '').trim()
        && s.textOverflow !== 'ellipsis' && s.clipPath === 'none' && !el.closest('[aria-hidden="true"], .sr-only') && !/^(svg|img|canvas)$/i.test(el.tagName)) clipped.add(describe(el));
  }
  for (const c of clipped) out.push(['text-clipped', c]);
  const wrapped = new Set();
  for (const el of document.querySelectorAll('a, button, summary, [role=button], [role=tab]')) {
    if (wrapped.size >= 8) break;
    if (!visible(el)) continue;
    // One text node at a time: a control that shows a name and an identifier in two blocks is two words on two lines, not a split word.
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const text = (node.textContent || '').trim();
      if (!text || /\s/.test(text) || text.length < 4 || text.length > 80) continue;
      // A line may end at a hyphen, a dot or a slash (those are places to break). It must not end between two letters or digits.
      const raw = node.textContent, at = raw.indexOf(text), range = document.createRange();
      let split = false;
      for (let i = 1; i < text.length && !split; i++) {
        if (!/[A-Za-z0-9\u00C0-\uFFFF]/.test(text[i - 1]) || !/[A-Za-z0-9\u00C0-\uFFFF]/.test(text[i])) continue;
        range.setStart(node, at + i - 1); range.setEnd(node, at + i);
        const a = range.getClientRects()[0]; range.setStart(node, at + i); range.setEnd(node, at + i + 1);
        const b = range.getClientRects()[0];
        if (a && b && b.top > a.top + 4) split = true;
      }
      if (split) { wrapped.add(describe(el)); break; }
    }
  }
  for (const w of wrapped) out.push(['word-split-in-control', w]);
  const broken = new Set();
  for (const img of document.images) {
    if (broken.size >= 8) break;
    if (img.complete && img.naturalWidth === 0 && (img.currentSrc || img.src)) broken.add((img.getAttribute('src') || '').slice(0, 70));
  }
  for (const b of broken) out.push(['broken-image', b]);
  const small = new Set();
  for (const el of document.querySelectorAll('a[href], button, input:not([type=hidden]), select, summary, [role=button], [role=tab]')) {
    if (small.size >= 10) break;
    if (!visible(el) || el.closest('[hidden]') || el.classList.contains('skip-link')) continue;
    const s = getComputedStyle(el);
    if (el.tagName === 'A' && s.display === 'inline') continue; // a link inside a sentence is exempt from the target-size rule
    const r = el.getBoundingClientRect();
    if (r.width < 23.5 || r.height < 23.5) small.add(`${describe(el)} ${Math.round(r.width)}x${Math.round(r.height)}`);
  }
  for (const t of small) out.push(['touch-target-under-24px', t]);
  if (once) {
    const noalt = [...document.images].filter(i => !i.hasAttribute('alt')).slice(0, 6);
    for (const i of noalt) out.push(['image-without-alt', (i.getAttribute('src') || '').slice(0, 70)]);
    for (const el of document.querySelectorAll('svg[role=img]:not([aria-label]):not([aria-labelledby])')) out.push(['svg-image-without-label', describe(el)]);
    const nodim = [...document.images].filter(i => !(i.hasAttribute('width') && i.hasAttribute('height')) && !i.hasAttribute('data-brand') && !i.closest('.pg-tile-art, .category-art, .role-symbol, .view-frame, .pg-detail-art')).slice(0, 6);  // logos are sized by the stylesheet; these pictures sit in boxes whose size the stylesheet fixes
    for (const i of nodim) out.push(['image-without-width-height', (i.getAttribute('src') || '').slice(0, 70)]);
    const links = [...new Set([...document.querySelectorAll('a[href]')].map(a => a.href))].filter(h => h.startsWith(location.origin));
    out.push(['__links', links]);
    // Focus visibility: focus each of the first controls and look for any change of outline or shadow.
    const controls = [...document.querySelectorAll('a[href], button')].filter(e => visible(e) && !e.closest('[hidden]')).slice(0, 50);
    const bad = [];
    for (const el of controls) {
      const sig = () => { const s = getComputedStyle(el); return [s.outlineStyle, s.outlineWidth, s.outlineColor, s.boxShadow, s.borderColor, s.backgroundColor, s.textDecorationLine, s.color].join('|'); };
      const before = sig();
      el.focus({focusVisible: true});
      const after = sig();
      const s = getComputedStyle(el);
      const hasOutline = s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0;
      if (document.activeElement === el && !hasOutline && before === after) bad.push(describe(el));
      el.blur();
      if (bad.length >= 6) break;
    }
    for (const b of bad) out.push(['focus-not-visible', b]);
  }
  return out;
}

let done = 0, total = pages.length * WIDTHS.length * THEMES.length;
const linkChecked = new Map();
const linkIssues = new Map();
function localFile(url) {
  const u = new URL(url);
  let p = decodeURIComponent(u.pathname);
  if (p.endsWith('/')) p += 'index.html';
  return join(siteRoot, p);
}

const browser = await chromium.launch();
const queue = [];
for (const page of pages) for (const theme of THEMES) for (const width of WIDTHS) queue.push({page, theme, width});

async function worker() {
  const contexts = new Map();
  while (queue.length) {
    const job = queue.shift();
    if (!job) break;
    const ckey = job.width;
    if (!contexts.has(ckey)) contexts.set(ckey, await browser.newContext({viewport: {width: job.width, height: 900}}));
    const ctx = contexts.get(ckey);
    const tab = await ctx.newPage();
    const where = `${job.width} ${job.theme}`;
    try {
      await tab.addInitScript(() => {
        window.__cls = 0;
        try { new PerformanceObserver(list => { for (const e of list.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({type: 'layout-shift', buffered: true}); } catch {}
      });
      const response = await tab.goto(`${baseUrl}/${job.page}?theme=${job.theme}`, {waitUntil: 'load', timeout: 45000});
      if (!response || response.status() >= 400) add('page-did-not-load', job.page, `http ${response?.status()}`, where);
      else {
        await tab.evaluate(async () => { for (let y = 0; y < Math.min(document.body.scrollHeight, 12000); y += 600) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 40)); } window.scrollTo(0, 0); });
        await tab.waitForTimeout(500);
        const once = job.width === ONCE_WIDTH;
        const result = await tab.evaluate(inPage, {once});
        for (const [kind, detail] of result) {
          if (kind === '__links') {
            if (!linkChecked.has(job.page)) {
              linkChecked.set(job.page, true);
              for (const href of detail) {
                const file = localFile(href);
                if (!existsSync(file)) { const key = job.page + '|' + href; if (!linkIssues.has(key)) { linkIssues.set(key, 1); add('link-to-missing-local-file', job.page, href.replace(baseUrl, '').split('#')[0].split('?')[0], where); } }
              }
            }
          } else add(kind, job.page, detail, where);
        }
        const cls = await tab.evaluate(() => window.__cls);
        if (cls > 0.1) add('layout-shift-over-0.1', job.page, `CLS ${cls.toFixed(3)}`, where);
      }
    } catch (error) {
      add('page-error', job.page, String(error.message).split('\n')[0].slice(0, 100), where);
    }
    await tab.close();
    done++;
    if (done % 100 === 0) console.error(`${done}/${total}`);
  }
  for (const c of contexts.values()) await c.close();
}
await Promise.all(Array.from({length: JOBS}, worker));
await browser.close();

const byKind = new Map();
for (const f of findings.values()) { if (!byKind.has(f.kind)) byKind.set(f.kind, []); byKind.get(f.kind).push(f); }
const ranked = [...byKind.entries()].map(([kind, list]) => ({kind, list, pages: new Set(list.map(f => f.page)).size})).sort((a, b) => b.pages - a.pages || b.list.length - a.list.length);
const md = [];
md.push('# Design check report', '');
md.push(`Base URL: ${baseUrl}. Generated by tooling/website/design-check.mjs.`, '');
md.push(`Pages: ${pages.length} of ${everything.length} (${sampled ? `SAMPLED: more than ${MAX_PAGES} pages exist, so every n-th page of the sorted list was taken` : 'all of them'}). Excluded: download/**, modules/**, gallery/views/**.`);
md.push(`Widths: ${WIDTHS.join(', ')}. Themes: ${THEMES.join(', ')}. Page loads: ${total}.`);
md.push(`Checks that look at a page once (missing local files, alt text, images without width and height, keyboard focus on the first 50 links and buttons) ran at ${ONCE_WIDTH} wide only. Link checks look at files on disk and ignore fragments. Focus is judged by any change of outline, shadow, colour or underline when a control is focused.`, '');
md.push('## Kinds of finding, most widespread first', '', '| # | Kind | Pages affected | Findings |', '|---|---|---|---|');
ranked.forEach((r, i) => md.push(`| ${i + 1} | ${r.kind} | ${r.pages} | ${r.list.length} |`));
if (!ranked.length) md.push('| | none | 0 | 0 |');
md.push('');
for (const r of ranked) {
  md.push(`## ${r.kind}`, '', `${r.pages} page(s), ${r.list.length} distinct finding(s). Up to 12 shown.`, '');
  const shown = r.list.slice().sort((a, b) => b.where.size - a.where.size).slice(0, 12);
  for (const f of shown) md.push(`- \`${f.page}\`: ${f.detail.replace(/`/g, "'")} (${[...f.where].slice(0, 6).join('; ')}${f.where.size > 6 ? `; +${f.where.size - 6} more` : ''})`);
  md.push('');
}
mkdirSync(dirname(reportPath), {recursive: true});
writeFileSync(reportPath, md.join('\n'));
console.log(`design-check: ${pages.length} pages${sampled ? ' (sampled from ' + everything.length + ')' : ''}, ${total} loads, ${findings.size} findings in ${ranked.length} kinds; top: ${ranked.slice(0, 3).map(r => r.kind + ' (' + r.pages + ' pages)').join(', ') || 'none'}; report ${reportPath}`);
