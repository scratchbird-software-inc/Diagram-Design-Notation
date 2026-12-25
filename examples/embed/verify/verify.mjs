// SPDX-License-Identifier: GPL-2.0-or-later
// Check DDN text from Node 18 or newer. Run from a copy of the DDN repository (the file sits beside its `modules/` folder): node examples/embed/verify/verify.mjs
import { verifyText } from '../../../website/download/ddn-verifier.js';

const report = await verifyText('erd Sales\n    Customer\n    Order\n    connect Customer to Order\n');
console.log(report.outcome);
for (const d of report.diagnostics) console.log(d.severity, d.code, d.message);
process.exitCode = report.outcome === 'valid' ? 0 : 1;
