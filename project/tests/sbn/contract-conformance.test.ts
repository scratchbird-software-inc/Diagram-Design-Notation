/** Compile-time only; never executed. Each shipped implementation must fit its
 *  declaration in the contract, so `check` fails when the two drift apart. */
import type * as Core from '@sbn/types/core';
import type * as Browser from '@sbn/types/browser';
import type * as ViewerCore from '../../sbn/packages/viewer/src/core.js';
import type * as ViewerIndex from '../../sbn/packages/viewer/src/index.js';
import type * as ViewerNative from '../../sbn/packages/viewer/src/native.js';
import type * as Theme from '../../sbn/packages/viewer/src/ui-theme.js';
import type * as Fonts from '../../sbn/packages/viewer/src/fonts.js';
import type * as Dialogs from '../../sbn/packages/viewer/src/dialogs.js';
import type * as Designer from '../../sbn/packages/designer/src/index.js';
import type * as Presets from '../../sbn/packages/designer/src/presets.js';
import type * as Profiles from '../../sbn/packages/profiles/src/index.js';
import type * as ProfilesNative from '../../sbn/packages/profiles/src/native.js';
import type * as PresentationPack from '../../sbn/packages/presentation/src/pack.js';
import type * as Projection from '../../sbn/packages/presentation/src/project-core.js';
import type * as Runtime from '../../sbn/packages/runtime/src/index.js';
import type * as RuntimeNative from '../../sbn/packages/runtime/src/native.js';
import type * as Commands from '../../sbn/packages/runtime/src/commands.js';
import type * as Verifier from '../../sbn/packages/verifier/src/index.js';
import type * as ModularLoading from '../../sbn/packages/standalone/src/modular-loading.js';
import type * as ModularRuntime from '../../sbn/packages/standalone/src/modular-runtime.js';
import type * as ModularVerifier from '../../sbn/packages/standalone/src/modular-verifier.js';
import type * as ModularViewer from '../../sbn/packages/standalone/src/modular-viewer.js';

type Fits<Implementation extends Declared, Declared> = [Implementation, Declared];
type Same<A extends B, B extends C, C = A> = [A, B];

export type Functions = [
    Fits<typeof ViewerCore.getViewerHandle, typeof Browser.getViewerHandle>,
    Fits<typeof ViewerCore.renderPreviewPrimitives, typeof Browser.renderPreviewPrimitives>,
    Fits<typeof ViewerIndex.createViewer, typeof Browser.createViewer>,
    Fits<typeof ViewerNative.createViewer, typeof Browser.createViewer>,
    Fits<typeof ModularViewer.createViewer, typeof Browser.createViewer>,
    Fits<typeof Designer.createDesigner, typeof Browser.createDesigner>,
    Fits<typeof Theme.installUITheme, typeof Browser.installUITheme>,
    Fits<typeof Theme.setUITheme, typeof Browser.setUITheme>,
    Fits<typeof Fonts.listFonts, typeof Browser.listFonts>,
    Fits<typeof Fonts.installFontResources, typeof Browser.installFontResources>,
    Fits<typeof Fonts.loadFontFile, typeof Browser.loadFontFile>,
    Fits<typeof Fonts.getFontResources, typeof Browser.getFontResources>,
    Fits<typeof Dialogs.createStandardDialog, typeof Browser.createStandardDialog>,
    Fits<typeof Dialogs.colourField, typeof Browser.colourField>,
    Fits<typeof ModularLoading.createModularBrowserOptions, typeof Browser.createBrowserRuntimeOptions>,
    Fits<typeof ModularLoading.createModularRuntimeOptions, typeof Browser.createModularRuntimeOptions>,
    Fits<typeof Runtime.createRuntime, typeof Core.createRuntime>,
    Fits<typeof RuntimeNative.createRuntime, typeof Core.createRuntime>,
    Fits<typeof ModularRuntime.createModularRuntime, typeof Core.createRuntime>,
    Fits<typeof Verifier.createVerifier, typeof Core.createVerifier>,
    Fits<typeof ModularVerifier.createModularVerifier, typeof Core.createVerifier>,
    Fits<typeof Verifier.verifySourcesWithModel, typeof Core.verifySourcesWithModel>,
    Fits<typeof Verifier.verifyDecoded, typeof Core.verifyDecoded>,
    Fits<typeof ProfilesNative.createNativePack, typeof Core.createNativePack>,
    Fits<typeof Profiles.createNativePack, typeof Core.createNativePack>,
    Fits<typeof Profiles.createCompletePack, typeof Core.createCompletePack>,
    Fits<typeof Profiles.analyzeProfile, typeof Core.analyzeProfile>,
    Fits<typeof PresentationPack.createCompletePresentationPack, typeof Core.createCompletePresentationPack>,
    Fits<typeof Commands.createNativeCommandPack, typeof Core.createNativeCommandPack>,
    Fits<typeof Commands.createCommandService, typeof Core.createCommandService>,
    Fits<typeof Runtime.createNativeRuntimeOptions, typeof Core.createNativeRuntimeOptions>,
    Fits<typeof RuntimeNative.createNativeRuntimeOptions, typeof Core.createNativeRuntimeOptions>,
    Fits<typeof Runtime.createCompleteRuntimeOptions, typeof Core.createCompleteRuntimeOptions>,
    Fits<typeof Presets.parsePresetPack, typeof Core.parsePresetPack>,
    Fits<typeof Presets.serializePresetPack, typeof Core.serializePresetPack>,
    // verifyDecodedSources is not listed: it takes the language package's DecodeResult, which
    // the contract describes structurally as VerifiedModel; the decode it reuses is matched at
    // run time against the captured sources.
];
export type Values = [
    Same<typeof Theme.UI_THEME_NAMES, typeof Browser.UI_THEME_NAMES>,
    Fits<typeof Theme.UI_THEME_TOKEN_NAMES, typeof Browser.UI_THEME_TOKEN_NAMES>,
];
export type Shapes = [
    Fits<ViewerCore.ViewerHandle, Browser.ViewerHandle>,
    Fits<Projection.Projection, Browser.Projection>,
    Fits<Projection.ProjectedRecord, Browser.ProjectedRecord>,
    Same<Theme.UIThemeName, Browser.UIThemeName>,
    Same<Theme.UIThemeToken, Browser.UIThemeToken>,
    Same<Theme.UITokenOverrides, Browser.UITokenOverrides>,
    Same<Fonts.FontResource, Browser.FontResource>,
    Same<Fonts.FontOption, Browser.FontOption>,
    Same<Fonts.LocalFontOptions, Browser.LocalFontOptions>,
    Same<Dialogs.StandardDialogOptions, Browser.StandardDialogOptions>,
    Same<Dialogs.StandardDialog, Browser.StandardDialog>,
    Same<Dialogs.ColourFieldOptions, Browser.ColourFieldOptions>,
    Same<Presets.AppearancePreset, Core.AppearancePreset>,
    Same<Presets.PresetPack, Core.PresetPack>,
];
