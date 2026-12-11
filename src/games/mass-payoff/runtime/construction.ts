import {ventableGas} from './gas-release';
import {robotCount} from './pools';
import {advanceRobotEnergy,robotAllowance} from './robot-energy';
import {onlineId} from './online-catalog';
import {items,recipes,locations,constructionRobot,type Recipe} from '../data/catalog';
import {defaultElementForms} from '../data/forms';
import {canOperate,recipeEnvironmentBlocker} from '../data/environment';
import {operatingUses,recipeRobotCount} from '../data/construction-power';
import {Q,exact,add,min,max,ceilDiv,clone,sufficient,type Ledger} from './exact';
import {available,nextId,type World,type Job} from './state';
import {definition,isFluid,tanks,tankInfo} from './content';
import {contents,deposit,depositOutput,outputReserves,storedOutputQuantity,takeMaterials} from './materials';
import {functionBudget,startProduction,constructionRate} from './production';

export interface SolutionStep {recipe:string;batches:number;depth:number;item:string;inputs:Ledger}
export interface SolutionNode {key:string;parent?:string;item:string;required:number;used:number;missing:number;depth:number;recipe?:string;batches?:number;element?:string;role?:'material'|'equipment'|'container'}
export interface ConstructionSolution {steps:SolutionStep[];nodes:SolutionNode[];missing:Ledger;feasible:boolean;blockers:string[];searched:number}
interface Context {world:World;claims:Ledger;nodes:SolutionNode[];steps:SolutionStep[]}
const providers:Record<string,string>={'electric-power':'solar-array','heat-rejection':'radiator',construction:'robot','service-work':'service-robot'};
const eligible=(r:Recipe)=>!r.subjectItem&&!r.emits.length&&!Object.keys(r.inputs).some(id=>items[id]?.populationGroup||items[id]?.specialRule);
const pure=(el:string)=>Object.values(items).filter(i=>i.kind==='material-form'&&Object.keys(i.composition).length===1&&i.composition[el]===1).sort((a,b)=>a.id.localeCompare(b.id));
const recovery=(r:Recipe)=>/^(recycle-|recover-|repair-|disassemble-|plasma-arc-|scrap-|decommission-)/.test(r.id);
const free=(c:Context,loc:string,id:string)=>max(0,contents(available(c.world,loc),id)-(c.claims[id]??0));
const reason=(e:unknown)=>(e as Error).message;
/** Finite recipe search, with continuations so a later shortage can backtrack
 * into an earlier choice. Coproducts and assisting machines are real stock in
 * the virtual world. Every accepted step passes the production compiler. */
