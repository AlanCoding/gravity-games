/** Additive function quantities. Flows operate over time; occupied capacity never accumulates. */
export const functionUnits = {
  'electric-power':'W',
  'heat-rejection':'W',
  construction:'kg/s',
  information:'bit/s',
  services:'civon/s',
  'service-work':'worker-equivalent',
  'habitat-volume':'m3',
} as const;
export type FunctionId = keyof typeof functionUnits;
export type FunctionQuantity = {
  [F in FunctionId]: { function:F; amount:number; unit:typeof functionUnits[F] }
}[FunctionId];
export type FunctionProvider = FunctionQuantity & { scaling:'constant'|'solar' };
export type RecipeUse =
  | { kind:'use-item'; item:string; quantity:number }
  | ({ kind:'require-function' } & FunctionQuantity);
export interface WearRule { activeUseSeconds:number; brokenItem:string }

export const functionKinds:Record<FunctionId,'flow'|'capacity'> = {
  'electric-power':'flow','heat-rejection':'flow',construction:'flow',information:'flow',services:'flow','service-work':'capacity','habitat-volume':'capacity',
};
