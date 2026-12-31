/* SBN source colouring: GPL-2.0-or-later. Colours any <pre><code class="language-sbn"> and any pre[data-sbn].
   It reads the text, splits it into words, and wraps each word in a span whose class names its job. The colours are
   theme tokens (see the block marked "Website review trial, part B" in site.css), so every theme stays readable.
     sbn-kw       a declaration word (erd, view, element, with, connect, to, as ...)
     sbn-id       the name a declaration or a row gives to a thing
     sbn-profile  a profile reference such as matrix.raci@1
     sbn-prop     a property name inside a "with" block
     sbn-val      a number, a colour or another value
     sbn-str      a quoted string
     sbn-com      a comment (a line beginning with //)
   The text itself is never changed, so copying it gives back exactly the source. */
(() => {
    'use strict';
    const KEYWORDS = new Set(['version', 'include', 'workarea', 'view', 'element', 'data', 'source', 'notes', 'defaults', 'use', 'connect', 'with', 'draft', 'fields', 'field', 'to', 'as', 'from', 'named']);
    const WORDS = /"(?:[^"]|"")*"|[A-Za-z][\w.-]*@\d+|\S+/g;
    const escape = text => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const span = (kind, text) => `<span class="sbn-${kind}">${escape(text)}</span>`;
    const isValue = word => /^(?:#[0-9a-fA-F]{3,8}|-?\d[\d.,:]*[A-Za-z%]*)$/.test(word) || /^(?:true|false|none|auto)$/.test(word);

    function line(text, state) {
        const indent = /^\s*/.exec(text)[0].length, body = text.slice(indent), pad = text.slice(0, indent);
        if (!body) return escape(text);
        if (body.startsWith('//')) return pad + span('com', body);
        if (state.withAt !== null && indent <= state.withAt) state.withAt = null;
        const inWith = state.withAt !== null && indent > state.withAt;
        if (body === 'with') { state.withAt = indent; return pad + span('kw', body); }
        let out = pad, first = true, named = false, afterColon = false, last = 0;
        for (const match of body.matchAll(WORDS)) {
            const word = match[0];
            out += escape(body.slice(last, match.index));
            last = match.index + word.length;
            let kind;
            if (afterColon) kind = null;
            else if (word === ':' && !inWith) { kind = null; afterColon = true; }
            else if (word.startsWith('"')) kind = 'str';
            else if (/@\d+$/.test(word)) kind = 'profile';
            else if (inWith) kind = first ? 'prop' : 'val';
            else if (KEYWORDS.has(word) && (first || word === 'to' || word === 'as' || word === 'from' || word === 'named')) kind = 'kw';
            else if (first && indent === 0) kind = 'kw';
            else if (isValue(word)) kind = 'val';
            else if (!named || first) { kind = 'id'; named = true; }
            else kind = null;
            out += kind ? span(kind, word) : escape(word);
            first = false;
        }
        return out + escape(body.slice(last));
    }

    function highlight(code) {
        if (code.dataset.sbnHighlighted) return;
        const state = {withAt: null};
        code.innerHTML = code.textContent.split('\n').map(text => line(text, state)).join('\n');
        code.dataset.sbnHighlighted = '1';
    }

    function run(root = document) {
        for (const code of root.querySelectorAll('pre > code.language-sbn, pre[data-sbn] > code')) highlight(code);
        for (const pre of root.querySelectorAll('pre[data-sbn]:not(:has(> code))')) { const code = document.createElement('code'); code.textContent = pre.textContent; pre.replaceChildren(code); highlight(code); }
    }
    window.SBN_HIGHLIGHT = run;
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => run()); else run();
})();