export function constructionSolution(w:World,loc:string,item:string,quantity:number,preferred?:string):ConstructionSolution {
  if(quantity<=0)throw new Error('Choose a positive output quantity');
  if(definition(item).discrete&&quantity%Q)throw new Error('Whole items require an integer count');
  if(preferred&&!recipes.find(r=>r.id===preferred)?.outputs[item])throw new Error('Selected process does not produce the requested Item');
  const location=locations.find(l=>l.id===loc);if(!location)throw new Error('Unknown location');
  const all=recipes.filter(r=>eligible(r)&&!r.sourceAtmosphere&&(!r.id.startsWith('plasma-arc-')||r.id===preferred||(available(w,loc)['plasma-arc-plant']??0)>0)&&!recipeEnvironmentBlocker(r,location,items)),initial=available(w,loc),reachable=new Set(Object.keys(initial).filter(k=>initial[k]>0));
  if(robotCount(initial)>0)reachable.add('robot');
  for(const key of [...reachable]){const t=tankInfo(key);if(t?.fill)reachable.add(t.material);}
  // This fixed point rejects bootstrap cycles quickly; quantity and environment
  // checks still happen in the actual search and compiler below.
  for(let pass=0;pass<all.length;pass++){
    let changed=false;
    for(const r of all){if(recovery(r)&&r.id!==preferred&&!Object.keys(r.inputs).some(id=>(initial[id]??0)>0))continue;
      if(!Object.keys(r.inputs).every(id=>reachable.has(id))||!Object.keys(r.elementInputs).every(el=>pure(el).some(i=>reachable.has(i.id))))continue;
      if(!r.uses.every(u=>u.kind==='use-item'?reachable.has(u.item):Object.values(items).some(i=>reachable.has(i.id)&&canOperate(i,location)&&i.provides.some(p=>p.function===u.function))))continue;
      for(const id of Object.keys(r.outputs))if(!reachable.has(id)){reachable.add(id);changed=true;}
    }if(!changed)break;
  }
  let searched=0;const failures=new Set<string>();const limit=5000;
  type Next=(c:Context)=>Context;
  function candidates(c:Context,id:string,root=false){return all.filter(r=>r.outputs[id]&&!r.inputs[id]&&(!recovery(r)||root&&r.id===preferred||!/^(recycle-|disassemble-|scrap-|decommission-)/.test(r.id)&&Object.keys(r.inputs).every(i=>free(c,loc,i)>0)))
    .sort((a,b)=>score(b)-score(a));
    function score(r:Recipe){return (root&&r.id===preferred?10000:0)+(r.id===`build-${id}`||r.id===`make-${id}`?15:0)+Object.keys(r.inputs).filter(i=>free(c,loc,i)>0).length*40+r.uses.filter(u=>u.kind==='use-item'&&free(c,loc,u.item)>0).length*50;}}
  function node(c:Context,id:string,q:number,depth:number,parent:string|undefined,role:SolutionNode['role'],element?:string){const n:SolutionNode={key:`${parent??''}/${role==='material'?'':role+'-'}${id}:${c.nodes.length}`,parent,item:id,required:q,used:0,missing:0,depth,role,element};c.nodes.push(n);return n;}
  function ensure(c:Context,id:string,q:number,depth:number,parent:string|undefined,role:SolutionNode['role'],path:Set<string>,next:Next,force=false,element?:string):Context {
    if(++searched>limit)throw new Error('Construction search limit reached; choose a narrower intermediate target');
    if(depth>32)throw new Error('Construction dependency depth exceeded');
    const local=(ctx:Context)=>role==='equipment'&&id==='robot'?Math.max(0,robotCount(available(ctx.world,loc))-(ctx.claims.robot??0)):free(ctx,loc,id);
    const n=node(c,id,q,depth,parent,role,element),have=force?0:min(q,local(c));n.used=have;
    const reserve=role==='material';if(reserve&&have)add(c.claims,id,have);
    if(sufficient(have,q))return next(c);
    const short=q-have;
    if(path.has(id))throw new Error(`Working seed or material required: ${definition(id).name}`);
    if(!reachable.has(id)&&depth>0)throw new Error(`No local building solution for ${definition(id).name}`);
    const chain=new Set(path);chain.add(id);
    for(const r of candidates(c,id,force)){
      const branch=clone(c),bn=branch.nodes[branch.nodes.length-1],count=ceilDiv(short,exact(r.outputs[id]));bn.recipe=r.id;bn.batches=count;
      try{return prepare(branch,r,count,bn,chain,done=>{
        if(!sufficient(local(done),short))throw new Error(`Recipe did not provide ${id}`);
        if(reserve)add(done.claims,id,short);return next(done);
      });}catch(e){failures.add(reason(e));if(searched>limit)break;}
    }
    n.missing=short;throw new Error(`Cannot complete ${definition(id).name} with local materials and working equipment`);
  }
  function withHolds(c:Context,fn:()=>void){
    const hold:Job={id:'planning-hold',location:loc,recipe:'planning allocation',count:1,inputs:{},outputs:{},reserved:Object.fromEntries(Object.entries(c.claims).filter(([id])=>!isFluid(id))),functions:{},start:c.world.time,finish:c.world.time,paused:true};
    c.world.batches.push(hold);try{fn();}finally{c.world.batches=c.world.batches.filter(j=>j!==hold);}
  }
  function prepare(c:Context,r:Recipe,count:number,parent:SolutionNode,path:Set<string>,next:Next):Context {
    const blocker=recipeEnvironmentBlocker(r,location!,items);if(blocker)throw new Error(blocker);
    const retainedFeed:Ledger=parent.depth>0&&ventableGas(parent.item)?{[parent.item]:(r.outputs[parent.item]??0)*count}:{};
    const hosts=r.uses.filter(u=>u.kind==='use-item');
    function hostAt(ctx:Context,i:number):Context{
      const h=hosts[i];if(!h)return powerAt(ctx,0);
      return ensure(ctx,h.item,exact(h.quantity),parent.depth+1,parent.key,'equipment',path,d=>hostAt(d,i+1));
    }
    let functions:Extract<Recipe['uses'][number],{kind:'require-function'}>[]|undefined;
    function powerAt(ctx:Context,i:number,ready:Next=d=>inputAt(d,0,{})):Context {
      if(!functions){
        let rate=1;const build=r.uses.find(u=>u.kind==='require-function'&&u.function==='construction');
        if(build?.kind==='require-function'&&!r.id.startsWith('test-')){
          try{rate=constructionRate(r,functionBudget(ctx.world,loc),1,robotAllowance(ctx.world,loc).powerW);}
          catch{rate=Math.min(1,constructionRobot.assemblyKgPerDay/86400/build.amount);}
        }
        const slow={...r,uses:r.uses.map(u=>u.kind==='require-function'&&['construction','electric-power','heat-rejection'].includes(u.function)?{...u,amount:u.amount*rate}:u)};
        functions=operatingUses(slow).filter(u=>u.kind==='require-function').reduce((uses,u)=>{const existing=uses.find(p=>p.function===u.function);if(existing)existing.amount+=u.amount;else uses.push({...u});return uses;},[] as Extract<Recipe['uses'][number],{kind:'require-function'}>[]);
      }
      const use=functions[i];if(!use)return ready(ctx);
      let budget:Record<string,number>={};withHolds(ctx,()=>{budget=functionBudget(ctx.world,loc);});
      const buffer=use.function==='electric-power'?Math.min(recipeRobotCount(r)*constructionRobot.sitePowerW,robotAllowance(ctx.world,loc).powerW):0;
      const deficit=use.amount-(budget[use.function]??0)-buffer;if(deficit<=1e-8)return powerAt(ctx,i+1,ready);
      const id=onlineId(providers[use.function]);if(!id)throw new Error(`No automatic provider for ${use.function}`);
      if(!canOperate(items[id],location!))throw new Error(`${items[id].name} cannot operate at this location`);
      const p=items[id].provides.find(p=>p.function===use.function)!;
      const rate=p.amount*(p.scaling==='solar'?location!.solarAvailability/location!.solarDistanceAu**2:1);
      if(rate<=0)throw new Error('No usable solar power at this location');
      const more=items[id].discrete?Number(Math.ceil(deficit/rate))*Q:exact(Math.ceil(deficit/rate));
      return ensure(ctx,id,free(ctx,loc,id)+more,parent.depth+1,parent.key,'equipment',path,d=>powerAt(d,i+1,ready));
    }
    const inputs=Object.entries(r.inputs).sort((a,b)=>Number(free(c,loc,b[0])>0)-Number(free(c,loc,a[0])>0)),elements=Object.entries(r.elementInputs);
    function inputAt(ctx:Context,i:number,resolved:Ledger):Context {
      const pair=inputs[i];if(!pair)return elementAt(ctx,0,resolved);
      const [id,value]=pair,q=exact(value)*count;
      return ensure(ctx,id,q,parent.depth+1,parent.key,'material',path,d=>inputAt(d,i+1,{...resolved,[id]:(resolved[id]??0)+q}));
    }
    function elementAt(ctx:Context,i:number,resolved:Ledger):Context {
      const pair=elements[i];if(!pair)return containers(ctx,resolved,0);
      const [el,value]=pair;let remaining=exact(value)*count;const taken={...resolved};
      for(const form of pure(el)){
        const q=min(remaining,free(ctx,loc,form.id));if(!q)continue;
        const n=node(ctx,form.id,q,parent.depth+1,parent.key,'material',el);n.used=q;add(ctx.claims,form.id,q);add(taken,form.id,q);remaining-=q;
      }
      if(!remaining)return elementAt(ctx,i+1,taken);
      const forms=pure(el).filter(f=>reachable.has(f.id)).sort((a,b)=>candidates(ctx,b.id).filter(r=>Object.keys(r.inputs).some(k=>free(ctx,loc,k)>0)).length-candidates(ctx,a.id).filter(r=>Object.keys(r.inputs).some(k=>free(ctx,loc,k)>0)).length);
      for(const form of forms)try{return ensure(clone(ctx),form.id,remaining,parent.depth+1,parent.key,'material',path,d=>{const out={...taken};add(out,form.id,remaining);return elementAt(d,i+1,out);},false,el);}catch(e){failures.add(reason(e));if(searched>limit)break;}
      throw new Error(`No local source for pure ${el}`);
    }
    const fluids=Object.entries({...r.inputs,...r.outputs}).filter(([id])=>isFluid(id)).map(([id,q])=>[id,Math.max(q,r.inputs[id]??0)] as const);
    function containers(ctx:Context,resolved:Ledger,attempt:number):Context {
      if(attempt>fluids.length+2)throw new Error('Output containment could not be provisioned');
      const check=clone(ctx);for(const [id,q] of Object.entries(resolved))add(check.claims,id,-q);
      let shortage:{id:string;gap:number}|undefined;
      withHolds(check,()=>{
        takeMaterials(check.world,loc,resolved);const stock=available(check.world,loc);
        for(const [id] of fluids){const amount=Math.max(resolved[id]??0,storedOutputQuantity(outputReserves(ctx.world,loc,retainedFeed),stock,id,exact(r.outputs[id]??0)*count));let room=0;
          for(const [key,n] of Object.entries(stock)){const t=tankInfo(key);if(t&&(!t.fill||t.material===id))room+=max(0,exact(t.design.capacity[id]??0)-t.fill)*n/Q;}
          if(room<amount){shortage={id,gap:amount-room};break;}deposit(stock,id,amount);
        }
      });
      if(shortage){const {id,gap}=shortage;const choices=tanks.filter(t=>['gas-vessel','cryo-vessel','industrial-vessel'].includes(t.id)&&t.capacity[id]).sort((a,b)=>Number(ceilDiv(gap,exact(a.capacity[id])))*a.shellKg-Number(ceilDiv(gap,exact(b.capacity[id])))*b.shellKg);
        for(const t of choices)try{return ensure(clone(ctx),t.id,free(ctx,loc,t.id)+ceilDiv(gap,exact(t.capacity[id]))*Q,parent.depth+1,parent.key,'container',path,d=>containers(d,resolved,attempt+1));}catch(e){failures.add(reason(e));if(searched>limit)break;}
        throw new Error(`Cannot construct output containment for ${id}`);
      }
      return powerAt(ctx,0,done=>commit(done,resolved));
    }
    function commit(ctx:Context,resolved:Ledger):Context {
      for(const [id,q] of Object.entries(resolved))add(ctx.claims,id,-q);
      let job:Job|undefined;
      withHolds(ctx,()=>{const id=startProduction(ctx.world,loc,r.id,count,false,undefined,{sequential:r.uses.some(u=>u.kind==='use-item'),inputs:resolved});job=ctx.world.batches.find(j=>j.id===id)!;});
      if(!job)throw new Error('Construction preview did not commit');
      advanceRobotEnergy(ctx.world,job.finish-ctx.world.time);
      ctx.world.batches=ctx.world.batches.filter(j=>j!==job);
      for(const [id,q] of Object.entries(job.outputs))depositOutput(ctx.world,loc,id,q,retainedFeed);
      if(r.id==='test-reservoir-pressure'&&!ctx.world.qualifications.includes('reservoir-pressure-test'))ctx.world.qualifications.push('reservoir-pressure-test');
      for(const [id,q] of Object.entries(ctx.claims))if(contents(available(ctx.world,loc),id)<q)throw new Error(`Another branch reserved ${id}`);
      ctx.steps.push({recipe:r.id,batches:count,depth:parent.depth,item:parent.item,inputs:{...resolved}});
      return next(ctx);
    }
    if(r.id==='build-reservoir'&&!c.world.qualifications.includes('reservoir-pressure-test'))return ensure(c,'tested-steel-residue',exact(100),parent.depth+1,parent.key,'equipment',path,d=>hostAt(d,0));
    return hostAt(c,0);
  }
  const context:Context={world:clone(w),claims:{},nodes:[],steps:[]};
  // The root requests additional output; owned builders remain usable. Working
  // asset recycling is never selected implicitly for an ingredient branch.
  try {
    const solved=ensure(context,item,quantity,0,undefined,'material',new Set(),c=>c,true);
    return {steps:solved.steps,nodes:solved.nodes,missing:{},feasible:true,blockers:[],searched};
  }catch(e){failures.add(reason(e));}
  const outline=outlineSolution(w,loc,item,quantity,preferred);
  return {...outline,feasible:false,blockers:[...failures].slice(-8),searched};
}
/** An incomplete tree remains inspectable without claiming it can execute.
 * Prefer authored construction, then ordinary local-feed processing. This is
 * an outline, not the successful search's exact branch allocation. */
