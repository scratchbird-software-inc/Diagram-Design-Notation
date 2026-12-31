/** English captions of the open/close control of a group. They load with the control (a separate chunk), not with the viewer's startup. */
import { registerCatalogue } from './i18n.js';
export const toggleMessages = {
    'viewer.group.collapse': 'Collapse {title}',
    'viewer.group.expand': 'Expand {title}',
} as const;
registerCatalogue('en', toggleMessages);
