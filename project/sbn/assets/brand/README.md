# SBN interface artwork

These are the project's existing SBN logo variants, preserved byte-for-byte.
`sbn.svg` is the blue mark for light surfaces; `sbn-dark.svg` is the white mark
for dark surfaces. The private review website retains the same marks alongside
the ScratchBird product-family artwork.

The standalone utilities embed the SVG bytes so downloaded HTML needs no
external logo file or network request. After an intentional artwork update,
run `node tooling/workspace/sbn-brand.mjs --write`; running that tool without
`--write` checks the generated TypeScript resource. Branding does not affect
SBN document data or exported diagrams.
