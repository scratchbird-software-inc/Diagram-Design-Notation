import type { Bounds, Primitive } from '@ddn/types';
/** The artwork of the role icons: not part of a viewer's startup. A host installs it (`installRoleIcons`) or loads it (`loadRoleIcons`) before projecting; with none installed no role icon is drawn. */
export interface RoleIconData {
    readonly ROLE_ICONS: Readonly<Record<string, string>>;
    readonly ICON_PATHS: Readonly<Record<string, readonly string[]>>;
}
export declare function installRoleIcons(data: RoleIconData): void;
/** Load the artwork when it is not yet installed (a separate chunk in the modular build). Await it before projecting. */
export declare function loadRoleIcons(): Promise<void>;
/** Scale a path by `s` and move it by (tx, ty). Absolute commands are moved, relative ones only scaled; arc radii are scaled and arc flags kept. */
export declare function transformPath(d: string, s: number, tx: number, ty: number): string;
/** The icon of an element role, drawn as an outline in the box (the 24 x 24 grid of the artwork is scaled to the shorter side of the box and centred). */
export declare function roleIcon(role: string, b: Bounds, color: string): Primitive[] | undefined;
