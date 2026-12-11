import type {Flight,World} from '../runtime/state';
export const mapNodes=[
  {id:'earth',x:110,y:480,label:'EARTH'},{id:'leo',x:110,y:280,label:'Commercial LEO'},
  {id:'heo',x:110,y:80,label:'High Earth orbit'},{id:'industrial-orbit',x:340,y:190,label:'Industrial orbit'},
  {id:'scoop-orbit',x:340,y:50,label:'Scoop ellipse'},{id:'llo',x:650,y:280,label:'Low lunar orbit'},
  {id:'moon-equator',x:540,y:480,label:'Lunar highlands'},{id:'moon-pole',x:780,y:480,label:'Lunar south pole'},
  {id:'mars-orbit',x:1040,y:280,label:'Mars orbit'},{id:'mars',x:1040,y:480,label:'MARS'},
];
const fraction=(now:number,start:number,end:number)=>end<=start?1:Math.max(0,Math.min(1,Number((now-start)*1000000/(end-start))/1e6));
export function flightProgress(f:Flight,time:number){
  const start=f.launchAt??f.departure,charging=time<start,returning=f.arrived&&f.plan.returnToOrigin;
  return {charging,returning,phase:charging?'Charging':returning?'Return / recovery':'Outbound / capture',
    leg:charging?0:fraction(time,returning?f.arrival:start,returning?f.finish:f.arrival),
    total:fraction(time,f.departure,f.finish),remaining:f.finish>time?f.finish-time:0,
    from:returning?f.plan.destination:f.plan.origin,to:returning?f.plan.origin:f.plan.destination};
}
export function routeShape(from:string,to:string){
  const a=mapNodes.find(n=>n.id===from),b=mapNodes.find(n=>n.id===to);if(!a||!b)return undefined;
  const mars=(from==='leo'&&to==='mars-orbit')||(from==='mars-orbit'&&to==='leo');
  const reverse=from==='mars-orbit';
  const c=mars?(reverse?{x:980,y:-28}:{x:280,y:-28}):{x:a.x+(b.x-a.x)/3,y:a.y+(b.y-a.y)/3};
  const d=mars?(reverse?{x:280,y:-28}:{x:980,y:-28}):{x:a.x+(b.x-a.x)*2/3,y:a.y+(b.y-a.y)*2/3};
  return {path:`M${a.x} ${a.y} C${c.x} ${c.y} ${d.x} ${d.y} ${b.x} ${b.y}`,point:(t:number)=>{const s=1-t;return {x:s*s*s*a.x+3*s*s*t*c.x+3*s*t*t*d.x+t*t*t*b.x,y:s*s*s*a.y+3*s*s*t*c.y+3*s*t*t*d.y+t*t*t*b.y};}};
}
export function flightPosition(f:Flight,time:number,lane=0){const p=flightProgress(f,time),shape=routeShape(p.from,p.to);if(!shape)return undefined;const point=shape.point(p.leg);return {...point,x:point.x+lane*14,y:point.y-12};}
/** The simulation clock drives marker positions, including pause/visibility.
 * No independent CSS animation can drift away from the actual flight. */
export function updateFlightMarkers(root:HTMLElement,w:World){
  const lanes=new Map<string,number>();
  for(const f of w.flights){const key=`${f.plan.origin}:${f.plan.destination}`,i=lanes.get(key)??0;lanes.set(key,i+1);const lane=i%2===0?i/2:-(i+1)/2;
    const position=flightPosition(f,w.time,lane),node=root.querySelector<HTMLElement>(`[data-map-flight="${f.id}"]`);if(position&&node){node.style.left=`${position.x}px`;node.style.top=`${position.y}px`;}
  }
}
