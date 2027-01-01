// The short way to check SBN text. createSourceSet builds a source set from one text or from file
// names mapped to texts; verifyText verifies it in one call with the usual defaults.
import type { FileId, SourceSet, VerificationReport, Verifier, VerifyOptions } from '../../types/src/core.js';

export type TextInput = string | Readonly<Record<string, string>>;
export interface VerifyTextOptions extends Partial<VerifyOptions> {
    /** The verifier to use; by default the edition's profile packs. */
    readonly verifier?: Verifier;
}
const companion = /^﻿?(?:\s*(?:\/\/.*)?\n)*\s*version\s+["']?sbn[an]_v1\.00/;

/** One text becomes `main.sbnd`; with several files the entry is the first SBN file (not an SBNA/SBNN companion). */
export function createSourceSet(input: TextInput, entry?: FileId): SourceSet {
    const named: [string, string][] = typeof input === 'string' ? [['main.sbnd', input]] : Object.entries(input ?? {});
    if (!named.length) throw Error('createSourceSet needs SBN text or at least one file');
    for (const [id, text] of named) if (!id || typeof text !== 'string') throw Error('Each file needs a name and text: ' + String(id));
    const chosen = entry ?? (named.find(([, text]) => !companion.test(text)) ?? named[0]!)[0];
    if (!named.some(([id]) => id === chosen)) throw Error('The entry is not one of the files: ' + chosen);
    return { entry: chosen, files: named.map(([id, text]) => ({ id, text, revision: '1', encoding: 'utf-8' as const, writable: true })) };
}

/** A verifyText bound to a default verifier, created on first use and then reused. */
export function verifyTextWith(defaultVerifier: () => Verifier): (input: TextInput, options?: VerifyTextOptions) => Promise<VerificationReport> {
    let cached: Verifier | undefined;
    return (input, options = {}) => {
        const { verifier, ...rest } = options;
        const sources = createSourceSet(input);
        return (verifier ?? (cached ??= defaultVerifier())).verifySources(sources, { scope: { kind: 'workarea' }, level: 'review', purpose: 'design', ...rest });
    };
}
