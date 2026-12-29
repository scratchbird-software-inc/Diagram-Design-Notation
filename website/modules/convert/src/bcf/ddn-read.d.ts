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
export declare function readDdn(text: string): DdnRead;
