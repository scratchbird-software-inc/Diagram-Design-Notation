import type { SourceSet, VerifiedModel, VerifiedSources, Verifier, VerifyOptions } from '../../types/src/core.js';
import type { DecodeResult } from '../../language/src/index.js';
// Internal to DDN's verifier implementations; the verifier index does not
// re-export it, so the published bundles do not ship it.
type ModelVerifier = (input: SourceSet, options: VerifyOptions) => Promise<VerifiedSources>;
const modelVerifiers = new WeakMap<Verifier, ModelVerifier>();
/** How verifySourcesWithModel runs on `verifier`. */
export function registerModelVerifier(verifier: Verifier, run: ModelVerifier): void { modelVerifiers.set(verifier, run); }
export function modelVerifier(verifier: Verifier): ModelVerifier | undefined { return modelVerifiers.get(verifier); }
/** The full decode result, usable with the language package's patching functions. */
export function verifiedModel(decoded: DecodeResult): VerifiedModel {
    return Object.freeze({ ...decoded }) as unknown as VerifiedModel;
}
