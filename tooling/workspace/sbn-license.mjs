import {copyFileSync, readFileSync} from 'node:fs';
import {join} from 'node:path';
import {root} from './context.mjs';

export const sbnLicense = 'GPL-2.0-or-later';
export const sbnProject = 'https://github.com/ScratchBird-Software-Inc/ScratchBird-Notation';
export const sbnSponsor = 'https://scratchbird.ca';
export const sbnCopyright = 'Copyright (c) 2026 ScratchBird Software Inc. and SBN contributors.';
export const sbnLicenseFiles = ['LICENSE', 'NOTICE.md'];
export const sbnLicenseMetadata = {license: sbnLicense, licenseFile: 'LICENSE', notices: 'NOTICE.md', copyright: sbnCopyright, project: sbnProject, sponsor: sbnSponsor};
export const sbnScriptNotice = `/*! SBN — ScratchBird Notation\n * ${sbnCopyright}\n * SPDX-License-Identifier: ${sbnLicense}\n * Free and open-source software. See LICENSE and NOTICE.md.\n * Sponsored by ScratchBird Software Inc. — ${sbnSponsor}\n * Public project: ${sbnProject}\n */\n`;

export function copySbnLicense(destination) {
    for (const file of sbnLicenseFiles) copyFileSync(join(root, 'project/sbn', file), join(destination, file));
}

/** A single downloaded HTML utility keeps the complete licence with its code. */
export function sbnHtmlNotice() {
    return '<meta name="license" content="' + sbnLicense + '">\n<!-- SBN — ScratchBird Notation. ' + sbnCopyright + ' -->\n' +
        '<script type="text/plain" id="sbn-license">\nSBN — ScratchBird Notation\n' + sbnCopyright + '\nSPDX-License-Identifier: ' + sbnLicense +
        '\nFree and open-source software sponsored by ScratchBird Software Inc.\n' + sbnSponsor + '\nPublic project: ' + sbnProject +
        '\n\n' + readFileSync(join(root, 'project/sbn/LICENSE'), 'utf8') + '\n</script>\n';
}
