<!-- SPDX-License-Identifier: GPL-2.0-or-later -->
# Convert a Mermaid file to DDN
1. Get `ddn-convert.mjs` from the DDN download page. You need Node 18 or newer; nothing else.
2. Run `node ddn-convert.mjs pets.mmd > pets.ddn`. The format comes from the `.mmd` ending.
3. Notes about anything approximated go to the screen (standard error), not into the file.
4. Exit codes: 0 converted, 1 nothing converted, 2 wrong use, 3 a file could not be read or written.
