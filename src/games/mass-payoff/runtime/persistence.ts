import {validateServiceLinks} from './service-links';
import {validateAutomaticReservations} from './automatic-reservations';
import {validateTarget,validateTargetLinks} from './targets';
import {assertSharedContainment} from './materials';
import {validateSupply,supplyKey} from './supply';
import {installOnlineCatalog} from './online-catalog';
import { type World, initialWorld, validateWorld, validateOwners } from './state';
import { pruneItemTypes, runtimeRecipe } from './content';
import { validateSupportCertificates } from './support';
import { checkedInputs } from './production';
// Chunked cookie saves use a double bank; manifest flips only after every chunk
// verifies. A failed write leaves the last complete bank recoverable.
const PREFIX='mass_payoff_v1', CHUNK=3000, LIMIT=90;
export function serialize(w:World):string {return JSON.stringify(w,(key,value)=>(key==='targetAccess'||key==='productionAccess')?undefined:value);}
export function deserialize(text:string):World {
  if(text.length>32_000_000)throw new Error('Save too large');
  const w=JSON.parse(text) as World;
  if(w.version!==4)throw new Error('This backup uses the retired process/infrastructure model. It has been preserved; automatic conversion of its hardware and human support is not supported. Old-save migration is not supported. Start a new game in a separate browser profile.');
  delete w.targetAccess;delete w.productionAccess;
  installOnlineCatalog();
  for(const plan of Object.values(w.locationPlans??{}))for(const t of plan.targets)validateTarget(t);for(const s of w.schedules)if(s.target)validateTarget(s.target);
  validateTargetLinks(w);validateServiceLinks(w);
  validateWorld(w);validateOwners(w);validateAutomaticReservations(w);assertSharedContainment(w);
  if(w.supplyPolicies!==undefined&&!Array.isArray(w.supplyPolicies))throw new Error('Invalid supply policies');
  const supplyIds=new Set<string>();
  for(const p of w.supplyPolicies??[]){validateSupply(p);if(p.id!==supplyKey(p)||supplyIds.has(p.id)||typeof p.enabled!=='boolean'||!Number.isFinite(p.next)||p.next<0||!Number.isSafeInteger(p.executions)||p.executions<0||!Number.isFinite(p.quantity)||p.quantity<0)throw new Error('Invalid supply policy state');supplyIds.add(p.id);}
  validateSupportCertificates(w);
  for(const j of w.batches)if(j.emits){
    const r=runtimeRecipe(j.recipe),count=Number(j.lanes??(j.sequential?1:j.count));
    const expected=Object.fromEntries(r.emits.map(e=>[e.function,e.amount*count]));
    if(Object.keys(expected).length!==Object.keys(j.emits).length||Object.entries(expected).some(([id,q])=>j.emits![id]!==q))throw new Error('Saved operating output differs from its recipe');
  }
  for(const b of w.batches)if(b.status==='queued'&&b.inputPlan)checkedInputs(runtimeRecipe(b.recipe),b.count,b.inputPlan);
  for(const i of w.instructions)if(i.inputPlan)checkedInputs(runtimeRecipe(i.recipe),i.count,i.inputPlan);
  pruneItemTypes(w);return w;
}
function hash(text:string){let h=2166136261;for(let i=0;i<text.length;i++){h^=text.charCodeAt(i);h=Math.imul(h,16777619);}return (h>>>0).toString(16);}
export interface CookieStore { read():string; write(cookie:string):void }
export const browserCookies:CookieStore={read:()=>document.cookie,write:value=>{document.cookie=value;}};
function cookies(store:CookieStore) {return Object.fromEntries(store.read().split(';').map(s=>s.trim()).filter(Boolean).map(s=>{const i=s.indexOf('=');return [s.slice(0,i),s.slice(i+1)];}));}
const put=(store:CookieStore,key:string,value:string)=>store.write(`${key}=${value}; max-age=31536000; path=/; samesite=lax`);
export async function encodeSave(w:World):Promise<string> {
  const bytes=new TextEncoder().encode(serialize(w));
  if(typeof CompressionStream==='undefined'){let raw='';for(const b of bytes)raw+=String.fromCharCode(b);return `j${btoa(raw)}`;}
  const stream=new Blob([bytes]).stream().pipeThrough(new CompressionStream('gzip'));
  const compressed=new Uint8Array(await new Response(stream).arrayBuffer());
  let binary='';for(const b of compressed)binary+=String.fromCharCode(b);return `z${btoa(binary)}`;
}
export async function decodeSave(payload:string):Promise<World> {
  const bytes=Uint8Array.from(atob(payload.slice(1)),c=>c.charCodeAt(0));
  const text=payload[0]==='z'?await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).text():new TextDecoder().decode(bytes);
  return deserialize(text);
}
/** IndexedDB commits one complete compressed snapshot atomically. Cookies remain
 * an explicit fallback for browsers without IndexedDB and existing current saves. */
