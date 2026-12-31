export interface SbnElement {
    readonly id: string;
    readonly name: string;
    readonly role: string;
    readonly title: string;
    readonly line: number;
    readonly props: Record<string, unknown>;
    readonly members: readonly string[];
}
export interface SbnView {
    readonly id: string;
    readonly name: string;
    readonly profile: string;
    readonly title: string;
    readonly line: number;
    readonly props: Record<string, unknown>;
    readonly elements: readonly SbnElement[];
}
export interface SbnRead {
    readonly views: readonly SbnView[];
    readonly problems: readonly {
        line: number;
        message: string;
    }[];
}
export declare function readSbn(text: string): SbnRead;
