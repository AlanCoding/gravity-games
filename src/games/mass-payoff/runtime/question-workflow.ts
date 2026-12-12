import {configureEarthShipping} from './growing-freight';
import {newSchedule} from './transport';
import {makeTarget} from './targets';
import {setRouteTarget} from './route-targets';
import {setProductionCadence} from './automation';
import {DAY,type World} from './state';

/** A second, inspectable strategy: commercial compute funds scientific compute.
 * This is a starting strategy, not a claim that the 10^34-work ending is balanced. */
export function configureQuestionWorkflow(w:World){
 if(w.locationPlans?.earth)throw new Error('Choose this strategy in a world without an Earth production target');
 configureEarthShipping(w);setProductionCadence(w,DAY);
 const industry=w.locationPlans!.earth.targets.find(t=>t.mode.kind==='Grow')!;
 industry.name='Convergent Instrumentality · Earth industry';
 industry.composition['question-satellite']=16;industry.composition['scientific-compute']=16000;
 const id=newSchedule(w,{origin:'earth',destination:'leo',craft:'starbarge',returnToOrigin:true,cargo:{},buyInputs:true},[],'full');
 const route=w.schedules.find(s=>s.id===id)!;
 route.name='Convergent Instrumentality · compute deployment';route.fleetLimit=100000;route.buyCargo=false;route.priority=100;
 setRouteTarget(w,id,makeTarget(w,'Commercial and scientific compute',{'ai-satellite':2,'question-satellite':1},{kind:'Grow'}));
 return {industry:industry.id,route:id};
}
