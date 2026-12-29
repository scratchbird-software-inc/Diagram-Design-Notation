import { type ConversionResult } from '../common.js';
import type { TextExport } from '../ddn-read.js';
import { type EventViewName } from './events.js';
export interface XesOptions {
    /** Which diagram type to write the events into (default: discovery). */
    readonly view?: EventViewName | string;
}
/** Convert an XES event log to DDN. Never throws. */
export declare function fromXes(source: string, options?: XesOptions): ConversionResult;
/** Export the events of the first event-log view of DDN text as XES. Never throws. */
export declare function toXes(ddn: string): TextExport;
