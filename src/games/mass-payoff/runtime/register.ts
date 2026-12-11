/** Load executable catalog additions before reference generators enumerate definitions. */
import './production';
export {};

import {installOnlineCatalog} from './online-catalog';
installOnlineCatalog();
