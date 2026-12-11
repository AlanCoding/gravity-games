/** Canonical full/empty/ONE-remainder pools. Redistribution is an explicit game rule. */
import {constructionRobot} from '../data/catalog';
import {type Ledger,add} from './exact';
import {tankInfo,tankKey,tankMap,robotCharge,robotKey,isRobot,robotCapacityJ} from './content';
export const robotCount=(stock:Ledger)=>Object.entries(stock).reduce((n,[id,q])=>n+(isRobot(id)?q:0),0);
export const robotEnergy=(stock:Ledger)=>Object.entries(stock).reduce((n,[id,q])=>n+(isRobot(id)?robotCharge(id)*q:0),0);
function split(total:number,capacity:number){
 const full=Math.floor(total/capacity),remainder=total-full*capacity;
 // Only arithmetic noise at a full boundary is collapsed, never display rounding.
 if(capacity-remainder<=Math.max(1e-9,capacity*2e-14))return {full:full+1,remainder:0};
 return {full,remainder:remainder<=Math.max(1e-9,capacity*2e-14)?0:remainder};
}
export function setRobotEnergy(stock:Ledger,energy:number){
 const count=robotCount(stock),capacity=count*robotCapacityJ;
 if(energy< -1e-6||energy>capacity+Math.max(1e-6,capacity*1e-12))throw new Error('Robot energy outside physical capacity');
 const {full,remainder}=energy>=capacity?{full:count,remainder:0}:split(Math.max(0,energy),robotCapacityJ);
 for(const id of Object.keys(stock))if(isRobot(id))delete stock[id];
 if(full)add(stock,'robot',full);if(remainder)add(stock,robotKey(remainder),1);
 const empty=count-full-(remainder?1:0);if(empty)add(stock,'uncharged-robot',empty);
}
export function normalizePools(stock:Ledger){
 const groups=new Map<string,{design:string;material:string;partials:{id:string;q:number;fill:number}[]}>();
 for(const [id,q] of Object.entries(stock)){if(!q)continue;const t=tankInfo(id);if(!t?.fill||t.fill===t.design.capacity[t.material])continue;
  const key=`${t.design.id}|${t.material}`,g=groups.get(key)??{design:t.design.id,material:t.material,partials:[]};g.partials.push({id,q,fill:t.fill});groups.set(key,g);
 }
 for(const g of groups.values()){
  if(g.partials.length===1&&g.partials[0].q===1&&!g.partials[0].id.split('|')[4])continue;
  const count=g.partials.reduce((n,p)=>n+p.q,0),amount=g.partials.reduce((n,p)=>n+p.q*p.fill,0),capacity=tankMap[g.design].capacity[g.material];
  const {full,remainder}=split(amount,capacity);for(const p of g.partials)delete stock[p.id];
  if(full)add(stock,tankKey(g.design,g.material,capacity),full);if(remainder)add(stock,tankKey(g.design,g.material,remainder),1);
  const empty=count-full-(remainder?1:0);if(empty)add(stock,g.design,empty);
 }
 const partials=Object.entries(stock).filter(([id])=>isRobot(id)&&id!=='robot'&&id!=='uncharged-robot');
 if(partials.length>1||partials.some(([,q])=>q!==1))setRobotEnergy(stock,robotEnergy(stock));
}
export function validatePools(stock:Ledger){
 const seen=new Set<string>();
 for(const [id,q] of Object.entries(stock)){
  const t=tankInfo(id),partialRobot=isRobot(id)&&id!=='robot'&&id!=='uncharged-robot';
  const key=partialRobot?'robot':t?.fill&&t.fill<t.design.capacity[t.material]?`${t.design.id}|${t.material}`:undefined;
  if(key&&(q!==1||seen.has(key)))throw new Error('A Location pool permits exactly one partial Item with quantity one');if(key)seen.add(key);
 }
}
/** Borrowed robots are fungible workers; charge changes never release their claims. */
export function subtractRobotClaim(stock:Ledger,count:number){
 for(const id of Object.keys(stock).filter(isRobot).sort((a,b)=>robotCharge(a)-robotCharge(b))){const n=Math.min(count,stock[id]);add(stock,id,-n);count-=n;if(count<=1e-9)return;}
 if(count>1e-8)throw new Error('Robot workers overallocated');
}
export const robotChargingW=constructionRobot.sitePowerW;
