import {onlineId} from './online-catalog';
import {describe,it,expect} from 'vitest';
import {items,recipes,constructionRobot,type Recipe} from '../data/catalog';
import {robotBatterySpec} from '../data/construction-power';
import {elementsKg,massKg} from '../data/analysis';
import {Q,exact} from './exact';
import {initialWorld,credit,DAY,totalMass,sourceMass,type World} from './state';
import {compileProduction,startProduction,functionBudget,pauseJob,queueSolution} from './production';
import {advance} from './engine';
import {serialize,deserialize} from './persistence';

const supply=(w:World,loc:string,stock:Record<string,number>)=>{for(const [id,q] of Object.entries(stock))credit(w,loc,onlineId(id),exact(q),true);};
const conserved=(w:World)=>totalMass(w)-sourceMass(w);
function site(){const w=initialWorld();supply(w,'leo',{factory:2,robot:10,'solar-array':500,radiator:300,...Object.fromEntries(Object.entries(constructionRobot.components).map(([id,q])=>[id,2*q]))});return w;}

describe('construction robot components and working power',()=>{
  it('closes a 500 kg component formula with an eight-hour usable battery',()=>{
    expect(massKg(constructionRobot.components)).toBe(500);expect(items.robot.kgPerUnit).toBe(500);
    expect(constructionRobot.components.battery).toBe(120);expect(constructionRobot.components['power-electronics']).toBe(60);
    expect(robotBatterySpec()).toEqual({nominalJ:64800000,usableJ:51840000,workingHours:8});
    expect(constructionRobot.workingPowerW/constructionRobot.chargingEfficiency).toBe(constructionRobot.sitePowerW);
    const incoming=elementsKg(constructionRobot.components),outgoing=elementsKg({robot:1});for(const [el,kg] of Object.entries(incoming))expect(kg).toBeCloseTo(outgoing[el],10);
    expect(items.robot.provides.some(p=>p.function==='electric-power')).toBe(false);
  });
  it('throttles to include robot charging and rejects power below one working robot',()=>{
    const w=site();w.inventories.leo['online-solar-array']=exact(250);const slower=compileProduction(w,'leo','build-robot');
    expect(slower.duration).toBeGreaterThan(DAY);expect(slower.totalFunctions['electric-power']).toBeLessThanOrEqual(40000.00001);
    w.inventories.leo['online-solar-array']=exact(10);const before=serialize(w);expect(()=>startProduction(w,'leo','build-robot')).toThrow();expect(serialize(w)).toBe(before);
    w.inventories.leo['online-solar-array']=exact(500);const p=compileProduction(w,'leo','build-robot');
    expect(p.reserved['robot']).toBe(5*Q);expect(p.totalFunctions['electric-power']-p.functions['electric-power']).toBe(10000);
    expect(p.totalFunctions['heat-rejection']).toBe(p.functions['heat-rejection']);
  });
  it('charges active robots only, releases power on cancellation and validates a replacement batch',()=>{
    const w=site(),budget=functionBudget(w,'leo')['electric-power'],mass=conserved(w);
    const first=startProduction(w,'leo','build-robot'),expected=compileProduction(site(),'leo','build-robot').totalFunctions['electric-power'];
    expect(functionBudget(w,'leo')['electric-power']).toBeCloseTo(budget-expected);
    const loaded=deserialize(serialize(w));expect(functionBudget(loaded,'leo')).toEqual(functionBudget(w,'leo'));
    pauseJob(w,first);expect(functionBudget(w,'leo')['electric-power']).toBe(budget);
    const second=startProduction(w,'leo','build-robot');expect(()=>pauseJob(w,first)).not.toThrow();
    pauseJob(w,second);startProduction(w,'leo','build-robot');advance(w,DAY);
    expect(w.inventories.leo.robot).toBe(11*Q);expect(functionBudget(w,'leo')['electric-power']).toBe(budget);expect(Math.abs(conserved(w)-mass)/Math.max(1,mass)).toBeLessThan(2e-12);
  });
  it('shares one whole robot across small parallel tasks and uses one batch team sequentially',()=>{
    const r:Recipe={id:'test-small-build',inputs:{steel:1},elementInputs:{},outputs:{steel:1},uses:[{kind:'require-function',function:'construction',amount:1/86400,unit:'kg/s'}],emits:[],durationSeconds:86400,environment:'any',evidence:items.robot.evidence};recipes.push(r);
    try{const w=site();supply(w,'leo',{steel:100});const p=compileProduction(w,'leo',r.id,10);expect(p.reserved['robot']).toBe(Q);expect(p.totalFunctions['electric-power']).toBe(2000);
      const sequential=compileProduction(w,'leo','build-robot',2,false,{sequential:true});expect(sequential.reserved['robot']).toBe(5*Q);expect(sequential.totalFunctions['electric-power']-sequential.functions['electric-power']).toBe(10000);expect(sequential.duration).toBe(2*DAY);
    }finally{recipes.splice(recipes.indexOf(r),1);}
  });
  it('automatically builds both intermediates and retains unused battery stock',()=>{
    const w=initialWorld();supply(w,'leo',{factory:1,robot:20,'solar-array':10000,radiator:10000,steel:127,'aluminum-metal':389,electronics:143,polymer:118,'native-iron':300,graphite:300,'native-copper':3});
    const before=conserved(w),s=queueSolution(w,'leo','robot',Q);
    expect(s.steps.map(s=>s.recipe)).toEqual(['build-battery','make-power-electronics','build-robot']);
    advance(w,3*DAY);expect(w.inventories.leo.robot).toBe(21*Q);expect(w.inventories.leo.battery).toBe(exact(880));expect(w.inventories.leo['power-electronics']??0).toBe(0);expect(Math.abs(conserved(w)-before)/Math.max(1,before)).toBeLessThan(2e-12);
  });
  it('rejects obsolete material plans without migration',()=>{
    const w=site();w.instructions.push({id:'processor-999',location:'leo',recipe:'build-robot',count:1,remaining:1,priority:0,enabled:true,blocker:'',inputPlan:{steel:150,'aluminum-metal':250,electronics:75,polymer:25}});
    const before=serialize(w);expect(()=>deserialize(before)).toThrow();expect(serialize(w)).toBe(before);
  });
});
