/** Whole completions from an aggregate rational rate. Carry is progress, not inventory.
 * The caller limits work by actual inputs/capacity, then posts the complete recipe
 * transaction multiplied by completedUnits. No per-unit iteration or float counts.
 */
export function advanceAggregateRate(numerator:number,denominator:number,ticks:number,carry=0) {
  if(numerator<0||denominator<=0||ticks<0||carry<0||carry>=denominator)throw new Error('Invalid aggregate rate');
  const work=numerator*ticks+carry;
  return {completedUnits:Math.floor(work/denominator),carry:work%denominator};
}
/** Identical concurrent jobs share a deadline, even at quadrillion-unit scale.
 * A synchronized wear cohort is likewise ONE event; never smooth it accidentally.
 */
export function advanceIdenticalJobs(count:number,remainingTicks:number,ticks:number) {
  if(count<0||remainingTicks<0||ticks<0||(count>0&&remainingTicks===0))throw new Error('Invalid grouped jobs');
  const complete=ticks>=remainingTicks;
  return {completedUnits:complete?count:0,pendingUnits:complete?0:count,remainingTicks:complete?0:remainingTicks-ticks};
}
