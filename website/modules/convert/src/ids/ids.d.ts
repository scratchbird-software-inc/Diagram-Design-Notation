import { type ConversionResult } from '../common.js';
import { type TextExport } from '../ddn-read.js';
/** Convert an IDS 1.0 file to DDN (bim.requirements@1). Never throws. */
export declare function fromIds(source: string): ConversionResult;
/** Export the first bim.requirements@1 view of DDN text as an IDS 1.0 file. Never throws. */
export declare function toIds(ddn: string): TextExport;
