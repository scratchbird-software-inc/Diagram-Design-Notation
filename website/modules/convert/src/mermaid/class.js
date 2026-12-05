// Mermaid classDiagram → DDN UML class diagram (uml.structure@2): classes, interfaces, enumerations, members, relations.
import { label, Names, Notes, q, Writer } from '../common.js';
const PROFILE = 'uml.structure@2';
// Mermaid relation tokens. "left" marks sit at the first class, "right" marks at the second.
const LEFT = { '<|': 'inherit', '*': 'composition', o: 'aggregation', '<': 'arrow', '}': 'arrow', '|>': 'inherit' };
const RIGHT = { '|>': 'inherit', '*': 'composition', o: 'aggregation', '>': 'arrow', '{': 'arrow' };
const RELATION = /^("[^"]*"|\S+?)\s*(?:"([^"]*)"\s*)?(<\||\*|o|<)?(--|\.\.)(\|>|\*|o|>)?\s*(?:"([^"]*)"\s*)?("[^"]*"|[^\s:]+)\s*(?::\s*(.*))?$/;
const VISIBILITY = { '+': 'public', '-': 'private', '#': 'protected', '~': 'package' };
export function classDiagram(lines, title, notes) {
    const classes = new Map(), relations = [], comments = [];
    const klass = (raw, line) => {
        let id = raw.trim(), generic;
        const g = /^(.+?)~(.+)~$/.exec(id);
        if (g) {
            id = g[1];
            generic = g[2];
        }
        const tl = /^(.+?)\["(.*)"\]$/.exec(id);
        let named;
        if (tl) {
            id = tl[1];
            named = tl[2];
        }
        id = id.replace(/^`|`$/g, '');
        let found = classes.get(id);
        if (!found) {
            found = { id, members: [], line };
            classes.set(id, found);
        }
        if (named)
            found.title = named;
        if (generic) {
            found.title = (found.title ?? id) + '<' + generic.replace(/~/g, '') + '>';
            notes.approximated(line, `${id}: generic parameter kept in the name only`);
        }
        return found;
    };
    let open, namespace = 0;
    for (const { n, text } of lines.slice(1)) {
        const t = text.trim();
        let m;
        if (open) {
            if (t === '}') {
                open = undefined;
                continue;
            }
            const st = /^<<\s*(.+?)\s*>>$/.exec(t);
            if (st) {
                open.stereotype = st[1].toLowerCase();
                continue;
            }
            open.members.push({ text: t, line: n });
            continue;
        }
        if ((m = /^namespace\s+(\S+)\s*\{$/.exec(t))) {
            namespace++;
            notes.dropped(n, `Namespace "${m[1]}" grouping not carried`);
            continue;
        }
        if (t === '}' && namespace) {
            namespace--;
            continue;
        }
        if ((m = /^class\s+(\S+?(?:\["[^"]*"\])?)\s*(?:~[^~]*~)?\s*(?::::\w+)?\s*(\{)?\s*(?:<<\s*(.+?)\s*>>)?\s*\}?$/.exec(t)) && !/\s(--|\.\.)/.test(t)) {
            const generic = /^class\s+\S+?(~[^~]*~)/.exec(t)?.[1];
            const k = klass(m[1] + (generic ?? ''), n);
            if (m[3])
                k.stereotype = m[3].toLowerCase();
            if (m[2] && !t.endsWith('}'))
                open = k;
            if (/:::/.test(t))
                notes.dropped(n, 'Class styling (:::) not carried');
            continue;
        }
        if ((m = /^<<\s*(.+?)\s*>>\s+(\S+)$/.exec(t))) {
            klass(m[2], n).stereotype = m[1].toLowerCase();
            continue;
        }
        if ((m = /^note(?:\s+for\s+(\S+))?\s+"(.*)"$/.exec(t))) {
            comments.push((m[1] ? `Note for ${m[1]}: ` : 'Note: ') + m[2].replace(/\\n/g, ' '));
            notes.approximated(n, 'Note kept as a comment in the DDN text');
            continue;
        }
        if (/^(classDef|cssClass|style|click|link|callback|direction|accTitle|accDescr)\b/.test(t)) {
            notes.dropped(n, `"${t.split(/\s/)[0]}" not carried`);
            continue;
        }
        if ((m = RELATION.exec(t)) && (m[3] || m[5] || m[4])) {
            const a = klass(m[1].replace(/^"|"$/g, ''), n).id, b = klass(m[7].replace(/^"|"$/g, ''), n).id;
            const left = m[3] ? LEFT[m[3]] : undefined, right = m[5] ? RIGHT[m[5]] : undefined, dashed = m[4] === '..';
            relations.push({ from: a, to: b, kind: [left ? 'L' + left : '', right ? 'R' + right : '', dashed ? 'dashed' : 'solid'].filter(Boolean).join(' '), ...(m[2] ? { fromMult: m[2] } : {}), ...(m[6] ? { toMult: m[6] } : {}), ...(m[8] ? { text: label(m[8]) } : {}), line: n });
            continue;
        }
        if ((m = /^(\S+?)\s*:\s*(.+)$/.exec(t))) {
            klass(m[1], n).members.push({ text: m[2].trim(), line: n });
            continue;
        }
        notes.unsupported(n, 'Statement not understood: ' + t);
    }
    const names = new Names(), out = new Writer();
    const viewName = names.fresh(title ?? 'Classes');
    const ids = new Map([...classes.keys()].map(id => [id, names.name(id)]));
    const roleOf = (k) => k.stereotype === 'interface' ? 'uml.interface' : k.stereotype === 'enumeration' || k.stereotype === 'enum' ? 'uml.enumeration' : 'uml.class';
    for (const k of classes.values())
        if (k.stereotype && !['interface', 'enumeration', 'enum'].includes(k.stereotype))
            notes.approximated(k.line, `${k.id}: stereotype «${k.stereotype}» kept as a note in its name`);
    // Members are file-level field definitions owned by their class (DDN draws the visibility mark and type).
    for (const k of classes.values())
        k.members.forEach((member, ordinal) => {
            let text = member.text.replace(/;$/, '');
            const vis = VISIBILITY[text[0]];
            if (vis)
                text = text.slice(1).trim();
            const isStatic = /\$$/.test(text) || /\)\s*\$/.test(text), isAbstract = /\*$/.test(text) || /\)\s*\*/.test(text);
            text = text.replace(/\s*[$*](\s|$)/g, '$1').replace(/[$*]$/, '').trim();
            const enumeration = roleOf(k) === 'uml.enumeration';
            const op = /^(.*?\(.*?\))\s*(.*)$/.exec(text);
            let name, type;
            if (op) {
                name = op[1].replace(/~/g, '');
                type = op[2].replace(/~/g, '') || undefined;
            }
            else if (/:/.test(text)) {
                [name, type] = text.split(/\s*:\s*/, 2);
            }
            else {
                const parts = text.split(/\s+/);
                name = parts.length > 1 ? parts.slice(1).join(' ') : parts[0];
                type = parts.length > 1 ? parts[0].replace(/~/g, '') : undefined;
            }
            const memberName = names.fresh(`${ids.get(k.id)} ${name.replace(/\(.*$/, '')}`);
            out.line(0, `element ${q(memberName)} as field : ${q(name)}`).line(1, 'with');
            out.block(2, { content: { parent: { id: ids.get(k.id) }, ordinal, ...(type ? { datatype: type } : {}) }, metadata: { x_member: { kind: enumeration && !op ? 'literal' : op ? 'operation' : 'attribute', ...(vis ? { visibility: vis } : {}), ...(isStatic ? { static: true } : {}), ...(isAbstract ? { abstract: true } : {}) } } });
        });
    out.blank().line(0, `view ${q(viewName)} as ${PROFILE}`);
    for (const k of classes.values()) {
        const name = ids.get(k.id), shown = (k.stereotype && !['interface', 'enumeration', 'enum'].includes(k.stereotype) ? `«${k.stereotype}» ` : '') + (k.title ?? k.id);
        out.line(1, `element ${q(name)} as ${roleOf(k)}` + (shown !== name ? ' : ' + q(shown) : ''));
        if (k.members.length)
            out.line(2, 'with').block(3, { id: name });
    }
    for (const c of comments)
        out.comment(1, c);
    for (const r of relations) {
        // Normalise so the arrowhead (inheritance, realisation) points at the target.
        let { from, to, fromMult, toMult } = r, kind = r.kind;
        if (/Linherit|Larrow/.test(kind) && !/Rinherit|Rarrow/.test(kind)) {
            [from, to, fromMult, toMult] = [to, from, toMult, fromMult];
            kind = kind.replace('Linherit', 'Rinherit').replace('Larrow', 'Rarrow');
        }
        const fromRole = roleOf(classes.get(from)), toRole = roleOf(classes.get(to));
        let role, marks = {};
        const hollow = {};
        if (kind.includes('inherit') && kind.includes('dashed'))
            role = toRole === 'uml.interface' ? 'uml.realization' : 'uml.generalization';
        else if (kind.includes('inherit'))
            role = 'uml.generalization';
        else if (kind.includes('dashed'))
            role = 'uml.dependency';
        else {
            role = 'uml.association';
            if (/Lcomposition/.test(kind))
                marks.source_mark = 'diamond';
            if (/Laggregation/.test(kind))
                hollow.source = { mark: 'hollow-diamond' };
            if (/Rcomposition/.test(kind))
                marks.target_mark = 'diamond';
            if (/Raggregation/.test(kind))
                hollow.target = { mark: 'hollow-diamond' };
            if (/Rarrow/.test(kind))
                marks.target_mark = 'open';
        }
        if (role === 'uml.generalization' && (fromRole === 'uml.enumeration' || toRole === 'uml.enumeration')) {
            role = 'uml.association';
            marks = {};
            notes.approximated(r.line, `${from} to ${to}: inheritance involving an enumeration drawn as an association`);
        }
        if (role === 'uml.realization' && toRole !== 'uml.interface')
            role = 'uml.dependency';
        if (role === 'uml.dependency' && fromRole === 'uml.enumeration') {
            notes.approximated(r.line, `${from} to ${to}: dependency from an enumeration drawn as an association`);
            role = 'uml.association';
        }
        if (r.kind === 'dashed')
            notes.approximated(r.line, `${from} .. ${to}: a dashed link without an arrow is drawn as a dependency`);
        out.line(1, `connect ${q(ids.get(from))} to ${q(ids.get(to))} as ${role}` + (r.text ? ' : ' + q(r.text) : ''));
        const ends = { ...(fromMult ? { source: { multiplicity: fromMult } } : {}), ...(toMult ? { target: { multiplicity: toMult } } : {}) };
        const keepEnds = Object.keys(ends).length > 0 && role === 'uml.association';
        if (Object.keys(ends).length && !keepEnds)
            notes.dropped(r.line, `${from} to ${to}: multiplicities are kept only on associations`);
        if (Object.keys(marks).length || keepEnds || Object.keys(hollow).length)
            out.line(2, 'with').block(3, { ...(Object.keys(marks).length ? { properties: marks } : {}), ...(Object.keys(hollow).length ? { qualifiers: hollow } : {}), ...(keepEnds ? { metadata: { x_endlabels: ends } } : {}) });
    }
    return { ddn: out.toString(), diagram: 'classDiagram', profile: PROFILE, report: notes.list };
}
//# sourceMappingURL=class.js.map