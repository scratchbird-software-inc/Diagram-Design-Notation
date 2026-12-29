import { type Notes } from '../common.js';
import { buildEventLog } from '../../../profiles/src/eventlog.js';
import { type DdnViewRead } from '../ddn-read.js';
export type EventViewName = 'discovery' | 'conformance' | 'performance';
export declare const EVENT_VIEWS: Record<EventViewName, {
    profile: string;
    bag: string;
}>;
export declare const isEventView: (value: unknown) => value is EventViewName;
/** One event as a source file gave it, before the checks. `at` and `start` are the source's time text. */
export interface RawEvent {
    readonly line: number;
    readonly caseId: string;
    readonly activity: string;
    readonly at: string;
    readonly start?: string;
}
export interface TimeRead {
    readonly text: string;
    readonly fraction: boolean;
    readonly shifted: boolean;
    readonly assumedUtc: boolean;
}
/**
 * Read a time as the sources write it (ISO 8601 with a T or a space, a date alone, seconds and fractions, Z or an offset) and write it
 * as DDN reads it: UTC, `YYYY-MM-DD`, `YYYY-MM-DDTHH:MM` or `YYYY-MM-DDTHH:MM:SS` (seconds only when not zero). Fractions of a second are cut. A time with no zone is
 * taken as UTC. Undefined when the text is not a time or the date does not exist.
 */
export declare function readTime(raw: string): TimeRead | undefined;
export interface EventsToDdn {
    readonly ddn: string;
    readonly carried: number;
}
/**
 * Write events as DDN: one view of the asked type holding one object for each event. Events are checked as the profiles check them
 * (case, activity, readable times, start not after finish, 500 events, 60 cases, 30 activities); each one that cannot be carried is
 * reported with the line of the source it came from.
 */
export declare function eventsToDdn(events: readonly RawEvent[], view: EventViewName, title: string, notes: Notes): EventsToDdn;
export interface ExportEvent {
    readonly name: string;
    readonly line: number;
    readonly caseId: string;
    readonly activity: string;
    readonly at: string;
    readonly start?: string;
    readonly order: number;
}
export interface EventRead {
    readonly view: DdnViewRead;
    readonly events: ExportEvent[];
    readonly log: ReturnType<typeof buildEventLog>;
}
/**
 * Read the events of the first event-log view (discovery, conformance or performance) of DDN text. Events the profile would not read
 * (no case, activity or time, a time that cannot be read, past a limit) are left out and reported; the rest are in the order written.
 */
export declare function readEvents(ddn: string, notes: Notes): EventRead | undefined;
