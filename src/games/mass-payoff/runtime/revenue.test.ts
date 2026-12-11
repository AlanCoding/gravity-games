import {describe,it,expect} from 'vitest';
import {initialWorld,credit,DAY} from './state';
import {advance,commercialIncome} from './engine';
import {serialize,deserialize} from './persistence';
import {satelliteModel} from './content';
describe('scalable orbital businesses',()=>{
 it('scales both independent businesses beyond the former shared cap',()=>{
  const w=initialWorld();credit(w,'leo','ai-satellite',10000,true);credit(w,'heo','internet-satellite',10000,true);
  const income=commercialIncome(w),cash=w.cash!;expect(income.dailyUsd).toBe(10000*(satelliteModel.aiUsdPerDay+satelliteModel.internetUsdPerDay));
  advance(w,DAY);expect(w.cash!-cash).toBeCloseTo(income.dailyUsd,2);
  credit(w,'leo','ai-satellite',10000,true);expect(commercialIncome(w).aiDailyUsd).toBe(20000*satelliteModel.aiUsdPerDay);expect(commercialIncome(w).internetDailyUsd).toBe(20e6);
 });
 it('does not pay for stored, broken, scientific or out-of-region assets',()=>{
  const w=initialWorld();for(const [loc,id] of [['earth','ai-satellite'],['mars','internet-satellite'],['leo','broken-ai-satellite'],['leo','question-satellite']])credit(w,loc,id,1,true);
  expect(commercialIncome(w).dailyUsd).toBe(0);const cash=w.cash;advance(w,DAY);expect(w.cash).toBe(cash);
 });
 it('stops revenue at actual failure and matches chunked reload continuation',()=>{
  const w=initialWorld();credit(w,'leo','ai-satellite',2,true);for(const age of w.wear)if(age.location==='leo')age.due=DAY/2;
  const copy=deserialize(serialize(w)),cash=w.cash!;advance(w,DAY);advance(copy,DAY/4);const loaded=deserialize(serialize(copy));advance(loaded,DAY*3/4);
  expect(w.cash!-cash).toBeCloseTo(satelliteModel.aiUsdPerDay,2);expect(serialize(loaded)).toBe(serialize(w));expect(commercialIncome(w).dailyUsd).toBe(0);
 });
 it('has no monetary receipts after retirement',()=>{const w=initialWorld();credit(w,'leo','ai-satellite',100,true);w.cash=null;expect(commercialIncome(w).dailyUsd).toBe(0);});
});
