// Item 1.18 step 3: DDN's own minimal animation. A connector with `motion flow` or `motion pulse` keeps
// its drawn route; the route path carries a bounded `ddn-motion` paint record that the SVG writer turns
// into SMIL (markers travelling along the route, or a pulsing stroke). The defaults are the codex's
// recorded absence values: marker circle, size 8 px, rate 1, speed 60 px/s, the relation colour for
// markers and the base theme accent for pulses.
import type { Json, Primitive } from '@ddn/types';
import { num, object, str } from './model.js';

export const motionDefaults = { marker: 'circle', size: 8, rate: 1, speed: 60, pulse: '#244cb4', pulsePeriod: 1.6 } as const;

/** The paint record for a connector's motion, or undefined when it does not move. */
export function motionPaint(properties: Json | undefined, stroke: string): Json | undefined {
    const p = object(properties), kind = str(p.motion);
    if (kind !== 'flow' && kind !== 'pulse') return undefined;
    const marker = ['circle', 'square', 'rect'].includes(str(p.marker)) ? str(p.marker) : motionDefaults.marker;
    return {
        kind, marker,
        size: Math.min(128, Math.max(0.01, num(p.marker_size, motionDefaults.size))),
        rate: Math.min(32, Math.max(1, Math.round(num(p.rate, motionDefaults.rate)))),
        speed: Math.min(10000, Math.max(0.01, num(p.speed, motionDefaults.speed))),
        color: str(p.marker_color, stroke),
        pulse: str(p.pulse_color, motionDefaults.pulse),
    };
}

/** Adds the motion record to a connector's route: its first open path (arrowheads are filled). */
export function withMotion(primitives: readonly Primitive[], properties: Json | undefined): readonly Primitive[] {
    const route = primitives.findIndex(p => p.kind === 'path' && (p.paint.fill === 'none' || p.paint.fill === undefined));
    if (route < 0) return primitives;
    const path = primitives[route] as Extract<Primitive, { kind: 'path' }>;
    const motion = motionPaint(properties, str(path.paint.stroke, '#64748b'));
    if (!motion) return primitives;
    return primitives.map((p, i) => i === route ? { ...path, paint: { ...path.paint, 'ddn-motion': motion } } : p);
}
