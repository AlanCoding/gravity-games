import {it,expect} from 'vitest';
import '../runtime/register';
import {initialWorld} from '../runtime/state';
import {configurePlanetBWorkflow} from '../runtime/planet-b-workflow';
import {workflowView} from './workflow';
it('shows the configured strategy, dependencies and route allocation in the game view',()=>{const w=initialWorld();configurePlanetBWorkflow(w);const html=workflowView(w);expect(html).toContain('Planet B · first seed to Mars');expect(html).toContain('Target dependencies');expect(html).toContain('Route priority');expect(html).toContain('Waiting');expect(html).toContain('data-workflow-save');expect(html).toContain('Add condition node');});
