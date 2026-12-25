<!-- SPDX-License-Identifier: GPL-2.0-or-later -->
# Check a DDN file from Node
1. You need Node 18 or newer and a copy of this repository (the verifier needs the `website/modules` folder).
2. Run `node examples/embed/verify/verify.mjs`. It prints `valid` and exits with 0.
3. Put a mistake in the text (try `veiw V as ddn@1`). It prints the problem and exits with 1.
4. The import points at `website/download/ddn-verifier.js`, which loads its code from the `modules/` folder beside it; to use your own copy, point it at that file and keep the folder.
