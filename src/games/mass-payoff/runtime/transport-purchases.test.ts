import {describe,it,expect} from 'vitest';
import {initialWorld,atomic,DAY,totalMass,sourceMass} from './state';
import {Q,exact} from './exact';
import {purchase} from './materials';
import {fillVessels} from './industry';
import {tankKey} from './content';
import {compileJourney,launch} from './transport';
import {advance} from './engine';
import {serialize,deserialize} from './persistence';

describe('purchased departure fuel and immutable cargo tanks',()=>{
  for(const [material,kg] of [['liquid-oxygen',43000],['methane',25000]] as const){
    it(`preserves the exact ${material} cargo variant while buying the launch shortfall`,()=>{
      const w=initialWorld(),mass=totalMass(w)-sourceMass(w);
      atomic(w,d=>purchase(d,'earth','cryo-vessel',Q));
      atomic(w,d=>fillVessels(d,'earth','cryo-vessel',material,exact(kg)));
      advance(w,6*DAY);
      const key=tankKey('cryo-vessel',material,exact(kg));
      const plan={origin:'earth',destination:'leo',craft:'starbarge',returnToOrigin:true,cargo:{[key]:Q},buyInputs:true};
      const before=serialize(w),quote=compileJourney(w,plan);
      expect(serialize(w)).toBe(before);
      expect(quote.quote.purchases[material]).toBe(exact(kg));
      atomic(w,d=>launch(d,plan));
      expect(w.flights[0].cargo).toEqual({[key]:Q});
      expect(w.inventories.earth[key]).toBeUndefined();
      advance(w,DAY);
      expect(w.inventories.leo[key]).toBe(Q);
      expect(Math.abs(totalMass(w)-sourceMass(w)-mass)/Math.max(1,mass)).toBeLessThan(2e-12);
      expect(()=>deserialize(serialize(w))).not.toThrow();
    });
  }
});

it('keeps cargo and craft wear unchanged when a late journey quote fails',()=>{
  const w=initialWorld();w.cash=0;const before=serialize(w);
  expect(()=>compileJourney(w,{origin:'earth',destination:'leo',craft:'starbarge',returnToOrigin:true,cargo:{},buyInputs:true})).toThrow('Earth launch service cost');
  expect(serialize(w)).toBe(before);
});

it('retains the older destination fleet age when later identical satellites arrive',()=>{
  const w=initialWorld(),mass=totalMass(w)-sourceMass(w);
  const plan={origin:'earth',destination:'leo',craft:'starbarge',returnToOrigin:true,cargo:{'question-satellite':Q},buyInputs:true};
  atomic(w,d=>purchase(d,'earth','question-satellite',Q));
  atomic(w,d=>launch(d,plan));
  advance(w,100*DAY);
  atomic(w,d=>purchase(d,'earth','question-satellite',Q));
  atomic(w,d=>launch(d,plan));
  advance(w,DAY);
  expect(w.wear.filter(c=>c.location==='leo'&&c.item==='question-satellite').map(c=>c.due).sort((a,b)=>a<b?-1:1)).toEqual([3650*DAY,3750*DAY]);
  let remaining=3650*DAY-w.time;while(remaining)remaining=advance(w,remaining);
  expect(w.inventories.leo['question-satellite']).toBe(Q);
  expect(w.inventories.leo['broken-question-satellite']).toBe(Q);
  expect(Math.abs(totalMass(w)-sourceMass(w)-mass)/Math.max(1,mass)).toBeLessThan(2e-12);
  expect(()=>deserialize(serialize(w))).not.toThrow();
});
