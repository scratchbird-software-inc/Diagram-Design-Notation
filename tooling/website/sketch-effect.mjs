/**
 * How much the hand-drawn look changes a picture, so the gallery never calls a third look "Sketch" when the picture does not look sketched.
 * Both pictures are the same diagram in the same colours (the `neutral` theme), one with `style.look "handdrawn"` and one without.
 * The hand-drawn code wobbles an outline and gives it round line ends (`stroke-linecap="round"`); the plain picture has few of those.
 * The measure is the share of drawn shapes (path, polygon, polyline, line, rect, circle, ellipse) of the hand-drawn picture that carry
 * round line ends and are not matched by a round-ended shape of the plain picture.
 * Shapes inside <clipPath> and <defs> are not counted (see `drawn`).
 * SKETCH_MINIMUM_SHARE: most of the picture must be hand drawn. The values measured on 2026-12-23 ran from 0 to 0.42 and none of
 * the 158 pictures looked hand drawn at gallery size (the wobble is one pixel or less), so no card qualified; 0.5 is a floor chosen so that
 * a drawing whose shapes are mostly wobbled passes. It has not been checked against a picture drawn that way, because none exists yet.
 */
export const SKETCH_MINIMUM_SHARE = 0.5;
// Shapes inside <clipPath> and <defs> are clip rectangles and definitions, not drawn marks; the look leaves them alone by design,
// so they are left out of the count (a fishbone picture holds about 45 copies of one clip rectangle).
const drawn = svg => svg.replace(/<(clipPath|defs)\b[\s\S]*?<\/\1>/g, '');
const SHAPE = /<(?:path|polygon|polyline|line|rect|circle|ellipse)\b[^>]*>/g;
const roundEnded = svg => (drawn(svg).match(SHAPE) ?? []).filter(tag => tag.includes('stroke-linecap="round"')).length;
export function sketchEffect(plainSvg, sketchSvg) {
    const shapes = (drawn(sketchSvg).match(SHAPE) ?? []).length, wobbled = Math.max(0, roundEnded(sketchSvg) - roundEnded(plainSvg));
    return {shapes, wobbled, share: shapes ? wobbled / shapes : 0};
}
/** Throws when a card declares the Sketch look but its sketch picture is not hand drawn. */
export function assertSketchVisible(id, plainSvg, sketchSvg, standardSvg) {
    if (sketchSvg === standardSvg) throw Error('The card ' + id + ' declares the Sketch look but its sketch picture is the standard picture');
    const effect = sketchEffect(plainSvg, sketchSvg);
    if (effect.share < SKETCH_MINIMUM_SHARE) throw Error('The card ' + id + ' declares the Sketch look but only ' + effect.wobbled + ' of its ' + effect.shapes + ' shapes are hand drawn (' + effect.share.toFixed(2) + ', minimum ' + SKETCH_MINIMUM_SHARE + '); use "forest"');
    return effect;
}
