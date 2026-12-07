import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { root } from './context.mjs';

const messages = JSON.parse(readFileSync(join(root, 'project/ddn/assets/languages/en/converter.json'), 'utf8'));
const esc = value => String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const T = key => esc(messages[key]), K = (key, attribute) => `data-ddn-i18n${attribute ? '-' + attribute : ''}="${key}"`;

/** The standalone converter: one self-contained page with the converters inside, separate from the viewer and designer. */
export function converterPage({ library, notice, scriptNotice }) {
 const css = `:root{color-scheme:light dark;--bg:#f6f8fc;--panel:#fff;--ink:#172640;--muted:#52657f;--line:#d6dfed;--accent:#244cb4;--warn:#fff7d6;--warnline:#d4b84a}
@media(prefers-color-scheme:dark){:root{--bg:#18212f;--panel:#202c3e;--ink:#edf3fc;--muted:#a9b9cf;--line:#4a5d78;--accent:#abcbff;--warn:#3b3513;--warnline:#8a7a2a}}
@media(prefers-contrast:more){:root{--bg:#fff;--panel:#fff;--ink:#000;--muted:#000;--line:#000;--accent:#000;--warn:#fff;--warnline:#000}}
@media(prefers-contrast:more) and (prefers-color-scheme:dark){:root{--bg:#000;--panel:#000;--ink:#fff;--muted:#fff;--line:#fff;--accent:#ffe600;--warn:#000;--warnline:#fff}}
*{box-sizing:border-box}body{margin:0;font:15px/1.5 system-ui,sans-serif;background:var(--bg);color:var(--ink)}main{max-width:1180px;margin:0 auto;padding:20px}
header{display:flex;flex-wrap:wrap;gap:12px;align-items:baseline;justify-content:space-between}h1{margin:0;font-size:1.5rem}p.lead{margin:.3rem 0 1rem;color:var(--muted)}
.bar{display:flex;flex-wrap:wrap;gap:10px;align-items:end;margin:0 0 12px}label{display:block;font-weight:600;font-size:.85rem}select,textarea,button{font:inherit;color:var(--ink);background:var(--panel);border:1px solid var(--line);border-radius:8px}
select,button{padding:7px 12px;min-height:38px}button{cursor:pointer}button[data-primary]{background:var(--accent);color:var(--panel);border-color:var(--accent);font-weight:650}button:disabled{opacity:.5;cursor:default}
:focus-visible{outline:3px solid var(--accent);outline-offset:2px}.cols{display:grid;grid-template-columns:1fr 1fr;gap:16px}@media(max-width:800px){.cols{grid-template-columns:1fr}}
textarea{width:100%;min-height:340px;padding:10px;font:13px/1.45 ui-monospace,SFMono-Regular,Menlo,monospace;resize:vertical;direction:ltr;text-align:left}
.status{margin:12px 0;font-weight:600}.report{background:var(--panel);border:1px solid var(--line);border-radius:8px;padding:10px 16px}.report ul{margin:.4rem 0;padding-inline-start:1.2rem}.report li{margin:.2rem 0}.muted{color:var(--muted)}
.next{margin-top:14px;padding:10px 14px;background:var(--warn);border:1px solid var(--warnline);border-radius:8px}`;
 const page = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${T('converter.title')}</title>${notice}<style>${css}</style></head>
<body><main>
<header><h1 ${K('converter.title')}>${T('converter.title')}</h1><label class="lang" hidden><span ${K('converter.language')}>${T('converter.language')}</span> <select data-language aria-label="${T('converter.language')}" ${K('converter.language', 'aria-label')}></select></label></header>
<p class="lead" ${K('converter.tagline')}>${T('converter.tagline')}</p>
<div class="bar"><div><label for="notation" ${K('converter.notation')}>${T('converter.notation')}</label><select id="notation"><option value="mermaid" ${K('converter.notation.mermaid')}>${T('converter.notation.mermaid')}</option><option value="dot" ${K('converter.notation.dot')}>${T('converter.notation.dot')}</option><option value="plantuml" ${K('converter.notation.plantuml')}>${T('converter.notation.plantuml')}</option><option value="structurizr" ${K('converter.notation.structurizr')}>${T('converter.notation.structurizr')}</option><option value="bpmn" ${K('converter.notation.bpmn')}>${T('converter.notation.bpmn')}</option><option value="graphml" ${K('converter.notation.graphml')}>${T('converter.notation.graphml')}</option></select></div>
<button type="button" id="open" ${K('converter.open')}>${T('converter.open')}</button><input type="file" id="file" accept=".mmd,.dot,.gv,.puml,.plantuml,.pu,.dsl,.bpmn,.graphml,.xml,.md,.txt,text/plain" hidden>
<button type="button" id="convert" data-primary ${K('converter.convert')}>${T('converter.convert')}</button></div>
<div class="cols"><div><label for="input" ${K('converter.input')}>${T('converter.input')}</label><textarea id="input" spellcheck="false" placeholder="${T('converter.input.placeholder')}" ${K('converter.input.placeholder', 'placeholder')}></textarea></div>
<div><label for="output" ${K('converter.output')}>${T('converter.output')}</label><textarea id="output" spellcheck="false" readonly></textarea>
<div class="bar" style="margin-top:8px"><button type="button" id="copy" disabled ${K('converter.copy')}>${T('converter.copy')}</button><button type="button" id="download" disabled ${K('converter.download')}>${T('converter.download')}</button></div></div></div>
<p class="status" id="status" role="status" aria-live="polite"></p>
<section class="report" id="report" aria-labelledby="report-title" hidden><h2 id="report-title" style="margin:.2rem 0;font-size:1.05rem" ${K('converter.report')}>${T('converter.report')}</h2><div id="report-body"></div></section>
<p class="muted" id="supported"></p>
<p class="next" ${K('converter.next')}>${T('converter.next')}</p>
</main>
<script>${scriptNotice}(()=>{let converters;globalThis.DDN_REGISTER_CONVERTER=c=>{converters=c;};globalThis.DDN_CONVERTERS=()=>converters;})();</script>
<script>${library.replace(/<\/script/gi, '<\\/script')}</script>
<script src="ddn-languages.js"></script>
<script>${'(' + converterPageScript.toString() + ')(' + JSON.stringify(messages) + ');'}</script>
</body></html>
`;
 return page;
}

/** The page's behaviour, serialized into the page. Interface text comes from the (optional) language pack; the page
 * works in English without it. */
function converterPageScript(english) {
 'use strict';
 const $ = id => document.getElementById(id), languageKey = 'ddn.language.v1';
 let messages = {}, locale = 'en', lastDdn = '';
 const index = () => Array.isArray(window.DDN_LANGUAGES) ? window.DDN_LANGUAGES : [];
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
  for (const el of document.querySelectorAll('[data-ddn-i18n]')) { el.dataset.def ??= el.textContent; el.textContent = messages[el.dataset.ddnI18n] ?? el.dataset.def; }
  for (const [attribute, store] of [['aria-label', 'defAriaLabel'], ['placeholder', 'defPlaceholder']]) for (const el of document.querySelectorAll(`[data-ddn-i18n-${attribute}]`)) { el.dataset[store] ??= el.getAttribute(attribute) || ''; el.setAttribute(attribute, messages[el.getAttribute(`data-ddn-i18n-${attribute}`)] ?? el.dataset[store]); }
  document.documentElement.lang = locale; document.documentElement.dir = index().find(e => e.locale === locale)?.direction || 'ltr';
  document.title = t('converter.title'); showSupported();
 };
 const use = async next => { const loaded = next === 'en' ? {} : await window.DDN_LOAD_LANGUAGE?.(next); if (next !== 'en' && !loaded) { locale = 'en'; messages = {}; } else { locale = next; messages = loaded; } apply(); const select = document.querySelector('[data-language]'); if (select) select.value = locale; render(); };
 const converters = () => globalThis.DDN_CONVERTERS?.();
 const notation = () => $('notation').value, notationName = () => t('converter.notation.' + notation());
 const showSupported = () => { const c = converters(); $('supported').textContent = !c ? '' : notation() === 'dot' ? t('converter.supported.dot') : notation() === 'plantuml' ? t('converter.supported.plantuml') : notation() === 'structurizr' ? t('converter.supported.structurizr') : notation() === 'bpmn' ? t('converter.supported.bpmn') : notation() === 'graphml' ? t('converter.supported.graphml') : t('converter.supported', { list: c.MERMAID_TYPES.join(', ') }); $('input').placeholder = t(notation() === 'dot' ? 'converter.input.placeholder.dot' : notation() === 'plantuml' ? 'converter.input.placeholder.plantuml' : notation() === 'structurizr' ? 'converter.input.placeholder.structurizr' : notation() === 'bpmn' ? 'converter.input.placeholder.bpmn' : notation() === 'graphml' ? 'converter.input.placeholder.graphml' : 'converter.input.placeholder'); };
 let result;
 function render() {
  const body = $('report-body'), section = $('report'), status = $('status');
  body.replaceChildren();
  if (!result) { section.hidden = true; status.textContent = ''; return; }
  status.textContent = result.ddn ? t('converter.status.converted', { notation: notationName(), diagram: result.diagram, profile: result.profile ?? '' }) : t('converter.status.nothing');
  section.hidden = false;
  if (!result.report.length) { const p = document.createElement('p'); p.textContent = t('converter.report.none'); body.append(p); return; }
  const intro = document.createElement('p'); intro.textContent = t('converter.report.intro'); body.append(intro);
  const list = document.createElement('ul');
  for (const note of result.report) { const li = document.createElement('li'), kind = t('converter.kind.' + note.kind); li.textContent = note.line ? t('converter.report.line', { line: note.line, message: note.message, kind }) : t('converter.report.item', { message: note.message, kind }); list.append(li); }
  body.append(list);
 }
 function convert() {
  const text = $('input').value, c = converters();
  if (!text.trim()) { result = undefined; $('output').value = ''; lastDdn = ''; $('status').textContent = t('converter.status.empty'); $('report').hidden = true; $('copy').disabled = $('download').disabled = true; return; }
  result = c ? (notation() === 'dot' ? c.fromDot(text) : notation() === 'plantuml' ? c.fromPlantUml(text) : notation() === 'structurizr' ? c.fromStructurizr(text) : notation() === 'bpmn' ? c.fromBpmn(text) : notation() === 'graphml' ? c.fromGraphMl(text) : c.fromMermaid(text)) : { ddn: '', diagram: '', report: [{ line: 0, kind: 'unsupported', message: 'The converters did not load.' }] };
  lastDdn = result.ddn; $('output').value = result.ddn; $('copy').disabled = $('download').disabled = !result.ddn; render();
 }
 $('convert').addEventListener('click', convert);
 $('notation').addEventListener('change', () => { showSupported(); result = undefined; render(); });
 $('open').addEventListener('click', () => $('file').click());
 $('file').addEventListener('change', async () => { const file = $('file').files?.[0]; if (!file) return; $('input').value = await file.text(); $('file').value = ''; convert(); });
 $('copy').addEventListener('click', async () => { try { await navigator.clipboard.writeText(lastDdn); } catch { $('output').select(); document.execCommand?.('copy'); } $('status').textContent = t('converter.copied'); });
 $('download').addEventListener('click', () => { const link = document.createElement('a'); link.href = URL.createObjectURL(new Blob([lastDdn], { type: 'text/plain;charset=utf-8' })); link.download = 'converted.ddn'; link.click(); URL.revokeObjectURL(link.href); });
 const select = document.querySelector('[data-language]');
 if (select && index().length) {
  select.append(new Option('English', 'en'));
  for (const entry of index()) select.append(new Option(entry.draft ? (messages['web.language.draft'] ?? '{name} · draft').replace('{name}', entry.name) : entry.name, entry.locale));
  select.closest('label').hidden = false;
  select.addEventListener('change', () => { try { localStorage.setItem(languageKey, select.value); } catch { /* optional */ } void use(select.value); });
 }
 void use(wanted());
}
