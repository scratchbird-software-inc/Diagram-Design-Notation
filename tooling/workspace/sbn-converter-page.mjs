import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { root } from './context.mjs';

// The converter is a tool like the viewer, designer and verifier, so it takes its look from the same sources: the interface theme colours and the brand marks.
const built = join(root, '.work/builds/sbn/sbn/packages');
const { uiThemeColours, UI_THEME_NAMES } = await import(pathToFileURL(join(built, 'viewer/src/ui-theme.js')));
const { sbnLogoDataURL, sbnLogoDarkDataURL } = await import(pathToFileURL(join(built, 'standalone/src/brand.js')));
const themeCss = UI_THEME_NAMES.map(name => `[data-sbn-ui-theme="${name}"]{${Object.entries(uiThemeColours(name)).map(([k, v]) => `--sbn-ui-${k}:${v}`).join(';')};color-scheme:${/dark|midnight/.test(name) ? 'dark' : 'light'}}`).join('\n');

const messages = JSON.parse(readFileSync(join(root, 'project/sbn/assets/languages/en/converter.json'), 'utf8'));
const esc = value => String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const T = key => esc(messages[key]), K = (key, attribute) => `data-sbn-i18n${attribute ? '-' + attribute : ''}="${key}"`;

/** The standalone converter: one self-contained page with the converters inside, separate from the viewer and designer. */
export function converterPage({ library, notice, scriptNotice }) {
 const css = `${themeCss}
*{box-sizing:border-box}[hidden]{display:none!important}body{margin:0;font:14px/1.5 Inter,system-ui,sans-serif;background:var(--sbn-ui-bg);color:var(--sbn-ui-text)}
.app-bar{display:flex;flex-wrap:wrap;align-items:center;gap:14px;padding:6px 14px;min-height:48px;background:var(--sbn-ui-surface);border-bottom:1px solid var(--sbn-ui-border)}
.app-brand{display:flex;align-items:center;gap:9px;color:inherit;text-decoration:none}.app-brand img{width:22px;height:22px}.app-logo-dark{display:none}[data-sbn-ui-theme=dark] .app-logo-light,[data-sbn-ui-theme=midnight] .app-logo-light,[data-sbn-ui-theme=contrast-dark] .app-logo-light{display:none}[data-sbn-ui-theme=dark] .app-logo-dark,[data-sbn-ui-theme=midnight] .app-logo-dark,[data-sbn-ui-theme=contrast-dark] .app-logo-dark{display:inline}
.app-brand h1{margin:0;font-size:14px;letter-spacing:-.03em;font-weight:700;line-height:1.2;white-space:nowrap}.app-brand small{display:block;font-size:10px;color:var(--sbn-ui-muted)}
.app-mode-links{display:flex;gap:2px;border:1px solid var(--sbn-ui-border);border-radius:9px;padding:2px;background:var(--sbn-ui-input)}.app-mode-links a{padding:5px 10px;border-radius:7px;color:var(--sbn-ui-muted);text-decoration:none;font-size:12px}.app-mode-links a:hover{color:var(--sbn-ui-text)}.app-mode-links a[aria-current=page]{background:var(--sbn-ui-accent);color:var(--sbn-ui-accent-text);font-weight:650}
.lang{margin-inline-start:auto;display:flex;align-items:center;gap:8px;font-size:12px}
main{max-width:1180px;margin:0 auto;padding:16px 20px}p.lead{margin:.2rem 0 1rem;color:var(--sbn-ui-muted)}
.bar{display:flex;flex-wrap:wrap;gap:10px;align-items:end;margin:0 0 12px}label{display:block;font-weight:600;font-size:.85rem}select,textarea,button{font:inherit;color:var(--sbn-ui-text);background:var(--sbn-ui-input);border:1px solid var(--sbn-ui-border);border-radius:9px}
select,button{padding:7px 12px;min-height:36px}button{cursor:pointer}button:hover:not(:disabled){border-color:var(--sbn-ui-accent)}button[data-primary]{background:var(--sbn-ui-accent);color:var(--sbn-ui-accent-text);border-color:var(--sbn-ui-accent);font-weight:650}button:disabled{opacity:.5;cursor:not-allowed}
:focus-visible{outline:3px solid var(--sbn-ui-accent);outline-offset:2px}.cols{display:grid;grid-template-columns:1fr 1fr;gap:16px}@media(max-width:800px){.cols{grid-template-columns:1fr}}
textarea{width:100%;min-height:340px;padding:10px;font:13px/1.45 ui-monospace,SFMono-Regular,Menlo,monospace;resize:vertical;direction:ltr;text-align:left}
.status{margin:12px 0;font-weight:600}.report{background:var(--sbn-ui-surface);border:1px solid var(--sbn-ui-border);border-radius:10px;padding:10px 16px}.report ul{margin:.4rem 0;padding-inline-start:1.2rem}
.muted{color:var(--sbn-ui-muted)}.next{margin-top:14px;padding:10px 14px;background:var(--sbn-ui-surface);border:1px solid var(--sbn-ui-border);border-inline-start:4px solid var(--sbn-ui-accent);border-radius:10px}`;
 const page = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${T('converter.title')}</title>${notice}<style>${css}</style></head>
<body data-sbn-ui-theme="light"><script>(()=>{const q=new URLSearchParams(location.search).get('theme'),names=${JSON.stringify(UI_THEME_NAMES)},m=x=>matchMedia(x).matches;document.body.dataset.sbnUiTheme=names.includes(q)?q:m('(prefers-contrast:more)')?(m('(prefers-color-scheme:dark)')?'contrast-dark':'contrast-light'):m('(prefers-color-scheme:dark)')?'dark':'light';})();</script>
<header class="app-bar"><a class="app-brand" href="../index.html"><img class="app-logo-light" src="${sbnLogoDataURL}" alt="SBN" width="22" height="22"><img class="app-logo-dark" src="${sbnLogoDarkDataURL}" alt="SBN" width="22" height="22"><span><h1 ${K('converter.title')}>${T('converter.title')}</h1><small ${K('converter.brand')}>${T('converter.brand')}</small></span></a>
<nav class="app-mode-links" aria-label="${T('converter.nav.label')}" ${K('converter.nav.label', 'aria-label')}><a href="sbn-viewer.html" ${K('converter.nav.viewer')}>${T('converter.nav.viewer')}</a><a href="sbn-visual-designer.html" ${K('converter.nav.designer')}>${T('converter.nav.designer')}</a><a href="sbn-verifier.html" ${K('converter.nav.verifier')}>${T('converter.nav.verifier')}</a><a href="sbn-converter.html" aria-current="page" ${K('converter.nav.converter')}>${T('converter.nav.converter')}</a></nav>
<label class="lang" hidden><span ${K('converter.language')}>${T('converter.language')}</span> <select data-language aria-label="${T('converter.language')}" ${K('converter.language', 'aria-label')}></select></label></header>
<main>
<p class="lead" ${K('converter.tagline')}>${T('converter.tagline')}</p>
<div class="bar"><div><label for="notation" ${K('converter.notation')}>${T('converter.notation')}</label><select id="notation"><option value="mermaid" ${K('converter.notation.mermaid')}>${T('converter.notation.mermaid')}</option><option value="dot" ${K('converter.notation.dot')}>${T('converter.notation.dot')}</option><option value="plantuml" ${K('converter.notation.plantuml')}>${T('converter.notation.plantuml')}</option><option value="structurizr" ${K('converter.notation.structurizr')}>${T('converter.notation.structurizr')}</option><option value="bpmn" ${K('converter.notation.bpmn')}>${T('converter.notation.bpmn')}</option><option value="graphml" ${K('converter.notation.graphml')}>${T('converter.notation.graphml')}</option><option value="drawio" ${K('converter.notation.drawio')}>${T('converter.notation.drawio')}</option><option value="ids" ${K('converter.notation.ids')}>${T('converter.notation.ids')}</option><option value="csv-events" ${K('converter.notation.csv-events')}>${T('converter.notation.csv-events')}</option><option value="xes" ${K('converter.notation.xes')}>${T('converter.notation.xes')}</option><option value="bcf" ${K('converter.notation.bcf')}>${T('converter.notation.bcf')}</option></select></div>
<div id="event-opts" class="bar" hidden><div><label for="view" ${K('converter.view')}>${T('converter.view')}</label><select id="view"><option value="discovery" ${K('converter.view.discovery')}>${T('converter.view.discovery')}</option><option value="conformance" ${K('converter.view.conformance')}>${T('converter.view.conformance')}</option><option value="performance" ${K('converter.view.performance')}>${T('converter.view.performance')}</option></select></div><div id="map-row"><label for="map" ${K('converter.map')}>${T('converter.map')}</label><input id="map" type="text" size="44" spellcheck="false" placeholder="${T('converter.map.placeholder')}" ${K('converter.map.placeholder', 'placeholder')}></div></div>
<button type="button" id="open" ${K('converter.open')}>${T('converter.open')}</button><input type="file" id="file" accept=".mmd,.dot,.gv,.puml,.plantuml,.pu,.dsl,.bpmn,.graphml,.drawio,.dio,.ids,.xes,.csv,.bcf,.bcfzip,.zip,.xml,.md,.txt,text/plain" hidden>
<button type="button" id="convert" data-primary ${K('converter.convert')}>${T('converter.convert')}</button></div>
<div class="cols"><div><label for="input" ${K('converter.input')}>${T('converter.input')}</label><textarea id="input" spellcheck="false" placeholder="${T('converter.input.placeholder')}" ${K('converter.input.placeholder', 'placeholder')}></textarea></div>
<div><label for="output" ${K('converter.output')}>${T('converter.output')}</label><textarea id="output" spellcheck="false" readonly></textarea>
<div class="bar" style="margin-top:8px"><button type="button" id="copy" disabled ${K('converter.copy')}>${T('converter.copy')}</button><button type="button" id="download" disabled ${K('converter.download')}>${T('converter.download')}</button></div></div></div>
<p class="status" id="status" role="status" aria-live="polite"></p>
<section class="report" id="report" aria-labelledby="report-title" hidden><h2 id="report-title" style="margin:.2rem 0;font-size:1.05rem" ${K('converter.report')}>${T('converter.report')}</h2><div id="report-body"></div></section>
<p class="muted" id="supported"></p>
<p class="next" ${K('converter.next')}>${T('converter.next')}</p>
<section class="export" aria-labelledby="export-title"><h2 id="export-title" style="font-size:1.05rem" ${K('converter.export.title')}>${T('converter.export.title')}</h2>
<label for="sbn-in" ${K('converter.export.input')}>${T('converter.export.input')}</label><textarea id="sbn-in" spellcheck="false" style="min-height:160px" placeholder="${T('converter.export.input.placeholder')}" ${K('converter.export.input.placeholder', 'placeholder')}></textarea>
<div class="bar" style="margin-top:8px"><div><label for="export-format" ${K('converter.export.format')}>${T('converter.export.format')}</label><select id="export-format"><option value="ids" ${K('converter.notation.ids')}>${T('converter.notation.ids')}</option><option value="csv-events" ${K('converter.notation.csv-events')}>${T('converter.notation.csv-events')}</option><option value="xes" ${K('converter.notation.xes')}>${T('converter.notation.xes')}</option><option value="bcf" ${K('converter.export.bcf')}>${T('converter.export.bcf')}</option></select></div><button type="button" id="export" data-primary ${K('converter.export.button')}>${T('converter.export.button')}</button></div>
<p class="status" id="export-status" role="status" aria-live="polite"></p>
<section class="report" id="export-report" hidden><div id="export-report-body"></div></section></section>
</main>
<script>${scriptNotice}(()=>{let converters;globalThis.SBN_REGISTER_CONVERTER=c=>{converters=c;};globalThis.SBN_CONVERTERS=()=>converters;})();</script>
<script>${library.replace(/<\/script/gi, '<\\/script')}</script>
<script src="sbn-languages.js"></script>
<script>${'(' + converterPageScript.toString() + ')(' + JSON.stringify(messages) + ');'}</script>
</body></html>
`;
 return page;
}

/** The page's behaviour, serialized into the page. Interface text comes from the (optional) language pack; the page
 * works in English without it. */
function converterPageScript(english) {
 'use strict';
 const $ = id => document.getElementById(id), languageKey = 'sbn.language.v1';
 let messages = {}, locale = 'en', lastSbn = '', sourceBytes;
 const index = () => Array.isArray(window.SBN_LANGUAGES) ? window.SBN_LANGUAGES : [];
 const parts = tag => { try { const m = new Intl.Locale(tag).maximize(); return { language: m.language, script: m.script || '' }; } catch { return undefined; } };
 const match = tag => {
  if (!tag) return undefined;
  const available = index().map(entry => entry.locale), exact = available.find(a => a.toLowerCase() === tag.toLowerCase());
  if (exact) return exact;
  const wanted = parts(tag); if (!wanted) return undefined;
  const same = available.filter(a => parts(a)?.language === wanted.language);
  return same.find(a => parts(a)?.script === wanted.script) || (wanted.language === 'zh' ? undefined : same[0]);
 };
 const wanted = () => { let saved = null; try { saved = localStorage.getItem(languageKey); } catch { /* optional */ } return match(saved) || match(new URLSearchParams(location.search).get('lang')) || (navigator.languages || []).map(match).find(Boolean) || 'en'; };
 const t = (key, params = {}) => (messages[key] ?? english[key] ?? key).replace(/\{(\w+)\}/g, (whole, name) => name in params ? String(params[name]) : whole);
 const apply = () => {
  for (const el of document.querySelectorAll('[data-sbn-i18n]')) { el.dataset.def ??= el.textContent; el.textContent = messages[el.dataset.sbnI18n] ?? el.dataset.def; }
  for (const [attribute, store] of [['aria-label', 'defAriaLabel'], ['placeholder', 'defPlaceholder']]) for (const el of document.querySelectorAll(`[data-sbn-i18n-${attribute}]`)) { el.dataset[store] ??= el.getAttribute(attribute) || ''; el.setAttribute(attribute, messages[el.getAttribute(`data-sbn-i18n-${attribute}`)] ?? el.dataset[store]); }
  document.documentElement.lang = locale; document.documentElement.dir = index().find(e => e.locale === locale)?.direction || 'ltr';
  document.title = t('converter.title'); showSupported();
 };
 const use = async next => { const loaded = next === 'en' ? {} : await window.SBN_LOAD_LANGUAGE?.(next); if (next !== 'en' && !loaded) { locale = 'en'; messages = {}; } else { locale = next; messages = loaded; } apply(); relabel(); const select = document.querySelector('[data-language]'); if (select) select.value = locale; render(); };
 const converters = () => globalThis.SBN_CONVERTERS?.();
 const notation = () => $('notation').value, notationName = () => t('converter.notation.' + notation());
 const showSupported = () => { const c = converters(); if (notation() === 'bcf') { $('supported').textContent = c ? t('converter.supported.bcf') : ''; $('input').placeholder = t('converter.input.placeholder.bcf'); return; } $('supported').textContent = !c ? '' : notation() === 'dot' ? t('converter.supported.dot') : notation() === 'plantuml' ? t('converter.supported.plantuml') : notation() === 'structurizr' ? t('converter.supported.structurizr') : notation() === 'bpmn' ? t('converter.supported.bpmn') : notation() === 'graphml' ? t('converter.supported.graphml') : notation() === 'drawio' ? t('converter.supported.drawio') : notation() === 'ids' ? t('converter.supported.ids') : notation() === 'csv-events' ? t('converter.supported.csv-events') : notation() === 'xes' ? t('converter.supported.xes') : t('converter.supported', { list: c.MERMAID_TYPES.join(', ') }); $('input').placeholder = t(notation() === 'dot' ? 'converter.input.placeholder.dot' : notation() === 'plantuml' ? 'converter.input.placeholder.plantuml' : notation() === 'structurizr' ? 'converter.input.placeholder.structurizr' : notation() === 'bpmn' ? 'converter.input.placeholder.bpmn' : notation() === 'graphml' ? 'converter.input.placeholder.graphml' : notation() === 'drawio' ? 'converter.input.placeholder.drawio' : ['ids', 'csv-events', 'xes'].includes(notation()) ? 'converter.input.placeholder.' + notation() : 'converter.input.placeholder'); $('event-opts').hidden = !['csv-events', 'xes'].includes(notation()); $('map-row').hidden = notation() !== 'csv-events'; };
 let result;
 function render() {
  const body = $('report-body'), section = $('report'), status = $('status');
  body.replaceChildren();
  if (!result) { section.hidden = true; status.textContent = ''; return; }
  status.textContent = result.sbnd ? t('converter.status.converted', { notation: notationName(), diagram: result.diagram, profile: result.profile ?? '' }) : t('converter.status.nothing');
  section.hidden = false;
  if (!result.report.length) { const p = document.createElement('p'); p.textContent = t('converter.report.none'); body.append(p); return; }
  const intro = document.createElement('p'); intro.textContent = t('converter.report.intro'); body.append(intro);
  const list = document.createElement('ul');
  for (const note of result.report) { const li = document.createElement('li'), kind = t('converter.kind.' + note.kind); li.textContent = note.line ? t('converter.report.line', { line: note.line, message: note.message, kind }) : t('converter.report.item', { message: note.message, kind }); list.append(li); }
  body.append(list);
 }
 function convert() {
  if (notation() === 'bcf') return convertBinary();
  const text = $('input').value, c = converters();
  if (!text.trim()) { result = undefined; $('output').value = ''; lastSbn = ''; $('status').textContent = t('converter.status.empty'); $('report').hidden = true; $('copy').disabled = $('download').disabled = true; return; }
  result = c ? (notation() === 'dot' ? c.fromDot(text) : notation() === 'plantuml' ? c.fromPlantUml(text) : notation() === 'structurizr' ? c.fromStructurizr(text) : notation() === 'bpmn' ? c.fromBpmn(text) : notation() === 'graphml' ? c.fromGraphMl(text) : notation() === 'drawio' ? c.fromDrawio(text) : notation() === 'ids' ? c.fromIds(text) : notation() === 'csv-events' ? c.fromCsvEvents(text, { view: $('view').value, map: columnMap($('map').value) }) : notation() === 'xes' ? c.fromXes(text, { view: $('view').value }) : c.fromMermaid(text)) : { sbn: '', diagram: '', report: [{ line: 0, kind: 'unsupported', message: 'The converters did not load.' }] };
  lastSbn = result.sbnd; $('output').value = result.sbnd; $('copy').disabled = $('download').disabled = !result.sbnd; render();
 }
 const columnMap = text => Object.fromEntries(text.split(',').map(part => part.split('=')).filter(pair => pair.length >= 2 && pair[0].trim()).map(pair => [pair[0].trim(), pair.slice(1).join('=').trim()]));
 $('convert').addEventListener('click', convert);
 // BCF packages are zip files: they are read as bytes, never as text.
 function convertBinary() {
  const c = converters();
  if (!sourceBytes) { result = undefined; $('output').value = ''; lastSbn = ''; $('status').textContent = t('converter.status.empty'); $('report').hidden = true; $('copy').disabled = $('download').disabled = true; return; }
  result = c?.fromBcf ? c.fromBcf(sourceBytes) : { sbn: '', diagram: '', report: [{ line: 0, kind: 'unsupported', message: 'The converters did not load.' }] };
  lastSbn = result.sbnd; $('output').value = result.sbnd; $('copy').disabled = $('download').disabled = !result.sbnd; render();
 }
 $('input').addEventListener('input', () => { sourceBytes = undefined; });
 const exporters = { ids: ['toIds', 'exported.ids'], 'csv-events': ['toCsvEvents', 'exported.csv'], xes: ['toXes', 'exported.xes'], bcf: ['toBcf', 'issues.bcfzip', true] };
 $('export').addEventListener('click', () => {
  const text = $('sbn-in').value, c = converters(), format = $('export-format').value, status = $('export-status'), body = $('export-report-body');
  body.replaceChildren(); $('export-report').hidden = true;
  if (!text.trim()) { status.textContent = t('converter.export.empty'); return; }
  const binary = exporters[format][2] === true, out = c ? c[exporters[format][0]](text) : { text: '', report: [{ line: 0, kind: 'unsupported', message: 'The converters did not load.' }] };
  if (out.report.length) { const list = document.createElement('ul'); for (const note of out.report) { const li = document.createElement('li'), kind = t('converter.kind.' + note.kind); li.textContent = note.line ? t('converter.report.line', { line: note.line, message: note.message, kind }) : t('converter.report.item', { message: note.message, kind }); list.append(li); } body.append(list); $('export-report').hidden = false; }
  if (!(binary ? out.bytes?.length : out.text)) { status.textContent = t('converter.export.nothing'); return; }
  const link = document.createElement('a'); link.href = URL.createObjectURL(new Blob([binary ? out.bytes : out.text], { type: binary ? 'application/zip' : 'text/plain;charset=utf-8' })); link.download = exporters[format][1]; link.click(); URL.revokeObjectURL(link.href);
  status.textContent = t('converter.export.done', { name: exporters[format][1] });
 });
 $('notation').addEventListener('change', () => { if (sourceBytes) { sourceBytes = undefined; $('input').value = ''; } showSupported(); result = undefined; render(); });
 $('open').addEventListener('click', () => $('file').click());
 $('file').addEventListener('change', async () => { const file = $('file').files?.[0]; if (!file) return; if (notation() === 'bcf' || /\.(bcf|bcfzip)$/i.test(file.name)) { $('notation').value = 'bcf'; showSupported(); sourceBytes = new Uint8Array(await file.arrayBuffer()); $('input').value = t('converter.bcf.loaded', { name: file.name, size: sourceBytes.length }); $('file').value = ''; convert(); return; } $('input').value = await file.text(); $('file').value = ''; convert(); });
 $('copy').addEventListener('click', async () => { try { await navigator.clipboard.writeText(lastSbn); } catch { $('output').select(); document.execCommand?.('copy'); } $('status').textContent = t('converter.copied'); });
 $('download').addEventListener('click', () => { const link = document.createElement('a'); link.href = URL.createObjectURL(new Blob([lastSbn], { type: 'text/plain;charset=utf-8' })); link.download = 'converted.sbnd'; link.click(); URL.revokeObjectURL(link.href); });
 const select = document.querySelector('[data-language]');
 // Each language is listed by its own name, then its name in the language now shown in brackets (the browser's own language names).
 const languageLabel = (own, target) => { if (target === locale) return own; let other = ''; try { other = new Intl.DisplayNames([locale], { type: 'language' }).of(target) || ''; } catch { /* the own name alone */ } return other && other.toLowerCase() !== own.toLowerCase() ? own + ' (' + other + ')' : own; };
 const relabel = () => { if (select) for (const option of select.options) option.textContent = languageLabel(option.value === 'en' ? 'English' : index().find(entry => entry.locale === option.value)?.name ?? option.value, option.value); };
 if (select && index().length) {
  select.append(new Option('English', 'en'));
  for (const entry of index()) select.append(new Option(entry.name, entry.locale));
  relabel();
  select.closest('label').hidden = false;
  select.addEventListener('change', () => { try { localStorage.setItem(languageKey, select.value); } catch { /* optional */ } void use(select.value); });
 }
 void use(wanted());
}
