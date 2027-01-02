/* Local navigation, interface preferences and static content filtering. */
(() => {
    'use strict';
    // ----- Interface language: the page's own controls only (navigation, theme, menu, footer, filter counts). The pages'
    // text is translated where it carries a key (data-sbn-i18n, data-sbn-i18n-html), and shows in English otherwise. The choice is shared with the tools (localStorage sbn.language.v1, ?lang=), and the
    // languages come from the optional pack (assets/sbn-languages.js). Without it everything stays English.
    const languageKey = 'sbn.language.v1';
    const english = {'web.filter.matching#one': '{count} matching entry', 'web.filter.matching#other': '{count} matching entries'};
    let locale = 'en', messages = {};
    const index = () => Array.isArray(window.SBN_LANGUAGES) ? window.SBN_LANGUAGES : [];
    const parts = tag => { try { const maximal = new Intl.Locale(tag).maximize(); return {language: maximal.language, script: maximal.script || ''}; } catch { return undefined; } };
    /** Same matching as the tools: exact, then the same language (Chinese by script, so zh-TW is Traditional). */
    const match = tag => {
        if (!tag) return undefined;
        const available = index().map(entry => entry.locale), exact = available.find(a => a.toLowerCase() === tag.toLowerCase());
        if (exact) return exact;
        const wanted = parts(tag);
        if (!wanted) return undefined;
        const same = available.filter(a => parts(a)?.language === wanted.language);
        return same.find(a => parts(a)?.script === wanted.script) || (wanted.language === 'zh' ? undefined : same[0]);
    };
    const wanted = () => {
        let saved = null; try { saved = localStorage.getItem(languageKey); } catch { /* optional */ }
        return match(saved) || match(new URLSearchParams(location.search).get('lang')) || (navigator.languages || []).map(match).find(Boolean) || 'en';
    };
    const translate = (key, params = {}) => {
        let template = messages[key];
        if (template === undefined && typeof params.count === 'number') { const category = new Intl.PluralRules(locale === 'en' ? 'en' : locale).select(params.count); template = messages[key + '#' + category] ?? messages[key + '#other'] ?? english[key + '#' + category] ?? english[key + '#other']; }
        template = template ?? messages[key] ?? english[key] ?? key;
        return template.replace(/\{(\w+)\}/g, (whole, name) => name in params ? String(params[name]) : whole);
    };
    /** Put each tagged element's catalogue text on it, remembering its English text so English is always the fallback. */
    function applyLanguage() {
        for (const element of document.querySelectorAll('[data-sbn-i18n]')) {
            if (element.dataset.sbnDefault === undefined) element.dataset.sbnDefault = element.textContent;
            const text = messages[element.dataset.sbnI18n];
            // data-sbn-params holds the page's own numbers; the template's {name} slots take them.
            element.textContent = text === undefined ? element.dataset.sbnDefault : element.dataset.sbnParams ? text.replace(/\{(\w+)\}/g, (whole, name) => name in JSON.parse(element.dataset.sbnParams) ? String(JSON.parse(element.dataset.sbnParams)[name]) : whole) : text;
        }
        // A block of page text that may hold inline markup (strong, em, code, a): the catalogue text is checked to carry the same markup.
        for (const element of document.querySelectorAll('[data-sbn-i18n-html]')) {
            if (element.dataset.sbnDefaultHtml === undefined) element.dataset.sbnDefaultHtml = element.innerHTML;
            // data-sbn-params holds the page's own numbers (a download size); the catalogue text names their places as {name}.
            const text = messages[element.dataset.sbnI18nHtml], params = element.dataset.sbnParams ? JSON.parse(element.dataset.sbnParams) : undefined;
            element.innerHTML = text === undefined ? element.dataset.sbnDefaultHtml : params ? text.replace(/\{(\w+)\}/g, (whole, name) => name in params ? String(params[name]) : whole) : text;
        }
        for (const attribute of ['aria-label', 'title', 'alt', 'placeholder']) for (const element of document.querySelectorAll(`[data-sbn-i18n-${attribute}]`)) {
            const store = 'sbnDefault' + attribute.replace(/-./g, m => m[1].toUpperCase()).replace(/^./, m => m.toUpperCase());
            if (element.dataset[store] === undefined) element.dataset[store] = element.getAttribute(attribute) || '';
            element.setAttribute(attribute, messages[element.getAttribute(`data-sbn-i18n-${attribute}`)] ?? element.dataset[store]);
        }
        // A sentence with links in it: the template's {name} slots take the page's own link elements, in the new order.
        for (const element of document.querySelectorAll('[data-sbn-i18n-slots]')) {
            if (!element.__slots) element.__slots = {default: element.cloneNode(true), nodes: Object.fromEntries([...element.querySelectorAll('[data-slot]')].map(node => [node.dataset.slot, node]))};
            const template = messages[element.getAttribute('data-sbn-i18n-slots')];
            if (template === undefined) { element.replaceChildren(...[...element.__slots.default.childNodes].map(node => node.cloneNode(true)).map(node => { const slot = node.dataset?.slot; return slot ? element.__slots.nodes[slot] : node; })); continue; }
            element.replaceChildren(...template.split(/(\{\w+\})/).filter(Boolean).map(piece => { const slot = /^\{(\w+)\}$/.exec(piece)?.[1]; return slot && element.__slots.nodes[slot] ? element.__slots.nodes[slot] : document.createTextNode(piece); }));
        }
        document.documentElement.lang = locale;
        document.documentElement.dir = index().find(entry => entry.locale === locale)?.direction || 'ltr';
        applyLanguage.listeners?.forEach(listener => listener());
    }
    window.SBN_APPLY_LANGUAGE = applyLanguage; // for text the page's own scripts add later (the gallery's cards)
    async function useLanguage(next) {
        const loaded = next === 'en' ? {} : await window.SBN_LOAD_LANGUAGE?.(next);
        if (next !== 'en' && !loaded) { locale = 'en'; messages = {}; } else { locale = next; messages = loaded; }
        applyLanguage();
        relabelLanguages();
        const select = document.querySelector('[data-site-language]');
        if (select) select.value = locale === next ? next : 'en';
    }
    // The selector lists English and the pack's languages, each in its own name followed, in brackets, by its name in the
    // language now shown (from the browser's own language names), so a reader can recognise every language on offer.
    // The language now shown appears by its own name alone. It stays hidden without a pack.
    const languageSelect = document.querySelector('[data-site-language]');
    const languageLabel = (own, target) => {
        if (target === locale) return own;
        let other = ''; try { other = new Intl.DisplayNames([locale], {type: 'language'}).of(target) || ''; } catch { /* the own name alone */ }
        return other && other.toLowerCase() !== own.toLowerCase() ? own + ' (' + other + ')' : own;
    };
    function relabelLanguages() {
        if (!languageSelect) return;
        for (const option of languageSelect.options) option.textContent = languageLabel(option.value === 'en' ? 'English' : index().find(entry => entry.locale === option.value)?.name ?? option.value, option.value);
    }
    if (languageSelect && index().length) {
        languageSelect.append(new Option('English', 'en'));
        for (const entry of index()) languageSelect.append(new Option(entry.name, entry.locale));
        relabelLanguages();
        languageSelect.closest('label').hidden = false;
        languageSelect.addEventListener('change', () => { try { localStorage.setItem(languageKey, languageSelect.value); } catch { /* optional */ } void useLanguage(languageSelect.value); });
    }
    void useLanguage(wanted());
    const themes = ['system', 'light', 'dark', 'midnight', 'warm', 'forest', 'graphite', 'contrast-light', 'contrast-dark'];
    const darkThemes = ['dark', 'midnight', 'graphite', 'contrast-dark'];
    const preferenceKey = 'sbn.interface.v1';
    const select = document.querySelector('[data-site-theme]');
    // "system" follows the computer: light or dark, and high contrast when more contrast or forced colours are on.
    const media = query => !!window.matchMedia?.(query).matches;
    const resolve = name => name !== 'system' ? name : (media('(prefers-contrast: more)') || media('(forced-colors: active)')) ? (media('(prefers-color-scheme: dark)') ? 'contrast-dark' : 'contrast-light') : media('(prefers-color-scheme: dark)') ? 'dark' : 'light';
    let theme = 'system';
    try { const saved = JSON.parse(localStorage.getItem(preferenceKey) || 'null'); if (themes.includes(saved?.name)) theme = saved.name; } catch { /* Local pages also work without storage. */ }
    const requested = new URLSearchParams(location.search).get('theme');
    if (themes.includes(requested)) theme = requested;
    const themeURL = (value, force = false) => {
        const url = new URL(value, location.href);
        if (url.origin !== location.origin || !/\/(?:tools\/(?:index\.html|(?:viewer|designer|verifier|studio)\/index\.html)|download\/sbn-converter\.html)$/.test(url.pathname)) return value;
        if (force || !url.searchParams.has('theme')) url.searchParams.set('theme', theme);
        if (!url.searchParams.has('lang')) { let chosen = null; try { chosen = localStorage.getItem(languageKey); } catch { /* optional */ } if (chosen && chosen !== 'en') url.searchParams.set('lang', chosen); }
        return url.href;
    };
    function applyTheme(name, save = false) {
        theme = name;
        const shown = resolve(name);
        document.documentElement.dataset.theme = shown;
        if (select) select.value = name;
        document.querySelector('meta[name="color-scheme"]')?.setAttribute('content', darkThemes.includes(shown) ? 'dark' : 'light');
        for (const image of document.querySelectorAll('img[data-brand]')) {
            image.src = (document.body.dataset.siteRoot || '') + 'assets/brand/' + image.dataset.brand + (darkThemes.includes(shown) ? '-dark' : '') + '.svg';
        }
        for (const frame of document.querySelectorAll('iframe.live-embed')) {
            const url = themeURL(frame.getAttribute('src'), true);
            if (frame.src !== url) frame.src = url;
        }
        if (save) { try { localStorage.setItem(preferenceKey, JSON.stringify({name, overrides:{}})); } catch { /* A theme remains usable for this page session. */ } }
    }
    applyTheme(theme);
    for (const query of ['(prefers-color-scheme: dark)', '(prefers-contrast: more)', '(forced-colors: active)'])
        window.matchMedia?.(query).addEventListener?.('change', () => { if (theme === 'system') applyTheme('system'); });
    select?.addEventListener('change', () => { if (themes.includes(select.value)) applyTheme(select.value, true); });
    // Covers dynamically generated gallery links without rewriting their DOM or
    // replacing explicitly themed preview links such as “Dark designer”.
    document.addEventListener('click', event => {
        const link = event.target.closest?.('a[href]');
        if (link && !link.hasAttribute('download')) { const value=link.getAttribute('href'); if (!new URL(value,location.href).searchParams.has('theme')) link.dataset.inheritTheme='true'; link.href = themeURL(value,link.dataset.inheritTheme==='true'); }
    }, true);
    const button = document.querySelector('.nav-toggle');
    const nav = document.querySelector('.site-nav');
    const closeMenu = () => { nav?.classList.remove('open'); button?.setAttribute('aria-expanded', 'false'); };
    button?.addEventListener('click', () => {
        const open = nav.classList.toggle('open');
        button.setAttribute('aria-expanded', String(open));
    });
    // Navigation groups: every group is open inside the narrow-screen menu; on a wide screen one opens at a time and Escape or an outside click closes it.
    const groups = [...document.querySelectorAll('.nav-group')], narrow = matchMedia('(max-width:900px)');
    const syncGroups = () => { for (const group of groups) group.open = narrow.matches; };
    narrow.addEventListener?.('change', syncGroups); syncGroups();
    for (const group of groups) group.addEventListener('toggle', () => { if (group.open && !narrow.matches) for (const other of groups) if (other !== group) other.open = false; });
    document.addEventListener('click', event => { if (!narrow.matches && !event.target.closest('.nav-group')) for (const group of groups) group.open = false; });
    document.addEventListener('keydown', event => { if (event.key === 'Escape' && !narrow.matches) { const open = groups.find(group => group.open); if (open) { open.open = false; open.querySelector('summary')?.focus(); } } });
    nav?.addEventListener('click', event => { if (event.target.closest('a')) closeMenu(); });
    document.addEventListener('keydown', event => { if (event.key === 'Escape' && nav?.classList.contains('open')) { closeMenu(); button.focus(); } });
    document.addEventListener('click', event => { if (!event.target.closest('.site-header')) closeMenu(); });
    for (const input of document.querySelectorAll('[data-filter]')) {
        const target = document.getElementById(input.dataset.filter);
        input.addEventListener('input', () => {
            const query = input.value.trim().toLocaleLowerCase();
            let shown = 0;
            for (const item of target.querySelectorAll('[data-search]')) {
                item.hidden = !item.dataset.search.toLocaleLowerCase().includes(query);
                if (!item.hidden) shown++;
            }
            for (const section of target.querySelectorAll('[data-filter-section]')) section.hidden = !section.querySelector('[data-search]:not([hidden])');
            const count = document.getElementById(input.dataset.count);
            if (count) count.textContent = translate('web.filter.matching', {count: shown});
        });
    }
})();
