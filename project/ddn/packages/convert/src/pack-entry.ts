// The converter pack: this module is bundled on its own into the optional resource ddn-convert (a classic script beside
// the tool pages, the standalone converter page and the command-line tool). It hands the converters to whoever loaded it.
import { fromMermaid, MERMAID_TYPES, MERMAID_UNSUPPORTED } from './index.js';
interface Registrar { DDN_REGISTER_CONVERTER?: (converters: { fromMermaid: typeof fromMermaid; MERMAID_TYPES: typeof MERMAID_TYPES; MERMAID_UNSUPPORTED: typeof MERMAID_UNSUPPORTED }) => void }
(globalThis as Registrar).DDN_REGISTER_CONVERTER?.({ fromMermaid, MERMAID_TYPES, MERMAID_UNSUPPORTED });
