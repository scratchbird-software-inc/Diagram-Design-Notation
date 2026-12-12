/** Complete convenience assembly; optional hosts import individual family installers. */
import '../../profiles/src/index.js';
import * as roleIconArtwork from './role-icons.js';
import { installRoleIcons } from './role-icon-draw.js';
import { installGraphsPresentation } from './family-graphs.js';
import { installChartsPresentation } from './family-charts.js';
import { installGeographyPresentation } from './family-geography.js';
import { installSurfacesPresentation } from './family-surfaces.js';
installRoleIcons(roleIconArtwork);
installGraphsPresentation();
installChartsPresentation();
installGeographyPresentation();
installSurfacesPresentation();
//# sourceMappingURL=complete-renderers.js.map