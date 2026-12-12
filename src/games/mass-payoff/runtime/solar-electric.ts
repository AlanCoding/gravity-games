import {items,locations,spacecraft} from '../data/catalog';
import type {JourneyPlan} from './state';
import type {RouteModel,JourneyPreview} from './transport';

/** Finite-thrust gameplay envelope. Not a propagated low-thrust trajectory.
 * The 1.5 spiral multiplier and endpoint worst-case sunlight are authored margins. */
export function solarElectricJourney(plan:JourneyPlan,payload:number,routes:RouteModel[],extraDv:number):Pick<JourneyPreview,'propellant'|'returnPropellant'|'arrivalSeconds'|'duration'|'launch'|'phases'>{
 const route=routes.find(r=>r.from===plan.origin&&r.to===plan.destination);
 const back=routes.find(r=>r.from===plan.destination&&r.to===plan.origin);
 if(!route||route.mode!=='vacuum'||plan.returnToOrigin&&(!back||back.mode!=='vacuum'))throw new Error('Solar electric tug requires qualified orbit-to-orbit legs');
 const craft=spacecraft.find(c=>c.id===plan.craft)!,dry=items[craft.id].kgPerUnit,ve=craft.ispSeconds*9.80665;
 const sunlight=Math.min(...[plan.origin,plan.destination].map(id=>{const l=locations.find(l=>l.id===id)!;return l.solarAvailability/l.solarDistanceAu**2;}));
 const power=craft.powerW*Math.min(1,sunlight),thrust=craft.thrustN*power/craft.powerW;
 if(!(thrust>0))throw new Error('No qualified solar-electric operating power');
 const returnFuel=plan.returnToOrigin?dry*Math.expm1((back!.dv+extraDv)*1.5/ve):0;
 const outwardFuel=(dry+payload+returnFuel)*Math.expm1((route.dv+extraDv)*1.5/ve);
 const total=outwardFuel+returnFuel;
 if(total>craft.tankKg)throw new Error('Solar electric oxygen tank exceeded');
 const arrival=Math.ceil(route.days*86400+outwardFuel*ve/thrust);
 const duration=arrival+(plan.returnToOrigin?Math.ceil(back!.days*86400+returnFuel*ve/thrust):0);
 return {propellant:{'liquid-oxygen':total},returnPropellant:{'liquid-oxygen':returnFuel},arrivalSeconds:arrival,duration,launch:false,
  phases:[`Solar-electric envelope · ${thrust.toFixed(1)} N average thrust · ${(power/1e6).toFixed(2)} MW onboard solar`,
   'Departure spiral and propulsive capture included; coast time plus finite burn time; 1.5× delta-v margin',
   'Provisional oxygen-ion drive; not a validated flight trajectory',...(plan.returnToOrigin?['Return oxygen carried from origin']:[])]};
}
