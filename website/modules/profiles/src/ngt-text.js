/**
 * ngt.record@1: the words and numbers the renderer draws (the caption, the count line of a private list, a number as drawn). Kept apart from ngt.ts so that the verifier does not carry them.
 */
import { same } from './ngt.js';
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
/** "3 participants, 5 ideas, 4 ranked" ("1 participant", "1 idea" when the number is 1; ranked is always "ranked"). */
export const ngtCaption = (people, ideas, ranked) => `${plural(people, 'participant', 'participants')}, ${plural(ideas, 'idea', 'ideas')}, ${ranked} ranked`;
/** "3 ideas": the count line of a private list. */
export const ngtCount = (ideas) => plural(ideas, 'idea', 'ideas');
/** p: the distinct names (ignoring case) of the private lists and of the ranks. */
export const ngtPeople = (result) => new Set([...result.privates.map(p => same(p.heading)).filter(Boolean), ...result.participants.map(same)]).size;
/** A number as drawn: rounded to 4 decimals, trailing zeros and a bare point trimmed ("3", "2.5", "0.3333"); never "-0". */
export function ngtNumber(value) {
    let text = value.toFixed(4);
    if (text.includes('.'))
        text = text.replace(/0+$/, '').replace(/\.$/, '');
    return text === '-0' ? '0' : text;
}
//# sourceMappingURL=ngt-text.js.map