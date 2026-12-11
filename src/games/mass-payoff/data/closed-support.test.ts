import { describe,it,expect } from 'vitest';
import { items } from './catalog';
import { vaporElementForms } from './forms';
import { massKg,elementsKg } from './analysis';
import { breakEquipment,elementalProducts,settleCompleteAblation } from './material-recovery';
import { auditSupportRates } from './closed-support';
import { referenceSupportPlan } from './support-reference';

describe('physical gas forms and satellite disposal',()=>{
  it('holds fractional gas kg and supplies a vapor form for every catalog element',()=>{
    for(const item of Object.values(items))for(const element of Object.keys(item.composition)) {
      const gas=items[vaporElementForms[element]];
      expect(gas.discrete).toBe(false);expect(gas.kgPerUnit).toBe(1);
      expect(gas.composition).toEqual({[element]:1});
    }
    expect(elementalProducts('nitrogen-gas',0.125,'vapor')).toEqual({'nitrogen-gas':0.125});
    expect(items.N).toBeUndefined();
  });
  it('retains broken satellites in orbit until a separate physical disposal transition',()=>{
    const before={'internet-satellite':2};
    const broken=breakEquipment(before,'internet-satellite',1);
    expect(broken).toEqual({'internet-satellite':1,'broken-internet-satellite':1});
    expect(massKg(broken)).toBe(massKg(before));
    expect(items['broken-internet-satellite'].provides).toEqual([]);
    const atmosphere={'oxygen-gas':5000};
    const after=settleCompleteAblation(broken,atmosphere,'broken-internet-satellite',1);
    expect(after.source['broken-internet-satellite']).toBe(0);
    expect(massKg(after.source)+massKg(after.atmosphere)).toBeCloseTo(massKg(before)+massKg(atmosphere),8);
    const hot=elementalProducts('internet-satellite',1,'vapor'),cool=elementalProducts('internet-satellite',1,'recovered');
    const reference=elementsKg({'internet-satellite':1});
    for(const [element,kg] of Object.entries(reference)) {
      expect(elementsKg(hot)[element]).toBeCloseTo(kg,9);
      expect(elementsKg(cool)[element]).toBeCloseTo(kg,9);
    }
    expect(hot['aluminum-vapor']).toBeGreaterThan(0);expect(cool['aluminum-slag']).toBeGreaterThan(0);
    expect(()=>settleCompleteAblation(after.source,after.atmosphere,'broken-internet-satellite',1)).toThrow();
    expect(()=>elementalProducts('person',1,'vapor')).toThrow();
    expect(()=>elementalProducts('earth-economy',1,'vapor')).toThrow();
    expect(()=>elementalProducts('internet-satellite',0.5,'vapor')).toThrow();
  });
});

describe('local closed support rate audit',()=>{
  it.each(['earth','mars'])('closes resident, waste and replacement rates at %s without legacy supply',location=>{
    const plan=referenceSupportPlan(location),result=auditSupportRates(plan);
    expect(result.issues).toEqual([]);expect(result.rateFeasible).toBe(true);
    expect(result.admissionCertified).toBe(false); // Rate closure cannot assert batch schedule safety.
    expect(plan.installation['earth-economy']).toBeUndefined();
    expect(plan.installation.robot).toBeGreaterThan(1);
    expect(plan.batchesPerDay['repair-robot']).toBeGreaterThan(0);
    expect(plan.batchesPerDay['build-solar-array']).toBeGreaterThan(0);
    expect(plan.batchesPerDay['plasma-arc-service-trash']).toBeGreaterThan(0);
  });
  it('allows waste accumulation but rejects missing support, replacement deficits and ineffective equipment',()=>{
    const plan=referenceSupportPlan();
    const edited=(id:string)=>auditSupportRates({...plan,batchesPerDay:{...plan.batchesPerDay,[id]:0}});
    expect(edited('plasma-arc-service-trash').issues.some(i=>i.startsWith('Unprocessed accumulation'))).toBe(false);
    expect(edited('plasma-arc-service-trash').rateFeasible).toBe(false); // Removing its recovered feed still leaves deficits.
    expect(edited('support-person').issues).toContain('Unsupported subjects: person');
    expect(edited('build-solar-array').issues).toContain('Material deficit: solar-array');
    expect(edited('repair-robot').issues).toContain('Material deficit: robot');
    expect(auditSupportRates({...plan,installation:{...plan.installation,robot:0,'broken-robot':28}}).issues).toContain('Function deficit: construction');
    expect(auditSupportRates({...plan,installation:{...plan.installation,'solar-array':1}}).issues).toContain('Function deficit: electric-power');
    expect(auditSupportRates({...plan,installation:{...plan.installation,'earth-economy':1}}).issues).toContain('Exceptional source forbidden: earth-economy');
    expect(auditSupportRates({...plan,habitatClaims:[]}).issues).toContain('Unassigned habitat occupants');
  });
});
