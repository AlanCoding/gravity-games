/** Catalog visibility is editorial scope, never a construction qualification. */
export type CatalogTier='beginner'|'mvp'|'library';
export type CatalogFilter=CatalogTier;
export type LibraryFamily='propulsion'|'power'|'industry'|'logistics'|'habitation'|'computing';
export interface LibraryConcept {
  id:string; name:string; tier:CatalogTier; family:LibraryFamily;
  status:'concept'; purpose:string; missing:readonly string[];
  asset:string; prototypeProgram?:string;
}
const gaps={
  propulsion:['whole-vehicle BOM and tanks','thrust, Isp and burn limits','fuel/exhaust forms','power, heat and wear','validated delivery cases'],
  power:['BOM and construction','fuel or collector inputs','usable output and waste heat','repair and retirement','operating envelope'],
  industry:['BOM and construction','physical input/output process','batch rate and equipment occupancy','power/cooling','wear and recovery'],
  logistics:['BOM and construction','inventory capacity and operating rules','transfer performance','wear and recovery'],
  habitation:['BOM and construction','support functions and demands','closed support and reserves','wear and recovery'],
  computing:['whole-satellite BOM','fixed-purpose useful output','internal power/cooling','communications delivery','wear and recovery'],
} as const;
const concept=(id:string,name:string,family:LibraryFamily,purpose:string,asset:string,tier:CatalogTier='library',prototypeProgram?:string):LibraryConcept=>({id,name,family,purpose,asset,tier,status:'concept',missing:gaps[family],prototypeProgram});
/** Original candidates, not imported game parts, performance numbers, or playable stock. */
export const libraryConcepts:LibraryConcept[]=[
  concept('methane-tank','Methane tank','logistics','Specialized methane storage; general rated shells are playable.','depot','beginner'),
  concept('oxygen-tank','Liquid oxygen tank','logistics','Specialized LOX storage; general rated shells are playable.','depot','beginner'),
  concept('lunar-catcher','Orbital payload catcher','logistics','Retain payload and momentum from a lunar driver delivery.','mass-driver','mvp'),
  concept('cargo-capsule','Accelerated cargo capsule','logistics','Package robust material with accounted capture propulsion.','tug','mvp'),
  concept('fission-power-module','Fission power module','power','Power far from sunlight with explicit fuel and retained spent material.','reactor','mvp'),
  concept('solar-thermal-tug','Solar thermal tug','propulsion','Concentrated sunlight heats a retained stock of propellant.','tug'),
  concept('water-resistojet','Water resistojet tug','propulsion','Electrical heating trades electrical capacity for low-thrust transport.','tug'),
  concept('argon-hall-tug','Argon Hall tug','propulsion','Use accessible propellant in a power-limited electric drive.','tug'),
  concept('ion-tug','Gridded ion tug','propulsion','Long, efficient burns with explicit power and grid wear.','tug'),
  concept('mpd-tug','Magnetoplasmadynamic tug','propulsion','High-power plasma acceleration for industrial freight.','tug'),
  concept('solid-core-ntr','Solid-core nuclear thermal tug','propulsion','Reactor heats hydrogen; fuel and propellant remain distinct.','tug'),
  concept('bimodal-ntr','Bimodal nuclear tug','propulsion','One installed reactor has declared power and thrust operating modes.','tug'),
  concept('gas-core-ntr','Gas-core nuclear thermal tug','propulsion','Explore demanding high-temperature reactor propulsion.','reactor','library','gas-core'),
  concept('nuclear-pulse-tug','External nuclear-pulse tug','propulsion','Account for each aggregated pulse-unit mass and exhaust.','tug','library','pulse'),
  concept('fission-fragment-tug','Fission fragment tug','propulsion','High exhaust velocity with a demanding fuel and heat system.','tug','library','fragment'),
  concept('nswr','Nuclear salt-water rocket','propulsion','Speculative high-throughput propulsion with a long physical test program.','reactor','library','nswr'),
  concept('fusion-tokamak-tug','Magnetic-confinement fusion tug','propulsion','Heavy prototypes qualify a lighter mature propulsion plant.','reactor','library','fusion'),
  concept('fusion-pulse-tug','Pulsed fusion tug','propulsion','A driver consumes physical fuel targets with accounted outputs.','reactor','library','fusion-pulse'),
  concept('antimatter-catalyzed-tug','Antimatter-catalyzed tug','propulsion','Catalyst production, containment and propulsion form one supply chain.','reactor','library','antimatter'),
  concept('solar-sail','Solar sail freight carrier','propulsion','No propellant debit, but limited thrust and trajectory geometry.','solar-array'),
  concept('beam-sail','Beamed sail carrier','propulsion','A remote emitter must supply a feasible intercepted beam.','solar-array'),
  concept('magnetic-sail','Magnetic braking sail','propulsion','Account for coil construction and destination plasma conditions.','tug'),
  concept('rtg','Radioisotope power module','power','Small long-lived power with isotope inventory and decay products.','battery'),
  concept('fusion-power','Fusion power plant','power','Fuelled industrial power following physical prototype qualification.','reactor','library','fusion'),
  concept('solar-concentrator','Solar concentrator','power','Deliver useful thermal power with collector temperature limits.','solar-array'),
  concept('beam-transmitter','Power beam transmitter','power','Convert local electricity to a constrained remote delivery service.','internet-satellite'),
  concept('beam-receiver','Power beam receiver','power','Receive intercepted power with conversion losses and waste heat.','solar-array'),
  concept('droplet-radiator','Droplet radiator','power','Recover circulating coolant; escaped material remains accounted.','solar-array'),
  concept('heat-store','Thermal storage module','power','Bridge intermittent supply with finite heat capacity.','battery'),
  concept('isotope-separator','Isotope separation plant','industry','Introduce isotopic material forms before nuclear fuel chains.','processor'),
  concept('fuel-fabricator','Nuclear fuel fabrication plant','industry','Convert accounted material forms into fuel and fabrication waste.','factory'),
  concept('spent-fuel-recovery','Spent fuel recovery plant','industry','Retain and separate all spent material without magic disposal.','processor'),
  concept('fusion-target-fab','Fusion target factory','industry','Build physical fuel targets for pulsed plants.','factory'),
  concept('antimatter-factory','Antimatter production plant','industry','Account for energy demand, containment and conversion products.','processor'),
  concept('superconductor-fab','Superconductor factory','industry','Provide specific material forms for demanding magnets.','factory'),
  concept('optical-fab','Optical component factory','industry','Make beam and compute optics from real inventory.','factory'),
  concept('giant-atmosphere-scoop','Giant-planet scoop','industry','Transfer species from a finite giant atmosphere account.','scoop'),
  concept('venus-aerostat','Venus aerostat industry','habitation','Later atmospheric infrastructure with real lift and corrosion costs.','habitat'),
  concept('rotating-habitat','Rotating habitat','habitation','Offer habitat volume with explicit structure and support.','habitat'),
  concept('biosphere-habitat','Large biosphere habitat','habitation','Share support primitives between people and abundant biomatter.','habitat'),
  concept('generation-ship','Generation ship','habitation','Closed support, travel propulsion and long-term replacement capital.','tug'),
  concept('hibernation-ark','Hibernation ark','habitation','Transport conserved humans plus independent reanimation hardware.','chamber'),
  concept('seed-factory','Autonomous seed factory','industry','Carry a complete replication chain to an unoccupied destination.','factory'),
  concept('orbital-tether','Orbital momentum tether','logistics','Exchange momentum while accounting for reboost.','mass-driver'),
  concept('volatile-carrier','Cryogenic volatile carrier','logistics','Long-duration storage with power, losses and retained exhaust.','depot'),
  concept('interstellar-relay','Interstellar information relay','computing','Distance-dependent useful information delivery.','internet-satellite'),
];
const beginner=new Set(`robot service-robot factory excavator separator refinery chemical-plant chip-fab solar-array radiator battery robot-repair-factory repair-unit depot exploration-probe internet-satellite information-hub launch-pad starbarge booster cinderburn frostfire food-bioreactor hibernation-chamber reanimation-chamber plasma-arc-plant civil-services-complex minimal-habitat standard-habitat person person-true-believer hibernating-person hibernating-true-believer food biomatter medical-supplies textiles precision-parts methane liquid-oxygen liquid-hydrogen water liquid-water water-vapor wastewater oxygen-gas hydrogen-gas nitrogen-gas co2 anorthite alumina anorthite-residue anorthite-slag aluminum-metal aluminum-slag steel electronics polymer graphite amorphous-carbon silicon-solid native-iron native-copper red-phosphorus native-sulfur biological-residue service-trash commercial-satellite earth-economy landfill-trash`.split(' '));
export function itemTier(id:string):CatalogTier {
  return beginner.has(id)||['broken-robot','broken-service-robot','robot-repair-residue'].includes(id)?'beginner':'mvp';
}
export const inCatalogFilter=(tier:CatalogTier,filter:CatalogFilter)=>({beginner:0,mvp:1,library:2}[tier]<={beginner:0,mvp:1,library:2}[filter]);
export const catalogFilterLabels={beginner:'Beginner · Moon & Mars',mvp:'MVP',library:'Full library'} as const;
/** These are equipment-development requirements, not material inputs or achievements. */
export const prototypeProgramPlans={
  nswr:{status:'design-outline',stages:[
    {id:'nswr-a',units:4,purpose:'Feed-system and non-reacting flow demonstrators',predecessor:null},
    {id:'nswr-b',units:4,purpose:'Subscale propulsion demonstrators',predecessor:'nswr-a'},
    {id:'nswr-c',units:4,purpose:'Integrated thermal and propulsion prototypes',predecessor:'nswr-b'},
    {id:'nswr-d',units:4,purpose:'Full-duty qualification vehicles',predecessor:'nswr-c'},
  ],matureDesign:'nswr',rule:'All sixteen distinct physical prototypes must complete their stage tests. Repeated operation of one unit is not sixteen prototypes. Retain each unit or its accounted damage/scrap; qualification consumes no prototype mass. Mature hardware may be lighter and cheaper.',missing:['prototype Item BOMs','fuel and exhaust forms','numerical test loads and duration','operating and failure envelopes','energy/mass accounting for nuclear conversion']},
} as const;
