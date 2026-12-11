/** Stationary process hosts are complete installed Items, not aging machines. */
export const stationaryIds=new Set(['factory','separator','refinery','chemical-plant','chip-fab','vacuum-pv-fabricator','robot-repair-factory','repair-unit','refurbishment-bay','depot','information-hub','mass-driver','launch-pad','food-bioreactor','plasma-arc-plant','civil-services-complex','nutrient-recovery-unit','hibernation-chamber','reanimation-chamber']);
export const stationaryIndustry=(id:string)=>stationaryIds.has(id)||id.endsWith('-unit');
