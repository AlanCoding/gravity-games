/** Ideal spherical, nonrotating Moon, tangential surface launch into a 100 km apolune ellipse.
 * Reference calculation only: finite ramp, terrain, targeting and capture margins are not included.
 */
export function idealLloDelivery(altitudeM = 100000) {
  if(!Number.isFinite(altitudeM)||altitudeM<=0)throw new Error('Positive altitude required');
  const mu=4.9028e12, radius=1737400;
  const apolune=radius+altitudeM, a=(radius+apolune)/2;
  const launchMps=Math.sqrt(mu*(2/radius-1/a));
  const arrivalMps=Math.sqrt(mu*(2/apolune-1/a));
  const circularMps=Math.sqrt(mu/apolune);
  return {launchMps,insertionMps:circularMps-arrivalMps,flightSeconds:Math.PI*Math.sqrt(a**3/mu),radiusM:radius,apoluneM:apolune,mu};
}
export const lunarDeliveryTargets = ['llo','earth-moon-l1','earth-moon-l4','earth-moon-l5','leo'].map(destination=>({
  origin:'moon-equator', destination, status:'needs-trajectory-validation',
  storageLimitKg:null,
  requiredArrivalMechanism:['payload-propulsion','catcher'],
  deltaVMps:null, flightSeconds:null,
  note: destination==='leo' ? 'Earth insertion energy must be removed; aerobraking additionally requires thermal protection and targeting.' : 'Arrival velocity must match target storage orbit; catcher momentum/energy and stationkeeping must close.',
}));
