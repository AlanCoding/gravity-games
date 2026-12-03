/** Exact deterministic rerun to a saved launch time; no physics or policy changes. */
import { readFileSync, writeFileSync } from 'node:fs';
import { runResearch, type ResearchResult } from '../src/games/beanstalk-conductor/research/experiment';
import { cloneSystem } from '../src/games/beanstalk-conductor/physics/model';
const dir='planning/beanstalk-conductor/sustainability/output/';
const baseline=JSON.parse(readFileSync(dir+'long-run.json','utf8')) as ResearchResult;
const first=baseline.events.find(e=>e.event==='launch' && e.releaseResidual!>1)!;
let checkpoint:unknown;
const replay=runResearch({...baseline.config,orbits:1250,wallSeconds:3600},(time,completed)=>console.log(JSON.stringify({orbit:time/baseline.outerPeriod,completed})),(state,plan,flights)=>{
 if(state.timeSeconds<first.time-1e-7)return true;
 if(Math.abs(state.timeSeconds-first.time)>1e-7 || plan.target.label!==first.route || flights.length)throw new Error('Exact checkpoint diverged');
 checkpoint={state:cloneSystem(state),plan,first};return false;
});
const expected=baseline.events.filter(e=>e.time<first.time-1e-7);
if(replay.endReason!=='audit checkpoint' || JSON.stringify(expected)!==JSON.stringify(replay.events))throw new Error('Event prefix mismatch');
writeFileSync(dir+'kick-checkpoint.json',JSON.stringify({checkpoint,verifiedEvents:expected.length},null,2)+'\n');
console.log(JSON.stringify({done:true,verifiedEvents:expected.length,orbit:replay.finalTime/baseline.outerPeriod}));
