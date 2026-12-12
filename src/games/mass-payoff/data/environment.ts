import type {Item,Location,Recipe} from './catalog';

/** An operating limit on this equipment type, independent of how it arrived. */
export function canOperate(item:Pick<Item,'operatingEnvironment'|'operatingLocations'|'minimumGravityMps2'|'maximumGravityMps2'>,location:{id?:string;vacuum?:boolean;gravityMps2?:number}):boolean {
  return (item.minimumGravityMps2===undefined||(location.gravityMps2??0)>=item.minimumGravityMps2)&&(item.maximumGravityMps2===undefined||(location.gravityMps2??0)<=item.maximumGravityMps2)&&(item.operatingEnvironment!=='vacuum'||location.vacuum===true)&&(!item.operatingLocations||item.operatingLocations.includes(location.id??''));
}

/** Shared by preview, execution and construction search at every location. */
export function recipeEnvironmentBlocker(recipe:Recipe,location:Pick<Location,'vacuum'> & Partial<Pick<Location,'gravityMps2'|'id'>>,definitions:Record<string,Item>):string|undefined {
  if(recipe.minimumGravityMps2!==undefined&&(location.gravityMps2??0)<recipe.minimumGravityMps2)return 'Process needs surface gravity';
  if(recipe.maximumGravityMps2!==undefined&&(location.gravityMps2??0)>recipe.maximumGravityMps2)return 'Process needs microgravity';
  if(recipe.environment==='vacuum'&&!location.vacuum)return 'Process requires a vacuum location';
  for(const use of recipe.uses)if(use.kind==='use-item'&&!canOperate(definitions[use.item],location))
    return definitions[use.item].operatingEnvironment==='vacuum'&&!location.vacuum?`${definitions[use.item].name} operates only at vacuum locations`:`${definitions[use.item].name} cannot operate at this gravity/location`;
}
