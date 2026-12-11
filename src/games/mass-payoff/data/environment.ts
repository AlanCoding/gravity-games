import type {Item,Location,Recipe} from './catalog';

/** An operating limit on this equipment type, independent of how it arrived. */
export function canOperate(item:Pick<Item,'operatingEnvironment'>,location:{vacuum?:boolean}):boolean {
  return item.operatingEnvironment!=='vacuum'||location.vacuum===true;
}

/** Shared by preview, execution and construction search at every location. */
export function recipeEnvironmentBlocker(recipe:Recipe,location:Pick<Location,'vacuum'>,definitions:Record<string,Item>):string|undefined {
  if(recipe.environment==='vacuum'&&!location.vacuum)return 'Process requires a vacuum location';
  for(const use of recipe.uses)if(use.kind==='use-item'&&!canOperate(definitions[use.item],location))
    return `${definitions[use.item].name} operates only at vacuum locations`;
}
