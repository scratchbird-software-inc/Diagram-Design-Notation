/* Reading helpers for the guide, reference, developer and standard pages: GPL-2.0-or-later. No network, no storage.
     1. A Copy button on every code block inside an element with the class pg-copy.
     2. A direct link (a small "#") on every heading that has an id, inside .pg-standard.
     3. The entry of the on-page contents list for the heading being read is marked with aria-current. */
(() => {
    'use strict';
    const copyText = async text => {
        try { await navigator.clipboard.writeText(text); return true; } catch { /* fall back to a selection */ }
        const area = document.createElement('textarea');
        area.value = text; area.setAttribute('readonly', ''); area.style.cssText = 'position:fixed;top:0;left:-9999px';
        document.body.append(area); area.select();
        let ok = false; try { ok = document.execCommand('copy'); } catch { ok = false; }
        area.remove(); return ok;
    };
    for (const pre of document.querySelectorAll('.pg-copy pre')) {
        const wrap = document.createElement('div'); wrap.className = 'pg-code';
        pre.replaceWith(wrap); wrap.append(pre);
        const button = document.createElement('button');
        button.type = 'button'; button.className = 'pg-copy-button'; button.textContent = 'Copy';
        button.setAttribute('aria-label', 'Copy this code');
        let timer;
        button.addEventListener('click', async () => {
            const ok = await copyText(pre.textContent.replace(/\n$/, ''));
            button.textContent = ok ? 'Copied' : 'Press Ctrl+C';
            clearTimeout(timer); timer = setTimeout(() => { button.textContent = 'Copy'; }, 1800);
        });
        wrap.append(button);
    }
    for (const heading of document.querySelectorAll('.pg-standard :is(h2,h3)[id]')) {
        const link = document.createElement('a');
        link.className = 'pg-anchor'; link.href = '#' + heading.id; link.textContent = '#';
        link.setAttribute('aria-label', 'Link to this section: ' + heading.textContent.replace(/\s+/g, ' ').trim());
        heading.append(link);
    }
    const toc = document.querySelector('.pg-toc');
    if (toc && 'IntersectionObserver' in window) {
        const links = new Map([...toc.querySelectorAll('a[href^="#"]')].map(a => [a.getAttribute('href').slice(1), a]));
        const headings = [...links.keys()].map(id => document.getElementById(id)).filter(Boolean);
        const visible = new Set();
        const mark = () => {
            const current = headings.find(h => visible.has(h)) || [...headings].reverse().find(h => h.getBoundingClientRect().top < 0);
            for (const [id, a] of links) { if (current && current.id === id) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current'); }
        };
        const observer = new IntersectionObserver(entries => { for (const e of entries) { if (e.isIntersecting) visible.add(e.target); else visible.delete(e.target); } mark(); }, {rootMargin: '0px 0px -65% 0px'});
        headings.forEach(h => observer.observe(h));
    }
})();
