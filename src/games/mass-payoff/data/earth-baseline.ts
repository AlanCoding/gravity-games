/** Scenario inputs, not a reconstruction of all terrestrial material stocks. */
export const earthBaseline = {
  scenarioYear: 2027,
  waste: {
    generatedKgPerYear: 2.56e12,
    referenceYear: 2022,
    source: 'https://www.worldbank.org/en/publication/what-a-waste',
    // Assumptions pending historical disposal/decay reconstruction. Not measured landfill stock.
    retainedLandfillFraction: 0.30,
    equivalentAccumulationYears: 40,
    initialLandfillKg: 30_720_000_000_000,
    status: 'Annual generation sourced; landfill share and retained stock are provisional scenario estimates',
  },
  carbon: {
    fossilCo2KgPerYear: 38.2e12,
    landUseCo2KgPerYear: 5.1e12,
    grossCo2KgPerYear: 43.3e12,
    referenceYear: 2026,
    source: 'https://globalcarbonbudget.org/fossil-co2-emissions-decrease-in-2026/',
    status: '2026 projections held constant for the scenario; gross emissions, NOT net atmospheric accumulation',
  },
  capital: {
    referenceMassKg: 1.1e15,
    referenceYear: 2020,
    initialMassKg: Math.round(1.1e15 * 2 ** (7 / 20)),
    source: 'https://www.nature.com/articles/s41586-020-3010-5',
    status: '2027 extrapolation of approximate dry in-use anthropogenic mass at a historical 20-year doubling rate; excludes existing waste and people',
  },
} as const;
