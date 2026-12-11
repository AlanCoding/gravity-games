import {recipes,type Recipe} from './catalog';
/** A process describes what physical Items do. It is not an independent inventory entity. */
export function processHosts(process:Recipe):string[]{
  return [...new Set([...(process.subjectItem?[process.subjectItem]:[]),...process.uses.flatMap(use=>use.kind==='use-item'?[use.item]:[])])];
}
export const itemProcesses=(itemId:string)=>recipes.filter(process=>processHosts(process).includes(itemId));
