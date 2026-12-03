/** One counterfactual: from the exact checkpoint to orbit 1,300, with a 1 m/s excess-release cap. */
import { readFileSync, writeFileSync } from 'node:fs';
import { runResearch, type ResearchRestart, type ResearchResult } from '../src/games/beanstalk-conductor/research/experiment';
const dir='planning/beanstalk-conductor/sustainability/output/';
const baseline=JSON.parse(readFileSync(dir+'long-run.json','utf8')) as ResearchResult;
const captured=JSON.parse(readFileSync(dir+'kick-checkpoint.json','utf8'));
const restart:ResearchRestart={state:captured.checkpoint.state,admittedUpTons:0,admittedDownTons:0,deliveredTons:0,disposedTons:0,launches:0,preferredSource:'upmass'};
for(const e of baseline.events){
 if(e.time>=restart.state.timeSeconds-1e-7)break;
 if(e.event==='launch'){
  restart.launches++;
  if(e.sourceOrigin){restart.preferredSource=e.kind==='upmass'?'downmass':'upmass';if(e.kind==='upmass')restart.admittedUpTons+=e.massTons!;else restart.admittedDownTons+=e.massTons!;}
 }
 if(e.event==='catch'){
  if(e.destination==='fleet-central')restart.deliveredTons+=e.massTons!;
  if(e.destination==='planet-disposal')restart.disposedTons+=e.massTons!;
 }
}
const result=runResearch({...baseline.config,orbits:1300,wallSeconds:600,releaseCap:1},(time,completed)=>console.log(JSON.stringify({orbit:time/baseline.outerPeriod,completed})),undefined,restart);
if(result.events.some(e=>e.event==='launch' && e.releaseResidual!>1+1e-9))throw new Error('Release cap violated');
writeFileSync(dir+'kick-capped.json',JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify({end:result.endReason,last:result.snapshots.at(-1)}));
