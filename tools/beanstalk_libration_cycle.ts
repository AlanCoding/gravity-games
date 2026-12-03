/** Controlled release/replacement experiment. No dispatcher or full-ladder rerun.
 * Output is raw telemetry in the ignored sustainability/output directory.
 */
import {mkdirSync,writeFileSync} from 'node:fs';
import {createTerminalMatchedLadder} from '../src/games/beanstalk-conductor/physics/idealLadder';
import {attachPayloadToEndpoint,detachEndpointMassAsPayload,getEndpointState, type BeanstalkSystemState} from '../src/games/beanstalk-conductor/physics/model';
import {rk4} from '../src/games/beanstalk-conductor/research/dynamics';

const nominal=createTerminalMatchedLadder();
const M=1200, mu=12000;
const wrap=(x:number)=>Math.atan2(Math.sin(x),Math.cos(x));
function diagnostics(s:BeanstalkSystemState) {
 const b=s.barbells[0], r=Math.hypot(b.center.x,b.center.y);
 const orbitalRate=(b.center.x*b.velocity.y-b.center.y*b.velocity.x)/r**2;
 return {time:s.timeSeconds, radius:r, phase:Math.atan2(b.center.y,b.center.x), tilt:wrap(b.angleRad-Math.atan2(b.center.y,b.center.x)), relativeRate:b.angularVelocityRadPerSecond-orbitalRate};
}
export function releaseCycle(stage:number,epsilon:number,resolution=1600,record=false,lengthScale=1) {
 const template=nominal.state.barbells[stage],r=Math.hypot(template.center.x,template.center.y),L=template.length*lengthScale;
 const ri=r-L/2,ro=r+L/2,m=M*epsilon;
 const omega=Math.sqrt(mu*((M/2)/ri**2+(M/2+m)/ro**2)/((M/2)*ri+(M/2+m)*ro));
 const loadedR=((M/2)*ri+(M/2+m)*ro)/(M+m);
 const emptyOmega=Math.sqrt(mu*(ri**-2+ro**-2)/(ri+ro));
 let state:BeanstalkSystemState={timeSeconds:0,planetRadius:48,gravitationalParameter:mu,payloads:[],barbells:[{...template,length:L,center:{x:loadedR,y:0},velocity:{x:0,y:omega*loadedR},angleRad:0,angularVelocityRadPerSecond:omega,dryMassTons:M/2,inner:{upmassTons:0,downmassTons:0},outer:{upmassTons:m,downmassTons:0}}]};
 const loaded=diagnostics(state);
 if(m>0)state.barbells[0]=detachEndpointMassAsPayload({barbell:state.barbells[0],endpoint:'outer',kind:'upmass',massTons:m,payloadId:'released'}).barbell;
 const dt=2*Math.PI/emptyOmega/resolution;
 const history:any[]=[];
 let maxBefore=0,unwrapped=0,previous=0;
 for(let i=0;i<resolution*3;i++) {
  const d=diagnostics(state);maxBefore=Math.max(maxBefore,Math.abs(d.tilt));
  if(record && i%4===0)history.push({...d,segment:'released'});
  const next=rk4(state,dt),nextD=diagnostics(next),advance=wrap(nextD.phase-previous);
  if(unwrapped+advance>=Math.PI){
   let lo=0,hi=dt;
   for(let j=0;j<35;j++){const mid=(lo+hi)/2;const dd=diagnostics(rk4(state,mid));if(unwrapped+wrap(dd.phase-previous)<Math.PI)lo=mid;else hi=mid;}
   state=rk4(state,(lo+hi)/2);break;
  }
  state=next;unwrapped+=advance;previous=nextD.phase;
  if(i===resolution*3-1)throw new Error('No half-orbit crossing');
 }
 const before=diagnostics(state);maxBefore=Math.max(maxBefore,Math.abs(before.tilt));
 if(record)history.push({...before,segment:'before catch'});
 if(m>0){const end=getEndpointState(state.barbells[0],'outer');state.barbells[0]=attachPayloadToEndpoint({barbell:state.barbells[0],endpoint:'outer',payload:{id:'replacement',kind:'upmass',massTons:m,position:end.position,velocity:end.velocity}});}
 const after=diagnostics(state);
 if(record)history.push({...after,segment:'after catch'});
 let maxAfter=Math.abs(after.tilt);
 for(let i=0;i<resolution;i++){
  state=rk4(state,dt);const d=diagnostics(state);maxAfter=Math.max(maxAfter,Math.abs(d.tilt));
  if(record && i%4===0)history.push({...d,segment:'restored'});
 }
 const eEstimate=1-omega**2/emptyOmega**2;
 return {stage:stage+1,emptyOmega,epsilon,payloadTons:m,lengthOverRadius:L/r,loaded,catchTime:before.time,before,after,maxBefore,maxAfter,eEstimate,history};
}

