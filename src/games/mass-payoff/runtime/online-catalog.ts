import {stationaryIndustry} from '../data/stationary';
/** Commissioned infrastructure is ordinary, conserved Item stock. */
import {items,recipes,spacecraftBills,constructionRobot,type Item,type Recipe,type Stock} from '../data/catalog';
import {defaultElementForms} from '../data/forms';
import {tankMap,isRobot,runtimeOffers} from './content';
import type {RecipeUse} from '../data/requirements';
export const onlineId=(id:string)=>items[id]?.onlineId??id;
export const offlineId=(id:string)=>items[id]?.offlineId??id;
export const maintenanceParts:Stock={steel:.6,electronics:.2,polymer:.1,'native-copper':.1};
export const durableIndustry=stationaryIndustry;
export const maintenanceKgPerDay=(id:string)=>stationaryIndustry(id)?0:isRobot(id)?items.robot.kgPerUnit*.02/365.25:items[id]?.online?(items[id].maintainedMassKg??items[id].kgPerUnit)*.02/365.25:0;
export const repairCapacityKgPerDay=100;
let installed=false;
function composite(id:string,base:Item,bill:Stock,extra:Partial<Item>={}):Item{
 const kg=Object.entries(bill).reduce((n,[i,q])=>n+items[i].kgPerUnit*q,0),composition:Stock={};
 for(const [i,q] of Object.entries(bill))for(const [el,f] of Object.entries(items[i].composition))composition[el]=(composition[el]??0)+q*items[i].kgPerUnit*f/kg;
 return items[id]={...base,id,form:id,name:id.replace(/-/g,' '),kgPerUnit:kg,composition,...extra};
}
function process(id:string,inputs:Stock,outputs:Stock,uses:RecipeUse[],seconds:number):Recipe{
 const r:Recipe={id,inputs,outputs,elementInputs:{},uses,durationSeconds:seconds,processingDelaySeconds:0,emits:[],environment:'any',evidence:{status:'assumption',source:'Commissioning and component handling: provisional material/work model; no distribution network.',uncertaintyFactor:3}};recipes.push(r);return r;
}
export function installOnlineCatalog(){
 if(installed)return;installed=true;
 const chemical=items['chemical-plant'];
 for(const r of [...recipes])if(!r.sourceAtmosphere&&r.uses.some(u=>u.kind==='use-item'&&u.item==='chemical-plant')){
  const id=`${r.id}-unit`,bill:Stock={steel:12400,'aluminum-metal':4000,electronics:3100,polymer:1000,'native-copper':100};
  composite(id,chemical,bill,{provides:[],componentBill:bill});
  if(['make-methane','electrolyze-water','liquefy-oxygen'].includes(r.id))runtimeOffers[id]={price:40000000,yearly:10000};
  process(`build-${id}`,bill,{[id]:1},[{kind:'use-item',item:'factory',quantity:1},{kind:'require-function',function:'construction',amount:20000/864000,unit:'kg/s'}],864000);
  r.uses=r.uses.map(u=>u.kind==='use-item'&&u.item==='chemical-plant'?{...u,item:id}:u);
 }
 composite('repair-bot',items.robot,{robot:1,'precision-parts':10},{provides:[],componentBill:{robot:1,'precision-parts':10},wear:undefined});
 process('build-repair-bot',{robot:1,'precision-parts':10},{'repair-bot':1},[{kind:'use-item',item:'factory',quantity:1},{kind:'require-function',function:'construction',amount:510/86400,unit:'kg/s'}],86400);
 const excluded=new Set(['island-three-hull','cargo-canister',...Object.keys(spacecraftBills),...Object.keys(tankMap),'battery','ai-compute','scientific-compute','ai-satellite','question-satellite','internet-satellite','booster','robot']);
 // Robots are mobile, directly usable equipment with integral energy/thermal systems.
 items.robot.online=true;items.robot.wear=undefined;items.robot.lifetimeDays=3650;items.robot.endOfLife={brokenItem:'broken-robot'};items.robot.componentBill={...constructionRobot.components};
 const baseItems=Object.values(items).filter(i=>i.kind==='equipment'&&!excluded.has(i.id)&&!i.id.startsWith('broken-')&&!i.id.startsWith('worn-')&&(!/tank|engine|airframe|guidance|structure|drive/.test(i.id)||i.id==='mass-driver'));
 for(const base of baseItems){
  if(stationaryIndustry(base.id)){
   base.online=true;base.onlineId=undefined;base.offlineId=undefined;base.lifetimeDays=null;base.wear=undefined;base.endOfLife=undefined;base.defaultProcesses=[];
   const build=recipes.find(r=>r.id===`build-${base.id}`);
   if(build){base.componentBill=Object.fromEntries(Object.entries({...build.inputs,...Object.fromEntries(Object.entries(build.elementInputs).map(([el,q])=>[defaultElementForms[el],q]))}).map(([id,q])=>[id,q/build.outputs[base.id]]));
    process(`scrap-${base.id}`,{[base.id]:1},base.componentBill,build.uses.map(u=>({...u})),build.durationSeconds*10/build.outputs[base.id]);}
   continue;
  }
  const id=`online-${base.id}`,kit:Stock=['orbital-habitat','island-three'].includes(base.id)?{}:base.id.startsWith('lunar-')?{'aluminum-metal':base.kgPerUnit*.025,electronics:base.kgPerUnit*.005}:{steel:base.kgPerUnit*.02,'native-copper':base.kgPerUnit*.005,electronics:base.kgPerUnit*.005},bill={[base.id]:1,...kit};
  const online=composite(id,base,bill,{online:true,offlineId:base.id,onlineId:undefined,componentBill:bill,wear:undefined,provides:[...base.provides],lifetimeDays:base.lifetimeDays??3650,endOfLife:{brokenItem:`broken-${id}`},defaultProcesses:[]});
  base.onlineId=id;base.componentBill??=(()=>{const r=recipes.find(r=>r.id===`build-${base.id}`);return r?Object.fromEntries(Object.entries({...r.inputs,...Object.fromEntries(Object.entries(r.elementInputs).map(([el,q])=>[defaultElementForms[el],q]))}).map(([id,q])=>[id,q/r.outputs[base.id]])):{};})();
  base.provides=[];base.lifetimeDays=null;base.wear=undefined;base.endOfLife=undefined;
  items[`broken-${id}`]={...online,id:`broken-${id}`,name:`Broken ${online.name}`,online:false,provides:[],lifetimeDays:null,endOfLife:undefined,defaultProcesses:[]};
  const uses:RecipeUse[]=[{kind:'require-function',function:'construction',amount:Math.max(1,online.kgPerUnit*.01)/86400,unit:'kg/s'}];
  process(`commission-${base.id}`,bill,{[id]:1},uses,86400);
  process(`decommission-${base.id}`,{[id]:1},bill,uses,86400);
  const assembly=recipes.find(r=>r.id===`build-${base.id}`);
  const scrap=process(`scrap-${base.id}`,{[base.id]:1},base.componentBill!,assembly?.uses.map(u=>({...u}))??uses,(assembly?.durationSeconds??86400)*10/(assembly?.outputs[base.id]??1));if(!Object.keys(scrap.outputs).length)recipes.splice(recipes.indexOf(scrap),1);
  const parts=Object.fromEntries(Object.entries(maintenanceParts).map(([k,q])=>[k,q*online.kgPerUnit*.01]));
  process(`repair-${id}`,{[`broken-${id}`]:1,...parts},{[id]:1,'maintenance-residue':online.kgPerUnit*.01},[{kind:'use-item',item:'online-repair-bot',quantity:1},{kind:'require-function',function:'electric-power',amount:2000,unit:'W'},{kind:'require-function',function:'heat-rejection',amount:2000,unit:'W'}],86400*Math.max(1,online.kgPerUnit*.01/repairCapacityKgPerDay));
 }
 // Stored GPU racks supply nothing. Commissioned racks pay their continuous
 // electricity and cooling load; satellite compute has integral services.
 items['online-gpu-cluster'].baselineServices={'electric-power':201000,'heat-rejection':201000};
 for(const id of ['build-power-transmitter','build-sol-invictus'])recipes.find(r=>r.id===id)?.uses.push({kind:'require-function',function:'intelligence',amount:100,unit:'tokens/s'});
 const robotAssembly=recipes.find(r=>r.id==='build-robot')!;process('scrap-robot',{robot:1},items.robot.componentBill!,robotAssembly.uses.map(u=>({...u})),robotAssembly.durationSeconds*10);
 const recovered={...constructionRobot.components,electronics:constructionRobot.components.electronics-5,'robot-repair-residue':5};
 const scrapRobot=process('scrap-broken-robot',{'broken-robot':1},recovered,robotAssembly.uses.map(u=>u.kind==='use-item'&&u.item==='factory'?{...u,item:'robot-repair-factory'}:{...u}),robotAssembly.durationSeconds*10);
 scrapRobot.evidence={status:'assumption',source:'Same 5 kg damaged electronics as RepairRobot; other components recoverable; ten times assembly work.',uncertaintyFactor:3};
 composite('maintenance-residue',items.steel,maintenanceParts,{kind:'mixture',discrete:false,provides:[],lifetimeDays:null,endOfLife:undefined,online:false,onlineId:undefined});
 process('maintain-infrastructure',maintenanceParts,{'maintenance-residue':1},[{kind:'use-item',item:'online-repair-bot',quantity:1},{kind:'require-function',function:'electric-power',amount:2000,unit:'W'},{kind:'require-function',function:'heat-rejection',amount:2000,unit:'W'}],86400/repairCapacityKgPerDay);
 process('sort-maintenance-residue',{'maintenance-residue':1000},{steel:600,'robot-repair-residue':200,polymer:100,'native-copper':100},[{kind:'use-item',item:'refinery',quantity:1},{kind:'require-function',function:'electric-power',amount:100000,unit:'W'},{kind:'require-function',function:'heat-rejection',amount:100000,unit:'W'}],86400);
 process('plasma-arc-maintenance-residue',{'maintenance-residue':1000},Object.fromEntries(Object.entries(items['maintenance-residue'].composition).map(([el,f])=>[defaultElementForms[el],1000*f])),[{kind:'use-item',item:'plasma-arc-plant',quantity:1},{kind:'require-function',function:'electric-power',amount:2e6,unit:'W'},{kind:'require-function',function:'heat-rejection',amount:2e6,unit:'W'}],86400);
 for(const r of recipes){
  r.uses=r.uses.map(u=>u.kind==='use-item'?{...u,item:onlineId(u.item)}:u);
  r.actorItem=r.subjectItem??r.uses.find((u):u is Extract<RecipeUse,{kind:'use-item'}>=>u.kind==='use-item')?.item??'robot';
  if(r.emits.length){const actor=items[r.actorItem];if(actor?.online){actor.provides.push(...r.emits.map(e=>({...e,scaling:'constant' as const})));actor.baselineServices=Object.fromEntries(r.uses.filter((u):u is Extract<RecipeUse,{kind:'require-function'}>=>u.kind==='require-function').map(u=>[u.function,u.amount]));}}
  const actor=items[r.actorItem];if(!actor?.online||r.subjectItem||r.id.startsWith('operate-')||r.id.startsWith('provide-'))continue;
  const automatic=r.id==='sort-maintenance-residue'||actor.id.endsWith('-unit')||actor.id==='plasma-arc-plant'&&r.id.startsWith('plasma-arc-')&&!r.id.endsWith('-tailings')||actor.id==='robot-repair-factory'&&(r.id.startsWith('repair-')||r.id==='scrap-broken-robot')||r.id==='maintain-infrastructure';
  if(automatic)(actor.defaultProcesses??=[]).push(r.id);
 }
 // Large stationary facilities do not expire wholesale. Upkeep is an input
 // supplied through the existing maintenance process; buildings remain intact.
 for(const item of Object.values(items))if(durableIndustry(item.id)){item.lifetimeDays=null;item.endOfLife=undefined;}
 for(const group of ['person','person-true-believer','person-redneck']){const id=`remains-${group}`;items[id]={...items[group],id,name:'Human remains',populationGroup:undefined,supportRecipe:undefined,provides:[],defaultProcesses:[],online:false,lifetimeDays:null,endOfLife:undefined};}
 const essential=['plasma-arc-maintenance-residue','plasma-arc-biological-residue','plasma-arc-service-trash'];items['plasma-arc-plant'].defaultProcesses!.sort((a,b)=>(essential.includes(a)?essential.indexOf(a):-1+1000)-(essential.includes(b)?essential.indexOf(b):-1+1000));
 // Mechanical disassembly uses the same component bill and 10x assembly work.
 for(const r of recipes.filter(r=>r.id.startsWith('disassemble-'))){const id=r.id.slice(12),build=recipes.find(p=>p.id===`build-${id}`);if(build){r.durationSeconds=build.durationSeconds*10;r.uses=build.uses.map(u=>({...u}));r.actorItem=build.actorItem;}}
}
