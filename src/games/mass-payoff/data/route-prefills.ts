/** Refinery feed is in the early material tier; this preset assembles refineries locally.
 * Fixed form-fill presets. Copy rows into a form; never edit the preset in play. */
export const routePrefills=[{id:'mars-starter',name:'Mars industrial starter pack',destination:'mars',rows:[
 {item:'robot',target:10,priority:130},{item:'solar-array',target:6000,priority:129},{item:'radiator',target:3000,priority:128},
 {item:'factory',target:1,priority:127},{item:'repair-bot',target:1,priority:126},
 {item:'steel',target:35000,priority:125},{item:'electronics',target:15000,priority:124},{item:'polymer',target:15000,priority:123},
 {item:'native-copper',target:3000,priority:122},{item:'aluminum-metal',target:15000,priority:121},
 {item:'battery',target:2400,priority:120},{item:'power-electronics',target:1200,priority:119},{item:'graphite',target:5000,priority:118},
 {item:'gas-vessel',target:100,priority:117},{item:'separator',target:1,priority:115},
 // Paid, transportable refueling kit before the larger industrial seed.
 {item:'solar-array',target:250000,priority:114},{item:'radiator',target:100000,priority:113},
 {item:'chemical-plant',target:1,priority:112},{item:'electrolyze-water-unit',target:1,priority:111},
 {item:'make-methane-unit',target:1,priority:110},{item:'liquefy-oxygen-unit',target:1,priority:109},
 {item:'gas-vessel',target:4000,priority:108},{item:'cryo-vessel',target:12,priority:107},
 {item:'robot',target:1000,priority:100},
 {item:'solar-array',target:250000,priority:95},{item:'radiator',target:100000,priority:94},
 {item:'electronics',target:1000000,priority:106},{item:'polymer',target:1000000,priority:105},{item:'native-copper',target:250000,priority:104},{item:'steel',target:600000,priority:85},
 {item:'aluminum-metal',target:250000,priority:80},
 {item:'battery',target:20000,priority:65},
 {item:'power-electronics',target:10000,priority:60},{item:'precision-parts',target:1000,priority:55},
 {item:'cryo-vessel',target:10,priority:45},
]}] as const;
