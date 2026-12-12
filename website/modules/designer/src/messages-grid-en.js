/** English captions of the grid panel. They load with the panel (a separate chunk), not with the designer's startup. */
import { registerCatalogue } from '../../viewer/src/i18n.js';
export const gridPanelMessages = {
    'designer.grid.title': 'Grid settings',
    'designer.grid.default': '(default)', 'designer.grid.yes': 'yes', 'designer.grid.no': 'no',
    'designer.grid.header': 'Header', 'designer.grid.rows': 'Rows and text', 'designer.grid.columns': 'Columns', 'designer.grid.merges': 'Merged cells',
    'designer.grid.visible': 'Header visible', 'designer.grid.background': 'Background colour', 'designer.grid.fontSize': 'Font size', 'designer.grid.fontColor': 'Font colour',
    'designer.grid.align': 'Align', 'designer.grid.valign': 'Vertical align', 'designer.grid.odd': 'Odd row colour', 'designer.grid.even': 'Even row colour', 'designer.grid.wrap': 'Wrap text',
    'designer.grid.columnN': 'Column {n}', 'designer.grid.titleField': 'Title', 'designer.grid.field': 'Field', 'designer.grid.index': 'Column number (from 0)', 'designer.grid.kind': 'Kind', 'designer.grid.width': 'Width', 'designer.grid.widthValue': 'Width value', 'designer.grid.custom': 'custom (kept as written)',
    'designer.grid.up': 'Move left', 'designer.grid.down': 'Move right', 'designer.grid.remove': 'Remove column', 'designer.grid.addColumn': 'Add column',
    'designer.grid.mergeLine': 'Row {row}, column {column}: {rows} rows by {columns} columns', 'designer.grid.unmerge': 'Un-merge', 'designer.grid.merge': 'Merge',
    'designer.grid.row': 'Row', 'designer.grid.column': 'Column', 'designer.grid.rowspan': 'Rows to cover', 'designer.grid.colspan': 'Columns to cover',
    'designer.grid.merge.numbers': 'A merge needs whole numbers: a row and column from 0, and at least one row and one column to cover.',
    'designer.grid.merge.single': 'A merge covers more than one cell.', 'designer.grid.merge.overlap': 'Those cells are already part of a merge.', 'designer.grid.merge.none': 'No merged cell covers that place.',
};
registerCatalogue('en', gridPanelMessages);
//# sourceMappingURL=messages-grid-en.js.map