export interface SnapshotStore {readSave():Promise<string|null>;writeSave(payload:string):Promise<void>}
function snapshotTransaction(write?:string):Promise<string|null>{
 return new Promise((resolve,reject)=>{
  const open=indexedDB.open('mass-payoff',1);
  open.onupgradeneeded=()=>{if(!open.result.objectStoreNames.contains('snapshots'))open.result.createObjectStore('snapshots');};
  open.onerror=()=>reject(open.error??new Error('Could not open game storage'));
  open.onblocked=()=>reject(new Error('Game storage is blocked by another tab'));
  open.onsuccess=()=>{
   const db=open.result,tx=db.transaction('snapshots',write===undefined?'readonly':'readwrite'),store=tx.objectStore('snapshots');let value:string|null=null;
   const request=write===undefined?store.get('current'):store.put(write,'current');
   request.onsuccess=()=>{if(write===undefined)value=request.result??null;};
   tx.oncomplete=()=>{db.close();resolve(value);};
   tx.onabort=()=>{db.close();reject(tx.error??new Error('Game storage transaction failed'));};
   tx.onerror=()=>{}; // abort is the terminal failure and preserves the old record
  };
 });
}
export const browserSnapshots:SnapshotStore={readSave:()=>snapshotTransaction(),writeSave:async payload=>{await snapshotTransaction(payload);}};
const defaultStore=()=>typeof indexedDB!=='undefined'?browserSnapshots:browserCookies;
export async function saveWorld(w:World,store:CookieStore|SnapshotStore=defaultStore()) {
  const payload=await encodeSave(w);
  if('writeSave' in store){await store.writeSave(payload);return {bytes:payload.length,chunks:0};}
  const old=cookies(store),meta=old[`${PREFIX}_meta`]?.split('.'),bank=meta?.[0]==='a'?'b':'a',count=Math.ceil(payload.length/CHUNK);
  if(count>LIMIT)throw new Error('Cookie budget exceeded; export a backup');
  for(let i=0;i<count;i++)put(store,`${PREFIX}_${bank}_${i}`,payload.slice(i*CHUNK,(i+1)*CHUNK));
  const written=cookies(store);for(let i=0;i<count;i++)if(written[`${PREFIX}_${bank}_${i}`]!==payload.slice(i*CHUNK,(i+1)*CHUNK))throw new Error('Browser rejected save cookies; export a backup');
  const manifest=`${bank}.${count}.${hash(payload)}`;put(store,`${PREFIX}_meta`,manifest);
  if(cookies(store)[`${PREFIX}_meta`]!==manifest)throw new Error('Browser rejected save manifest');
  // Delete only obsolete chunks in the new bank, retaining the previous bank.
  for(const key of Object.keys(written))if(key.startsWith(`${PREFIX}_${bank}_`)&&Number(key.split('_').slice(-1)[0])>=count)store.write(`${key}=; max-age=0; path=/; samesite=lax`);
  return {bytes:payload.length,chunks:count};
}
export async function loadWorld(store:CookieStore|SnapshotStore=defaultStore()):Promise<{world:World;message:string}> {
  if('readSave' in store){const payload=await store.readSave();if(payload===null)return store===browserSnapshots?loadWorld(browserCookies):{world:initialWorld(),message:'New game · saves in this browser'};return {world:await decodeSave(payload),message:`Loaded · ${payload.length.toLocaleString()} save bytes · no offline progress`};}
  const jar=cookies(store),meta=jar[`${PREFIX}_meta`];if(!meta)return {world:initialWorld(),message:'New game · saves in this browser'};
  try {const [bank,n,h]=meta.split('.'),count=Number(n);if(!['a','b'].includes(bank)||!Number.isInteger(count)||count<1||count>LIMIT)throw new Error('Invalid save manifest');let payload='';for(let i=0;i<count;i++)payload+=jar[`${PREFIX}_${bank}_${i}`]??'';if(hash(payload)!==h)throw new Error('Incomplete save');return {world:await decodeSave(payload),message:`Loaded · ${payload.length.toLocaleString()} save bytes · no offline progress`};}
  catch(error){throw new Error(`Save was preserved but could not load: ${(error as Error).message}`);}
}
