/**
 * ngt.record@1: the words and numbers the renderer draws (the caption, the count line of a private list, a number as drawn). Kept apart from ngt.ts so that the verifier does not carry them.
 */
import { type NgtResult } from './ngt.js';
/** "3 participants, 5 ideas, 4 ranked" ("1 participant", "1 idea" when the number is 1; ranked is always "ranked"). */
export declare const ngtCaption: (people: number, ideas: number, ranked: number) => string;
/** "3 ideas": the count line of a private list. */
export declare const ngtCount: (ideas: number) => string;
/** p: the distinct names (ignoring case) of the private lists and of the ranks. */
export declare const ngtPeople: (result: NgtResult) => number;
/** A number as drawn: rounded to 4 decimals, trailing zeros and a bare point trimmed ("3", "2.5", "0.3333"); never "-0". */
export declare function ngtNumber(value: number): string;
