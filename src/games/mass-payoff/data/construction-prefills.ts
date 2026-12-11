import type {BuildPriority} from '../runtime/state';
/** Quantities per 100 construction robots. Fractions are intentional: a fab
 * appears when the requested growth scale reaches 1,000 robots. */
export const constructionPrefills:Record<string,{name:string;rows:BuildPriority[]}>={
 'mars-industry':{name:'Mars industrial growth',rows:[
  {item:'robot',perScale:100},
  {item:'online-solar-array',perScale:240000,minimum:250000},{item:'online-radiator',perScale:32000,minimum:100000},
  {item:'online-repair-bot',perScale:4,minimum:1},
  {item:'factory',perScale:8,minimum:1},{item:'robot-repair-factory',perScale:1,minimum:1},
  {item:'refinery',perScale:1,minimum:1},{item:'separator',perScale:.5,minimum:1},
  {item:'chemical-plant',perScale:1.5,minimum:1},{item:'electrolyze-water-unit',perScale:1,minimum:1},
  {item:'make-methane-unit',perScale:.5,minimum:1},{item:'liquefy-oxygen-unit',perScale:.8,minimum:1},
  {item:'cryo-vessel',perScale:20,minimum:12},
  {item:'electrolyze-co2-unit',perScale:2,minimum:1},{item:'make-steel-unit',perScale:.5,minimum:1},
  {item:'make-polymer-unit',perScale:.25,minimum:1},{item:'gas-vessel',perScale:300},
  {item:'chip-fab',perScale:.1},{item:'nutrient-recovery-unit',perScale:.1},
 ]},
 'earth-orbital':{name:'Earth orbital industry',rows:[
  {item:'online-solar-array',perScale:400000},{item:'online-radiator',perScale:200000},
  {item:'online-repair-bot',perScale:4,minimum:1},{item:'factory',perScale:32,minimum:1},
  {item:'repair-unit',perScale:24},{item:'refurbishment-bay',perScale:12},{item:'launch-pad',perScale:8},
  {item:'robot',perScale:400},{item:'ai-satellite',perScale:128},
 ]},
};

/** Explicit shared stock: these are authored buffers, not generated dependencies.
 * At ten scales (1,000 robots), each bulk buffer can fund a whole chip fab.
 * Minimums let the first refinery/repair workshop bootstrap below that scale. */
export const marsIndustryStock:Record<string,{perScale:number;minimum?:number}>={
 steel:{perScale:60000,minimum:26000},electronics:{perScale:30000,minimum:11000},
 polymer:{perScale:10000,minimum:5000},'aluminum-metal':{perScale:25000,minimum:10000},
 'native-copper':{perScale:5000,minimum:250},'native-iron':{perScale:30000,minimum:1000},
 graphite:{perScale:10000,minimum:1000},'silicon-solid':{perScale:15000,minimum:1000},
 alumina:{perScale:50000,minimum:2000},hydroxylapatite:{perScale:1000,minimum:1000},
 'red-phosphorus':{perScale:1000,minimum:100},
 battery:{perScale:12000,minimum:120},'power-electronics':{perScale:6000,minimum:60},
 'precision-parts':{perScale:100,minimum:10},
 'solar-array':{perScale:60000,minimum:6000},radiator:{perScale:10000,minimum:3000},
 'repair-bot':{perScale:4,minimum:1},
 co2:{perScale:1000,minimum:1000},'hydrogen-gas':{perScale:80,minimum:80},'oxygen-gas':{perScale:1000,minimum:1000},
 methane:{perScale:131000},'liquid-oxygen':{perScale:470000},
};

/** Refining-heavy alternative. 44 MW at Mars covers eight 5 MW refinery lanes
 * plus 4 MW for other work; these are rated capacity budgets, not free power. */
constructionPrefills['mars-refining']={name:'Mars refining-led growth',rows:constructionPrefills['mars-industry'].rows.map(row=>({...row,perScale:({'refinery':8,'online-solar-array':1710000,'online-radiator':220000} as Record<string,number>)[row.item]??row.perScale}))};
