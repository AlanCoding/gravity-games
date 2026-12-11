import {describe,it,expect} from 'vitest';
import {type Flight,initialWorld,DAY} from '../runtime/state';
import {Q} from '../runtime/exact';
import {flightProgress,flightPosition,routeShape,mapNodes} from './flight-motion';
import {flightMap} from './flight-map';
import {isNatural,naturalBadge} from './natural';
const flight=(overrides:Partial<Flight>={}):Flight=>({id:'flight-1',plan:{origin:'earth',destination:'leo',craft:'starbarge',returnToOrigin:true,cargo:{'customer|initial':Q},buyInputs:false},cargo:{'customer|initial':Q},craft:{starbarge:Q},propellant:{},departure:0,arrival:DAY,finish:7*DAY,arrived:false,phases:[],...overrides});
describe('flight map simulation positions',()=>{
  it('follows outbound and return legs and stays still at the same paused time',()=>{
    const f=flight(),outbound=flightProgress(f,DAY/2);expect(outbound.leg).toBe(.5);expect(outbound.to).toBe('leo');
    expect(flightPosition(f,DAY/2)).toEqual({x:110,y:368});expect(flightPosition(f,DAY/2)).toEqual(flightPosition(f,DAY/2));
    const back={...f,arrived:true},p=flightProgress(back,4*DAY);expect(p.returning).toBe(true);expect(p.to).toBe('earth');expect(p.leg).toBe(.5);expect(p.remaining).toBe(3*DAY);
    expect(flightPosition(back,7*DAY)).toEqual({x:110,y:468});expect(flightProgress(back,8*DAY).total).toBe(1);
  });
  it('holds a driver package at its origin through charging',()=>{
    const f=flight({plan:{...flight().plan,origin:'moon-equator',destination:'llo',craft:'driver-stage',returnToOrigin:false},launchAt:DAY/2,finish:DAY});
    expect(flightProgress(f,DAY/4).charging).toBe(true);expect(flightPosition(f,DAY/4)).toEqual({x:540,y:468});
    expect(flightProgress(f,DAY*3/4).leg).toBe(.5);expect(flightPosition(f,DAY*3/4)).toEqual({x:595,y:368});
  });
  it('uses the Mars curve in both directions and safely omits uncharted endpoints',()=>{
    const a=routeShape('leo','mars-orbit')!,b=routeShape('mars-orbit','leo')!;
    expect(a.point(0)).toEqual({x:110,y:280});expect(a.point(1)).toEqual({x:1040,y:280});expect(a.point(.5).y).toBeLessThan(100);
    expect(a.point(.25).x).toBeCloseTo(b.point(.75).x);expect(a.point(.25).y).toBeCloseTo(b.point(.75).y);
    expect(routeShape('saturn','leo')).toBeUndefined();expect(mapNodes).toHaveLength(10);
  });
  it('renders clickable craft, actual cargo and an arrival receipt',()=>{
    const w=initialWorld(),f=flight();w.flights.push(f);w.time=DAY/2;
    const active=flightMap(w,'earth',f);expect(active).toContain('data-map-flight="flight-1"');expect(active).toContain('Cargo aboard');expect(active).toContain('Customer satellite (unpaid)');expect(active).toContain('days remaining');
    w.flights=[];w.time=7*DAY;const done=flightMap(w,'earth',f);expect(done).toContain('Journey complete');expect(done).toContain('Delivered cargo (receipt)');expect(done).toContain('value="1"');
  });
});
describe('natural occurrence labels',()=>{
  it('labels local geology without attributing every imported kilogram to nature',()=>{
    expect(isNatural('moon-equator','anorthite')).toBe(true);expect(isNatural('leo','anorthite')).toBe(false);
    expect(isNatural('earth','landfill-trash')).toBe(true);expect(isNatural('moon-equator','robot')).toBe(false);
    expect(naturalBadge('moon-equator','anorthite')).toContain('shared inventory can also contain delivered');
  });
});