function outlineSolution(w:World,loc:string,item:string,quantity:number,preferred?:string){
  const stock=available(w,loc),nodes:SolutionNode[]=[],steps:SolutionStep[]=[],missing:Ledger={};
  const location=locations.find(l=>l.id===loc)!;
  const materialRecipes=recipes.filter(r=>eligible(r)&&!recovery(r)&&!recipeEnvironmentBlocker(r,location,items)),feedDepth=new Map<string,number>();
  for(const [id,q] of Object.entries(stock))if(q>0){feedDepth.set(id,0);const t=tankInfo(id);if(t?.fill)feedDepth.set(t.material,0);}
  const depth=(r:Recipe)=>1+Math.max(0,...Object.keys(r.inputs).map(id=>feedDepth.get(id)??Infinity),...Object.keys(r.elementInputs).map(el=>Math.min(...pure(el).map(i=>feedDepth.get(i.id)??Infinity))));
  // Ignore absent tools only for this explanatory outline. Prefer a material
  // chain rooted in actual local minerals over an arbitrary catalog recipe.
  for(let pass=0;pass<32;pass++){let changed=false;for(const r of materialRecipes){const d=depth(r);for(const id of Object.keys(r.outputs))if(d<(feedDepth.get(id)??Infinity)){feedDepth.set(id,d);changed=true;}}if(!changed)break;}
  const ordinary=(id:string)=>materialRecipes.filter(r=>r.outputs[id]&&!r.inputs[id]);
  const select=(id:string)=>ordinary(id).sort((a,b)=>score(b)-score(a))[0];
  const score=(r:Recipe)=>(Number.isFinite(depth(r))?1000/depth(r):-1000)+Object.keys(r.inputs).filter(id=>contents(stock,id)>0).length*40+(r.id.startsWith('build-')||r.id.startsWith('make-')?15:0);
  function visit(id:string,q:number,depth:number,parent?:string,path=new Set<string>(),role:SolutionNode['role']='material',element?:string){
    const n:SolutionNode={key:`${parent??''}/${role==='material'?'':role+'-'}${id}:${nodes.length}`,parent,item:id,required:q,used:depth===0?0:min(q,contents(stock,id)),missing:0,depth,role,element};nodes.push(n);
    if(n.used===q)return;
    // An unsuccessful outline exposes absent seed machines as requirements.
    // Expanding each machine's own factory/robot dependencies repeatedly would
    // bury the material path in the same impossible bootstrap cycle.
    if(role==='equipment'){n.missing=q-n.used;add(missing,id,n.missing);return;}
    const r=(depth===0&&preferred?recipes.find(r=>r.id===preferred&&!recipeEnvironmentBlocker(r,location,items)):undefined)??select(id);
    if(!r||path.has(id)||depth>=8||nodes.length>=512){n.missing=q-n.used;add(missing,id,n.missing);return;}
    const chain=new Set(path);chain.add(id);n.recipe=r.id;n.batches=ceilDiv(q-n.used,exact(r.outputs[id]));
    for(const [key,value] of Object.entries(r.inputs))visit(key,exact(value)*n.batches,depth+1,n.key,chain);
    for(const [el,value] of Object.entries(r.elementInputs)){
      const forms=pure(el).sort((a,b)=>(Number(contents(stock,b.id)>0)-Number(contents(stock,a.id)>0))*100+(ordinary(b.id).length?1:0)-(ordinary(a.id).length?1:0));
      visit(forms[0]?.id??defaultElementForms[el],exact(value)*n.batches,depth+1,n.key,chain,'material',el);
    }
    for(const use of r.uses)if(use.kind==='use-item')visit(use.item,exact(use.quantity),depth+1,n.key,chain,'equipment');
    steps.push({recipe:r.id,batches:n.batches,depth,item:id,inputs:{}});
  }
  visit(item,quantity,0);return {nodes,steps,missing};
}
export function queueSolution(w:World,loc:string,item:string,quantity:number,preferred?:string){
  const solution=constructionSolution(w,loc,item,quantity,preferred);
  if(!solution.feasible)throw new Error(`No executable local building solution. ${solution.blockers.slice(-3).join(' · ')}`);
  const ids=solution.steps.map(()=>nextId(w,'batch')),rootId=ids[ids.length-1];
  solution.steps.forEach((step,index)=>w.batches.push({id:ids[index],rootId,solution:index===ids.length-1?solution:undefined,status:'queued',actorItem:recipes.find(r=>r.id===step.recipe)?.actorItem,dependencies:index?[ids[index-1]]:[],location:loc,recipe:step.recipe,count:step.batches,inputPlan:step.inputs,inputs:{},outputs:{},reserved:{},functions:{},start:0,finish:0,paused:false,sequential:true}));
  return solution;
}
