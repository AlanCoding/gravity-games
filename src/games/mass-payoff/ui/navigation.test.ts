import {describe,it,expect} from 'vitest';
import {initialWorld,credit} from '../runtime/state';
import {siteItems,cargoItems,localRecipes,systemFor,referenceLibrary} from './navigation';
import {locations} from '../data/catalog';
describe('play inventory and reference navigation',()=>{
 it('offers directly usable stationary factories as cargo without a commissioning variant',()=>{const w=initialWorld();credit(w,'mars','factory',1,true);expect(cargoItems(w,'mars')).toContain('factory');});
 it('hides natural deposits and absent items without hiding delivered equipment',()=>{
  const w=initialWorld();expect(siteItems(w,'mars')).toEqual([]);
  expect(siteItems(w,'mars',true).length).toBeGreaterThan(0);
  credit(w,'mars','robot',2,true);w.inventories.mars.steel=0;
  expect(siteItems(w,'mars')).toEqual(['robot']);
  expect(cargoItems(w,'mars')).toContain('robot');expect(cargoItems(w,'mars')).not.toContain('steel');
 });
 it('offers processes only after their actor is locally present',()=>{
  const w=initialWorld();expect(localRecipes(w,'mars')).toEqual([]);
  credit(w,'mars','robot',2,true);
  expect(localRecipes(w,'mars').length).toBeGreaterThan(0);
  expect(localRecipes(w,'mars').some(r=>r.actorItem==='chip-fab')).toBe(false);
 });
 it('keeps cislunar and Mars navigation separate',()=>{
  for(const id of ['earth','leo','llo','moon-pole'])expect(systemFor(id)).toBe('earth');
  for(const id of ['mars','mars-orbit','phobos'])expect(systemFor(id)).toBe('mars');
 });
 it('exposes authored deposits and dependency trees independently of play stock',()=>{
  const library=referenceLibrary('locations','','robot');
  for(const id of locations.find(l=>l.id==='mars')!.naturalItems)expect(library).toContain(`data-library-item="${id}"`);
  expect(referenceLibrary('items','','robot')).toContain('Build dependencies');
  expect(referenceLibrary('items','','robot')).toContain('build robot');
 });
});

import {flightMap} from './flight-map';
it('keeps Mars out of the cislunar chart and offers system drill-down on the solar chart',()=>{
 const w=initialWorld();const earth=flightMap(w,'earth',undefined,'earth');expect(earth).not.toContain('data-location="mars"');expect(earth).not.toContain('data-location="mars-orbit"');expect(earth).toContain('data-location="llo"');
 const solar=flightMap(w,'earth',undefined,'solar');expect(solar).toContain('data-system="delta-v:mars"');expect(solar).not.toContain('data-location="moon-pole"');
 expect(siteItems(w,'earth')).not.toContain('landfill-trash');expect(siteItems(w,'earth',true)).toContain('landfill-trash');
});
