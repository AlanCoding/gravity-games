/** Export independent TS oracle fixtures; raw data belongs in /tmp or ignored output/. */
import {writeFileSync} from 'node:fs';
import {createTerminalMatchedLadder} from '../src/games/beanstalk-conductor/physics/idealLadder';
import {getEndpointState, detachEndpointMassAsPayload, attachPayloadToEndpoint, moveFillAcrossBarbell} from '../src/games/beanstalk-conductor/physics/model';
import {propagateKepler} from '../src/games/beanstalk-conductor/physics/kepler';
import {rk4,ResearchForecast} from '../src/games/beanstalk-conductor/research/dynamics';
import {solveTransferCorrection} from '../src/games/beanstalk-conductor/physics/transferSolver';
import {nominalThrow} from '../src/games/beanstalk-conductor/research/policy';
import {runResearch} from '../src/games/beanstalk-conductor/research/experiment';
const nominal=createTerminalMatchedLadder();
for(const b of nominal.state.barbells)b.dryMassTons=600;
const state=nominal.state;
const loaded=structuredClone(state);loaded.barbells[0].outer.upmassTons=12;
const body=loaded.barbells[0];
const detached=detachEndpointMassAsPayload({barbell:body,endpoint:'outer',kind:'upmass',massTons:12,payloadId:'test',deltaVelocity:{x:.03,y:-.02}});
const forecast=new ResearchForecast(loaded,5,.1);
const orbital={position:{x:48,y:0},velocity:{x:0,y:nominal.surface.departureSpeed}};
const intercepts:unknown[]=[];
const output={intercepts,nominal,loaded,rk4:rk4(loaded,.1),endpoint:getEndpointState(body,'outer'),detached,
 attached:attachPayloadToEndpoint({barbell:detached.barbell,endpoint:'outer',payload:detached.payload}),
 shifted:moveFillAcrossBarbell({barbell:body,kind:'upmass',from:'outer',to:'inner',massTons:12}),
 samples:[.13,1.27,4.91].map(time=>({time,state:forecast.sample(time)})),
 kepler:[-2,0,1,10,100].map(time=>({time,state:propagateKepler(orbital,12000,time)})),
 run:runResearch({ratio:100,orbits:5,dt:.1,control:'live',feedPolicy:'balanced',releaseCap:1,wallSeconds:180},undefined,(s,plan)=>{
  if(plan.solution){
    const h=plan.deadline-s.timeSeconds;
    const solved=solveTransferCorrection(s,plan.target,{forecast:new ResearchForecast(s,h,.1),seed:plan.solution,tolerance:1e-8,maxIterations:40,maxSeconds:h,searchLimit:Math.abs(nominalThrow(plan.target,nominal))+1});
    intercepts.push({state:structuredClone(s),target:plan.target,seed:plan.solution,horizon:h,solved});
  }
  return true;
 }),
 frozen:runResearch({ratio:100,orbits:2,dt:.1,control:'frozen',feedPolicy:'balanced',releaseCap:1,wallSeconds:180})};
writeFileSync(process.argv[2]??'/tmp/beanstalk-python-reference.json',JSON.stringify(output));
