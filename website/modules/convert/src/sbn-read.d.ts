import type { ConversionNote } from './common.js';
/** The result of an export: the file's text, and what the file could not hold or had to be filled in for. */
export interface TextExport {
    /** The file's text. Empty when nothing could be exported. */
    readonly text: string;
    /** The target format, for example "ids" or "xes". */
    readonly format: string;
    /** The DDN diagram type the export read, for example "bim.requirements@1". */
    readonly profile?: string;
    /** `line` is the line of the DDN text the note is about (0 when it is about the whole file). */
    readonly report: readonly ConversionNote[];
}
export interface DdnItem {
    /** The name written after `element`. */
    readonly name: string;
    /** `with id`, else the name. */
    readonly id: string;
    /** The title after ` : `, else `with title`. */
    readonly title?: string;
    /** The word after `as` (quotes removed); `container` when elements are nested in it, else `object`, when none is written. */
    readonly role: string;
    /** Everything under the element's `with` (dotted keys become nested objects). */
    readonly props: Record<string, unknown>;
    /** `props.metadata` when it is an object. */
    readonly meta: Readonly<Record<string, unknown>>;
    /** Elements written nested in this one. */
    readonly children: DdnItem[];
    /** The ids of the nested elements, then the ids listed in `with members`. */
    readonly members: readonly string[];
    readonly line: number;
}
export interface DdnViewRead {
    readonly profile: string;
    readonly name: string;
    readonly title?: string;
    /** The elements written directly in the view, in the order written (an element inside a container is in `children`). */
    readonly items: DdnItem[];
    /** Connectors and the like in the view. */
    readonly relations: number;
}
/** What `readDdn` returns for the exporters that need every view and the long form. */
export interface DdnElement {
    readonly id: string;
    readonly name: string;
    readonly role: string;
    readonly title: string;
    readonly line: number;
    readonly props: Record<string, unknown>;
    readonly members: readonly string[];
}
export interface DdnView {
    readonly id: string;
    readonly name: string;
    readonly profile: string;
    readonly title: string;
    readonly line: number;
    readonly props: Record<string, unknown>;
    readonly elements: readonly DdnElement[];
}
export interface DdnRead {
    readonly views: readonly DdnView[];
    readonly problems: readonly {
        line: number;
        message: string;
    }[];
}
/**
 * Read the first view of one of the given diagram types from DDN text. Problems with the text, and any other views, are written to
 * `notes`; undefined when the text has no such view.
 */
export declare function readDdnView(text: string, profiles: readonly string[], notes: {
    problem(line: number, message: string): void;
}): DdnViewRead | undefined;
/** Every view of the DDN text, with the elements of each (a long-form view lists them in `selection.include`), for the exporters that choose among views. */
export declare function readDdn(text: string): DdnRead;
/** A metadata value (in the bag of the diagram type) as text: strings as written, numbers and words as written; undefined when not written. */
export declare function field(item: DdnItem, bagName: string, key: string): string | undefined;