const output='planning/beanstalk-conductor/sustainability/output/libration-cycle.json';
const degrees=(x:number)=>x*180/Math.PI;
const earthTime=Math.sqrt((6371000/48)**3*12000/3.986004418e14);
const B=nominal.links[1].flightSeconds+nominal.fleetTransfer.flightSeconds;
const peak=(x:ReturnType<typeof releaseCycle>)=>Math.max(x.maxBefore,x.maxAfter);
const C=Math.sin(Math.sqrt(3)*Math.PI)/Math.sqrt(3);
const D=(Math.cos(Math.sqrt(3)*Math.PI)-1)/Math.sqrt(3);
const pre=(x:number)=>-Math.sin(x)+Math.sin(Math.sqrt(3)*x)/Math.sqrt(3);
const post=(u:number)=>2*Math.sin(u)+C*Math.cos(Math.sqrt(3)*u)+D*Math.sin(Math.sqrt(3)*u);
const kPre=Math.max(...Array.from({length:20001},(_,i)=>Math.abs(pre(Math.PI*i/20000))));
const kPost=Math.max(...Array.from({length:20001},(_,i)=>Math.abs(post(2*Math.PI*i/20000))));
// Verify the asymptotic derivation in an independently short, small-payload limit.
const tiny=releaseCycle(2,1e-4,3200,true,.05);
const analyticTiny=kPost*1.5*(tiny.epsilon/(1+tiny.epsilon))*tiny.lengthOverRadius;
if(Math.abs(peak(tiny)/analyticTiny-1)>.01)throw new Error('Short-tether analytical limit failed.');
const eTiny=1.5*tiny.epsilon/(1+tiny.epsilon)*tiny.lengthOverRadius;
const waveformError=Math.max(...tiny.history.map(h=>Math.abs(h.tilt-eTiny*(h.time<=tiny.catchTime?pre(h.time*tiny.emptyOmega):post((h.time-tiny.catchTime)*tiny.emptyOmega)))))/analyticTiny;
if(waveformError>.01)throw new Error('Analytical waveform check failed.');
const empty=[0,1,2].map(i=>releaseCycle(i,0));
if(empty.some(x=>peak(x)>1e-8))throw new Error('Unloaded equilibrium drift.');
const scan=Array.from({length:35},(_,i)=>10**(-3+3.5*i/34)).map(epsilon=>{
 const stages=[0,1,2].map(i=>releaseCycle(i,epsilon,800));
 return {epsilon,maxDegrees:degrees(Math.max(...stages.map(peak)))};
});
for(let i=1;i<scan.length;i++)if(scan[i].maxDegrees<scan[i-1].maxDegrees)throw new Error('Nonmonotonic first branch.');
const rows=[.25,.5,1,2,5,10].map(limitDegrees=>{
 let lo=0,hi=scan.find(x=>x.maxDegrees>=limitDegrees)!.epsilon;
 for(let iteration=0;iteration<23;iteration++){
  const mid=(lo+hi)/2;
  const value=Math.max(...[0,1,2].map(i=>peak(releaseCycle(i,mid))));
  if(degrees(value)>limitDegrees)hi=mid;else lo=mid;
 }
 const epsilon=(lo+hi)/2;
 const coarse=[0,1,2].map(i=>releaseCycle(i,epsilon));
 const fine=[0,1,2].map(i=>releaseCycle(i,epsilon,3200));
 const maxFine=degrees(Math.max(...fine.map(peak)));
 const convergenceDegrees=Math.abs(maxFine-degrees(Math.max(...coarse.map(peak))));
 if(convergenceDegrees>2e-4 || Math.abs(maxFine-limitDegrees)>3e-4)throw new Error('Threshold convergence failed.');
 return {limitDegrees,epsilon,payloadToEndpointRatio:2*epsilon,payloadTons:M*epsilon,dryBarbellToPayload:1/epsilon,
  payoffJourneys:Math.ceil(3/epsilon),fluidPayoffJourneys:3/epsilon,optimisticEarthDays:Math.ceil(3/epsilon)*B*earthTime/86400,
  peakDegreesByStage:fine.map(x=>degrees(peak(x))),catchDegrees:fine.map(x=>degrees(x.before.tilt)),convergenceDegrees};
});
const examples=[.01,.1].map(epsilon=>releaseCycle(2,epsilon,3200,true));
const result={assumptions:{dryBarbellTons:M,initial:'Exactly radial circular equilibrium with one payload attached to outer end',release:'Passive outer-end release',replacement:'Equal mass, same endpoint, co-moving, at actual CM phase advance pi',angleBudget:'Maximum absolute radial tilt from release through one empty-reference period after replacement',payoff:'3/epsilon journeys; nominal stage-3 reservation B retained as an optimistic capacity benchmark, not a recalibrated ladder'},kPre,kPost,B,earthTime,rows,scan,examples,checks:{emptyPeakRad:Math.max(...empty.map(peak)),shortLimitRelativeError:peak(tiny)/analyticTiny-1,shortLimitWaveformError:waveformError}};
mkdirSync('planning/beanstalk-conductor/sustainability/output',{recursive:true});
writeFileSync(output,JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify({rows,checks:result.checks,kPre,kPost},null,2));
