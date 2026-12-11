import {onlineId} from './online-catalog';
import {describe,it,expect} from 'vitest';
import {items,locations,recipes,type Recipe} from '../data/catalog';
import {providedFunctions,planRecipeStart} from '../data/function-allocation';
import {canOperate,recipeEnvironmentBlocker} from '../data/environment';
import {isNatural,naturalBadge} from '../ui/natural';
import {locationScene} from '../ui/scenes';
import {initialWorld,credit,DAY,totalMass,sourceMass,type World} from './state';
import {Q,exact} from './exact';
import {compileProduction,startProduction,constructionSolution,queueSolution,functionBudget,pauseJob} from './production';
import {advance} from './engine';
import {serialize,deserialize} from './persistence';

const supply=(w:World,loc:string,stock:Record<string,number>)=>{for(const [id,q] of Object.entries(stock))credit(w,loc,onlineId(id),exact(q),true);};
const pvStock={'vacuum-pv-fabricator':1,robot:10,'solar-array':10000,radiator:10000,'silicon-solid':300,'aluminum-metal':590,'power-electronics':10,polymer:100};
const mass=(w:World)=>totalMass(w)-sourceMass(w);

describe('location occurrence and operating environments',()=>{
  it('runs the same mineral construction tree for local and delivered anorthite',()=>{
    const w=initialWorld(),seed={factory:1,refinery:1,robot:10,'solar-array':250000,radiator:100000,'gas-vessel':100,electronics:75,steel:150,polymer:25,battery:120,'power-electronics':60};
    supply(w,'moon-equator',seed);supply(w,'leo',{...seed,anorthite:2000});
    expect(isNatural('moon-equator','anorthite')).toBe(true);expect(isNatural('leo','anorthite')).toBe(false);
    const moon=constructionSolution(w,'moon-equator','robot',Q),orbit=constructionSolution(w,'leo','robot',Q);
    expect(moon.feasible,moon.blockers.join('; ')).toBe(true);expect(orbit.feasible,orbit.blockers.join('; ')).toBe(true);
    expect(orbit.steps).toEqual(moon.steps);
    const site=locations.find(l=>l.id==='leo')!,original=site.naturalItems;
    try{site.naturalItems=['anorthite'];expect(naturalBadge('leo','anorthite')).toContain('Natural here');expect(constructionSolution(w,'leo','robot',Q)).toEqual(orbit);}
    finally{site.naturalItems=original;}
    expect(isNatural('earth','landfill-trash')).toBe(true);
    expect(isNatural('earth-atmosphere','nitrogen-gas')).toBe(true);
    expect('natural' in items.anorthite).toBe(false);
  });

  it('executes chamberless fabrication at vacuum sites and conserves all material',()=>{
    for(const loc of ['moon-equator','leo']){
      const w=initialWorld();supply(w,loc,pvStock);const before=mass(w);
      const solution=queueSolution(w,loc,'solar-array',exact(1000));
      expect(solution.steps.map(s=>s.recipe)).toEqual(['build-solar-array-vacuum']);
      const loaded=deserialize(serialize(w));advance(loaded,DAY);
      expect(loaded.inventories[loc]['solar-array']).toBe(exact(1000));
      expect(loaded.inventories[loc]['vacuum-pv-fabricator']).toBe(Q);
      expect(Math.abs(mass(loaded)-before)/Math.max(1,before)).toBeLessThan(2e-12);
      expect(locationScene(loaded,loc)).toContain('Vacuum');
    }
  });

  it('blocks operating the same equipment in an atmosphere and selects an enclosed alternative',()=>{
    const w=initialWorld();
    for(const loc of ['earth','mars']){
      supply(w,loc,pvStock);const before=serialize(w);
      expect(()=>startProduction(w,loc,'build-solar-array-vacuum')).toThrow('only at vacuum locations');
      expect(serialize(w)).toBe(before);
      if(loc==='earth'){
        const s=constructionSolution(w,loc,'solar-array',exact(1000),'build-solar-array-vacuum');
        expect(s.feasible,s.blockers.join('; ')).toBe(true);
        expect(s.steps.map(s=>s.recipe)).toEqual(['build-solar-array']);
      }else{
        const s=constructionSolution(w,loc,'solar-array',exact(1000));
        expect(s.steps.some(s=>s.recipe==='build-solar-array-vacuum')).toBe(false);
      }
    }
    expect(items['solar-array'].operatingEnvironment).toBeUndefined();
    expect(canOperate(items['solar-array'],locations.find(l=>l.id==='earth')!)).toBe(true);
  });

  it('can construct a vacuum-only machine on Earth without trying to operate it',()=>{
    const w=initialWorld();supply(w,'earth',{steel:4160,'aluminum-metal':2000,electronics:1540,polymer:500,'native-copper':40});const before=mass(w);
    const s=queueSolution(w,'earth','vacuum-pv-fabricator',Q);
    expect(s.steps.map(s=>s.recipe)).toEqual(['build-vacuum-pv-fabricator']);advance(w,9*DAY);
    expect(w.inventories.earth['vacuum-pv-fabricator']).toBe(Q);expect(Math.abs(mass(w)-before)/Math.max(1,before)).toBeLessThan(2e-12);
    expect(()=>deserialize(serialize(w))).not.toThrow();
  });

  it('uses the location flag rather than location names, including when starting new work after cancellation',()=>{
    const w=initialWorld(),site=locations.find(l=>l.id==='leo')!;supply(w,'leo',pvStock);
    const id=startProduction(w,'leo','build-solar-array-vacuum');pauseJob(w,id);
    try{
      site.vacuum=false;
      expect(()=>pauseJob(w,id)).not.toThrow();expect(w.batches[0].status).toBe('cancelled');
      expect(()=>compileProduction(w,'leo','build-solar-array-vacuum')).toThrow('vacuum');
      const r:Recipe={...recipes.find(r=>r.id==='build-solar-array')!,environment:'vacuum'};
      expect(recipeEnvironmentBlocker(r,site,items)).toContain('vacuum');
    }finally{site.vacuum=true;}
    expect(()=>pauseJob(w,id)).not.toThrow();
    expect(locations.find(l=>l.id==='mars')!.vacuum).toBe(false);
    expect(locations.find(l=>l.id==='mercury')!.vacuum).toBe(true);
  });

  it('applies the same equipment restriction to function providers and pure allocation checks',()=>{
    const id='test-vacuum-robot';items[id]={...items[onlineId('robot')],id,name:'Vacuum robot',operatingEnvironment:'vacuum'};
    try{
      const w=initialWorld();supply(w,'mars',{[id]:10});supply(w,'leo',{[id]:10});
      expect(functionBudget(w,'mars').construction??0).toBe(0);
      expect(functionBudget(w,'leo').construction).toBeGreaterThan(0);
      expect(()=>providedFunctions({[id]:1},{solarAvailability:1,solarDistanceAu:1,vacuum:false})).toThrow('vacuum');
      const r=recipes.find(r=>r.id==='build-solar-array-vacuum')!;
      expect(()=>planRecipeStart(r,pvStock,{'vacuum-pv-fabricator':1},{solarAvailability:1,solarDistanceAu:1,vacuum:false})).toThrow('vacuum');
    }finally{delete items[id];}
  });
});
