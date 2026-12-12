/** Authoritative SVG bindings. Artwork identity never changes inventory identity. */
import { items,locations,endingSeeds,spacecraftTankSpecs } from '../data/catalog';
import '../runtime/content';
import { minerals } from '../data/minerals';
import { libraryConcepts } from '../data/library';
export const sourceIds=['starbarge','construction-robot','internet-satellite','anorthite','nitrogen-gas','solar-array','ingot','granules','liquid-vessel','electronics','battery','factory','processor','repair-shop','service-robot','excavator','depot','tug','scoop','mass-driver','launch-pad','habitat','person','chamber','biomatter','food','supplies','waste','economy','reactor','earth','rocky-world','gas-world','asteroid','earth-moon','island-three','lunar-sling','orbital-catcher'] as const;
export type SvgSourceId=typeof sourceIds[number];
export type Palette={primary:string;light:string;dark:string;accent:string};
export type SvgOverlay='broken'|'occupied'|'orbit'|'atmosphere'|'interior'|'polar'|'rings';
export interface ArtBinding {
  entity:'item'|'location'|'concept'|'ending';entityId:string;label:string;artworkId:SvgSourceId;
  palette:Palette;overlays:SvgOverlay[];hiddenUntilEnding?:string;
}
const teal:Palette={primary:'#79bec0',light:'#c1ebe1',dark:'#326777',accent:'#dfbc75'};
const stone:Palette={primary:'#91a5ac',light:'#d9dfd5',dark:'#526773',accent:'#d8c99b'};
const copper:Palette={primary:'#bb8462',light:'#ecd0a6',dark:'#754f48',accent:'#e5ba78'};
const green:Palette={primary:'#7cab81',light:'#cde4b0',dark:'#375f56',accent:'#dfbc75'};
const blue:Palette={primary:'#75add4',light:'#d0ebef',dark:'#365a85',accent:'#dfbc75'};
const purple:Palette={primary:'#a49bc9',light:'#e2d5ee',dark:'#655475',accent:'#dfbc75'};
const gold:Palette={primary:'#c7ac76',light:'#f0dfb7',dark:'#87724f',accent:'#d49e7b'};
export const palettes={teal,stone,copper,green,blue,purple,gold};
const elementPalettes:Record<string,Palette>={H:blue,He:gold,N:teal,O:blue,C:stone,Al:stone,Fe:copper,Cu:copper,Ni:green,Si:purple,Na:gold,Mg:stone,Ca:stone,Ti:purple,P:copper,S:gold,Ar:purple};
const assignments=new Map<string,SvgSourceId>();
function group(source:SvgSourceId,ids:string){for(const id of ids.split(' ')){if(assignments.has(id))throw new Error(`Duplicate SVG assignment ${id}`);assignments.set(id,source);}}
group('orbital-catcher','orbital-catcher');
group('tug','lunar-ion-tug');
group('depot','cargo-canister');
group('anorthite','chondritic-copper-feed');
group('island-three','island-three island-three-hull');
group('lunar-sling','lunar-sling');
group('habitat','orbital-habitat');
group('solar-array','lunar-solar-array lunar-radiator');
group('anorthite','lunar-trace-regolith');
group('supplies','sling-tether');
group('starbarge','starbarge booster worn-starbarge');
group('liquid-vessel','gas-vessel cryo-vessel industrial-vessel reservoir '+spacecraftTankSpecs.map(t=>t.id).join(' '));
group('electronics','flight-computer cinderburn-guidance gpu-cluster');
group('internet-satellite','power-transmitter');
group('solar-array','power-receiver');
group('tug','starhauler-engine-cluster booster-engine-cluster frostfire-engine cinderburn-thruster sol-invictus-electric-drive');
group('depot','starhauler-airframe booster-airframe frostfire-airframe cinderburn-metal-hopper sol-invictus-airframe');
group('repair-shop','refurbishment-bay');
group('internet-satellite','ai-satellite question-satellite');
group('construction-robot','robot');group('service-robot','service-robot');
group('solar-array','solar-array radiator');group('battery','battery');
group('internet-satellite','internet-satellite commercial-satellite');
group('electronics','power-electronics electronics ai-compute scientific-compute information-hub');
group('factory','factory chip-fab civil-services-complex vacuum-pv-fabricator');
group('processor','separator refinery chemical-plant plasma-arc-plant food-bioreactor');
group('repair-shop','robot-repair-factory repair-unit');group('excavator','excavator');
group('depot','depot');group('tug','cinderburn frostfire sol-invictus exploration-probe');
group('scoop','scoop-diver');group('mass-driver','mass-driver');group('launch-pad','launch-pad');
group('habitat','minimal-habitat standard-habitat palace-habitat');
group('chamber','hibernation-chamber reanimation-chamber transit-person transit-true-believer transit-redneck');
group('biomatter','biomatter');group('food','food');
group('supplies','medical-supplies textiles precision-parts polymer');
group('waste','service-trash landfill-trash civilization-rubble');group('economy','earth-economy');
group('ingot','sodium-metal silicon-solid aluminum-metal native-iron magnesium-metal calcium-metal titanium-metal native-nickel native-copper steel');
group('processor','nutrient-recovery-unit');
group('anorthite','copper-bearing-basalt phosphate-bearing-basalt');
group('granules','graphite diamond amorphous-carbon red-phosphorus native-sulfur');
const mineralIds=new Set(minerals.map(m=>m.id));
function itemArt(id:string):ArtBinding {
  const item=items[id],broken=id.startsWith('broken-');
  let base=(broken?id.slice(7):id).replace(/^online-/, '');
  if(base.endsWith('-unit')&&items[base]?.componentBill)base='chemical-plant';
  if(base.startsWith('remains-'))base='biological-residue';
  if(base==='repair-bot')base='robot';
  let artworkId=assignments.get(base),palette=teal;
  const overlays:SvgOverlay[]=broken?['broken']:[];
  const def=items[base],elements=Object.keys(def.composition);
  if(elements.length===1)palette=elementPalettes[elements[0]]??stone;
  if(def.populationGroup){artworkId=base.startsWith('hibernating-')||base.startsWith('transit-')?'chamber':'person';if(base.startsWith('hibernating-'))overlays.push('occupied');}
  else if(base.endsWith('-gas')||base.endsWith('-vapor')||['co2','methane','air'].includes(base))artworkId='nitrogen-gas';
  else if(base.startsWith('liquid-')||base==='wastewater')artworkId='liquid-vessel';
  else if(base.endsWith('-slag')||base.endsWith('-residue')||base.endsWith('-tailings')){artworkId='granules';palette=elements.length===1?palette:stone;}
  else if(mineralIds.has(base)||base==='alumina'){artworkId='anorthite';palette=base==='anorthite'?stone:elements.includes('Fe')?copper:elements.includes('C')?green:stone;}
  if(base==='passenger-cabin')artworkId='habitat';
  if(!artworkId)throw new Error(`Missing deliberate SVG binding for ${id}`);
  if(base==='food'||base==='biomatter'||base==='food-bioreactor')palette=green;
  if(base==='methane')palette=purple;if(base==='co2')palette=stone;
  if(base==='commercial-satellite'||base==='palace-habitat')palette=gold;
  if(base==='radiator')palette=stone;if(base==='scientific-compute')palette=purple;
  if(base==='aluminum-slag')palette=stone;
  return {entity:'item',entityId:id,label:item.name,artworkId,palette,overlays};
}
const planetPalette:Record<string,Palette>={earth:teal,mercury:stone,moon:stone,mars:copper,venus:gold,jupiter:gold,saturn:gold,uranus:teal,neptune:blue};
const earthOrbits=new Set(['leo','heo','industrial-orbit','scoop-orbit']);
export const artBindings:ArtBinding[]=Object.keys(items).map(itemArt);
for(const location of locations){
  let base=location.id.replace(/-(atmosphere|interior|orbit)$/,''),artworkId:SvgSourceId='rocky-world';
  const overlays:SvgOverlay[]=[];
  if(earthOrbits.has(location.id))base='earth';
  if(location.id==='llo'||location.id.startsWith('moon-'))base='moon';
  if(location.kind==='orbit')overlays.push('orbit');
  if(location.id.endsWith('-atmosphere'))overlays.push('atmosphere');
  if(location.id.endsWith('-interior'))overlays.push('interior');
  if(location.id==='moon-pole')overlays.push('polar');
  if(base==='earth')artworkId='earth';
  else if(base.startsWith('earth-moon-'))artworkId='earth-moon';
  else if(['jupiter','saturn','uranus','neptune','venus'].includes(base))artworkId='gas-world';
  else if(['bennu','ryugu','eros','phobos','psyche'].includes(base))artworkId='asteroid';
  if(base==='saturn')overlays.push('rings');
  artBindings.push({entity:'location',entityId:location.id,label:location.label,artworkId,palette:planetPalette[base]??(base==='psyche'?gold:stone),overlays});
}
for(const concept of libraryConcepts){
  if(!sourceIds.includes(concept.asset as SvgSourceId))throw new Error(`Unknown concept asset ${concept.id}`);
  artBindings.push({entity:'concept',entityId:concept.id,label:concept.name,artworkId:concept.asset as SvgSourceId,palette:concept.family==='propulsion'?purple:teal,overlays:[]});
}
for(const ending of endingSeeds)artBindings.push({entity:'ending',entityId:String(ending.id),label:ending.hiddenUntilComplete?'Completed calculation':String(ending.label),artworkId:ending.id==='42'?'internet-satellite':ending.id==='money-retired'?'economy':'earth-moon',palette:gold,overlays:[],...(ending.hiddenUntilComplete?{hiddenUntilEnding:String(ending.id)}:{})});
export const artDirection={id:'faceted-svg-v1',format:'svg',viewBox:'0 0 128 128',status:'adopted',brief:'Original compact technical illustrations, transparent background, broad facets, dark outlines, teal/blue/stone with warm accents. Quantities and names stay in HTML.'};
const bindingMap=new Map(artBindings.map(b=>[`${b.entity}:${b.entityId}`,b]));
export function assetBinding(entity:ArtBinding['entity'],id:string){let binding=bindingMap.get(`${entity}:${id}`);if(!binding&&entity==='item'&&items[id]){binding=itemArt(id);bindingMap.set(`${entity}:${id}`,binding);}if(!binding)throw new Error(`Missing art: ${entity}:${id}`);return binding;}
