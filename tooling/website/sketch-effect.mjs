/**
 * How much the hand-drawn look changes a picture, so the gallery never calls a third look "Sketch" when the picture does not look sketched.
 * Both pictures are the same diagram in the same colours (the `neutral` theme), one with `style.look "handdrawn"` and one without.
 * The hand-drawn code wobbles an outline and gives it round line ends (`stroke-linecap="round"`); the plain picture has few of those.
 * The measure is the share of drawn shapes (path, polygon, polyline, line, rect, circle, ellipse) of the hand-drawn picture that carry
 * round line ends and are not matched by a round-ended shape of the plain picture.
 * Shapes inside <clipPath> and <defs> are not counted (see `drawn`).
 * SKETCH_MINIMUM_SHARE: most of the picture must be hand drawn. Measured on 2026-12-23 against the real hand-drawn look, 219 of the 220 pictures
 * reach 0.5 or more (the exception is the word cloud); 0.5 is a floor that a mostly wobbled drawing passes.
 * SKETCH_MAX_WIDTH: the share says the shapes are wobbled, not that a reader can see it. The wobble is about 2.5 pixels in the picture's own
 * units, so a wide picture shrunk to gallery size (about 700 pixels) shows less than a pixel of it. Judged by eye on 2026-12-23: pictures up to
 * about 1250 units wide read as pen drawings at 700 pixels, those near 1600 barely, those over 1800 not at all. 1400 (a scale of one half) is the limit.
 */
export const SKETCH_MINIMUM_SHARE = 0.5;
export const SKETCH_MAX_WIDTH = 1400;
/** Width of a picture in its own units (its view box, else its width attribute); 0 when it states neither. */
export const svgWidth = svg => { const head = svg.slice(0, 800), box = /viewBox="\s*[-\d.]+[\s,]+[-\d.]+[\s,]+([\d.]+)/.exec(head) ?? /\swidth="([\d.]+)/.exec(head); return box ? Number(box[1]) : 0; };
// Shapes inside <clipPath> and <defs> are clip rectangles and definitions, not drawn marks; the look leaves them alone by design,
// so they are left out of the count (a fishbone picture holds about 45 copies of one clip rectangle).
const drawn = svg => svg.replace(/<(clipPath|defs)\b[\s\S]*?<\/\1>/g, '');
const SHAPE = /<(?:path|polygon|polyline|line|rect|circle|ellipse)\b[^>]*>/g;
const roundEnded = svg => (drawn(svg).match(SHAPE) ?? []).filter(tag => tag.includes('stroke-linecap="round"')).length;
export function sketchEffect(plainSvg, sketchSvg) {
    const shapes = (drawn(sketchSvg).match(SHAPE) ?? []).length, wobbled = Math.max(0, roundEnded(sketchSvg) - roundEnded(plainSvg));
    return {shapes, wobbled, share: shapes ? wobbled / shapes : 0};
}
/** Throws when a card declares the Sketch look but its sketch picture is not hand drawn or is too wide for the wobble to show. */
export function assertSketchVisible(id, plainSvg, sketchSvg, standardSvg) {
    if (sketchSvg === standardSvg) throw Error('The card ' + id + ' declares the Sketch look but its sketch picture is the standard picture');
    const effect = sketchEffect(plainSvg, sketchSvg);
    if (effect.share < SKETCH_MINIMUM_SHARE) throw Error('The card ' + id + ' declares the Sketch look but only ' + effect.wobbled + ' of its ' + effect.shapes + ' shapes are hand drawn (' + effect.share.toFixed(2) + ', minimum ' + SKETCH_MINIMUM_SHARE + '); use "forest"');
    const width = svgWidth(sketchSvg);
    if (width > SKETCH_MAX_WIDTH) throw Error('The card ' + id + ' declares the Sketch look but its picture is ' + Math.round(width) + ' units wide (limit ' + SKETCH_MAX_WIDTH + '), so the wobble is under a pixel at gallery size; use "forest"');
    return effect;
}
