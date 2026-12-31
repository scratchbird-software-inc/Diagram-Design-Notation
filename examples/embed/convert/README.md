<!-- SPDX-License-Identifier: PostgreSQL -->
# Convert a Mermaid file to SBN
1. Get `sbn-convert.mjs` from the SBN download page. You need Node 18 or newer; nothing else.
2. Run `node sbn-convert.mjs pets.mmd > pets.sbnd`. The format comes from the `.mmd` ending.
3. Notes about anything approximated go to the screen (standard error), not into the file.
4. Exit codes: 0 converted, 1 nothing converted, 2 wrong use, 3 a file could not be read or written.
