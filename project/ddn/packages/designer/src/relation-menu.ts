import {relationPresentation, pathValue, type ProjectedRecord} from '../../presentation/src/native.js';
import {t} from '../../viewer/src/i18n.js';
import './messages-parts-en.js';

export type ContextMenuItem = readonly [string, () => void, {
    readonly name: string;
    readonly checked: boolean;
    readonly disabled: boolean;
    readonly title: string;
}?];

/** Presentation switches affect only the selected occurrence in this view. */
export function relationMenuItems(
    entry: ProjectedRecord,
    viewProperties: ProjectedRecord['effective'],
    editable: boolean,
    change: (path: string, value: boolean | string) => void,
): ContextMenuItem[] {
    const state = relationPresentation(entry, viewProperties);
    const disabled = !state.allowed || !editable;
    const reason = !state.allowed ? t('relationMenu.reason.internal')
        : !editable ? t('relationMenu.reason.readonly') : '';
    const legendHidden = pathValue(viewProperties, 'legend.placement') === 'none' || pathValue(viewProperties, 'chrome.legend') === 'off';
    const item = (name: string, caption: string, checked: boolean, path: string, value: boolean | string, help: string): ContextMenuItem =>
        [caption, () => change(path, value), {name, checked, disabled, title: reason || help}];
    return [
        item(t('relationMenu.labelVisible.name'), t('relationMenu.labelVisible', {state: t(state.visible ? 'relationMenu.visible' : 'relationMenu.invisible')}), state.visible,
            'label.visible', !state.visible, t('relationMenu.labelVisible.help')),
        item(t('relationMenu.number.name'), t('relationMenu.format', {format: t(state.mode === 'numbers' ? 'relationMenu.number' : state.mode === 'tokens' ? 'relationMenu.token' : 'relationMenu.text')}), state.mode === 'numbers',
            'label.mode', state.mode === 'numbers' ? 'text' : 'numbers', t('relationMenu.number.help')),
        item(t('relationMenu.legend.name'), t('relationMenu.legend', {state: t(state.inLegend ? 'relationMenu.included' : 'relationMenu.excluded')}), state.inLegend,
            'legend.include', !state.inLegend, t(legendHidden ? 'relationMenu.legend.helpHidden' : 'relationMenu.legend.help')),
    ];
}
