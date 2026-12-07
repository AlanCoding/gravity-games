import { AutoplayCache, planAutoplay, type AutoPlan } from './autoplay';
import type { BeanstalkSystemState } from './physics/model';
import type { TransferOpportunity } from './gameLogic';

export type PlanningRequest = {
  revision: number;
  state: BeanstalkSystemState;
  available: TransferOpportunity[];
  preferred: 'upmass' | 'downmass';
  netAdmittedTons: number;
};
export type PlanningResponse = { revision: number; plan: AutoPlan | null; milliseconds: number; error?: string };
let revision = -1;
let cache = new AutoplayCache();
self.onmessage = (event: MessageEvent<PlanningRequest>) => {
  const request = event.data;
  if (request.revision !== revision) { revision = request.revision; cache = new AutoplayCache(); }
  const started = performance.now();
  let plan: AutoPlan | null = null;
  let error: string | undefined;
  try {
    plan = planAutoplay(request.state, [], request.preferred, {
      available: request.available, netAdmittedTons: request.netAdmittedTons, cache,
    });
  } catch (cause) { error = String(cause); }
  self.postMessage({ revision: request.revision, plan, milliseconds: performance.now() - started, error } satisfies PlanningResponse);
};
