// Converters live outside the viewer and designer: they are an optional pack (ddn-convert) beside the tool page, loaded the
// first time one is used. This is the designer's and the API's way to reach them. Without the pack nothing is converted
// and the result says why.
import type { ConversionResult } from '../../convert/src/index.js';

interface ConverterPack { fromMermaid(text: string): ConversionResult }
interface Host { DDN_LOAD_CONVERTER?: () => Promise<ConverterPack | undefined> }

/** Convert Mermaid text to DDN with the converter pack. Resolves with an explanation, never an error, when the pack is missing. */
export async function fromMermaid(text: string): Promise<ConversionResult> {
    const pack = await (globalThis as Host).DDN_LOAD_CONVERTER?.().catch(() => undefined);
    if (!pack) return { ddn: '', diagram: '', report: [{ line: 0, kind: 'unsupported', message: 'The converter pack (ddn-convert.js) was not found beside this page, so nothing was converted.' }] };
    return pack.fromMermaid(text);
}
