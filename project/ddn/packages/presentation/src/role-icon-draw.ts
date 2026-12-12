import type { Bounds, Primitive } from '@ddn/types';

/** The artwork of the role icons: not part of a viewer's startup. A host installs it (`installRoleIcons`) or loads it (`loadRoleIcons`) before projecting; with none installed no role icon is drawn. */
export interface RoleIconData { readonly ROLE_ICONS: Readonly<Record<string, string>>; readonly ICON_PATHS: Readonly<Record<string, readonly string[]>>; }
let artwork: RoleIconData | undefined;
export function installRoleIcons(data: RoleIconData): void { artwork = data; }
/** Load the artwork when it is not yet installed (a separate chunk in the modular build). Await it before projecting. */
export async function loadRoleIcons(): Promise<void> { if (!artwork) installRoleIcons(await import('./role-icons.js')); }

const NUMBER = /[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/y;
/** How many numbers each path command takes, and which of them (by position in the group) are coordinates of an x, a y, a radius or an arc flag. */
const ARITY: Readonly<Record<string, number>> = { m: 2, l: 2, h: 1, v: 1, c: 6, s: 4, q: 4, t: 2, a: 7, z: 0 };

/** Scale a path by `s` and move it by (tx, ty). Absolute commands are moved, relative ones only scaled; arc radii are scaled and arc flags kept. */
export function transformPath(d: string, s: number, tx: number, ty: number): string {
    const out: string[] = [];
    let i = 0, command = '';
    const n = d.length;
    const skip = () => { while (i < n && /[\s,]/.test(d[i]!)) i++; };
    const number = (): number => { NUMBER.lastIndex = i; const m = NUMBER.exec(d); if (!m) throw new Error('Bad path data: ' + d.slice(i, i + 12)); i = NUMBER.lastIndex; return Number(m[0]); };
    const flag = (): number => { skip(); const c = d[i]!; if (c !== '0' && c !== '1') throw new Error('Bad arc flag: ' + d.slice(i, i + 12)); i++; return Number(c); };
    const fmt = (v: number) => String(Math.round(v * 1000) / 1000);
    for (skip(); i < n; skip()) {
        const c = d[i]!;
        if (/[a-zA-Z]/.test(c)) { command = c; i++; out.push(c); if (command === 'z' || command === 'Z') continue; skip(); if (i >= n || /[a-zA-Z]/.test(d[i]!)) continue; }
        const lower = command.toLowerCase(), abs = command !== lower, take = ARITY[lower];
        if (take === undefined || take === 0) throw new Error('Bad path command: ' + command);
        const v: number[] = [];
        for (let k = 0; k < take; k++) { skip(); v.push(lower === 'a' && (k === 3 || k === 4) ? flag() : number()); }
        const moved = v.map((value, k) => {
            if (lower === 'a') return k < 2 ? value * s : k === 5 ? value * s + (abs ? tx : 0) : k === 6 ? value * s + (abs ? ty : 0) : value;
            if (lower === 'h') return value * s + (abs ? tx : 0);
            if (lower === 'v') return value * s + (abs ? ty : 0);
            return value * s + (abs ? (k % 2 === 0 ? tx : ty) : 0);
        });
        const group = moved.map(fmt).join(' ');
        out.push(out.length && !/[a-zA-Z]$/.test(out[out.length - 1]!) ? ' ' + group : group);
        if (lower === 'm') command = abs ? 'L' : 'l';
    }
    return out.join('');
}

/** The icon of an element role, drawn as an outline in the box (the 24 x 24 grid of the artwork is scaled to the shorter side of the box and centred). */
export function roleIcon(role: string, b: Bounds, color: string): Primitive[] | undefined {
    const name = artwork?.ROLE_ICONS[role], parts = name ? artwork!.ICON_PATHS[name] : undefined;
    if (!parts) return undefined;
    const size = Math.min(b.width, b.height), s = size / 24, tx = b.x + (b.width - size) / 2, ty = b.y + (b.height - size) / 2;
    return parts.map(d => ({ kind: 'path', d: transformPath(d, s, tx, ty), paint: { fill: 'none', stroke: color, 'stroke-width': Math.max(1, 1.6 * s * 1.2), 'stroke-linecap': 'round', 'stroke-linejoin': 'round' } }) as Primitive);
}
