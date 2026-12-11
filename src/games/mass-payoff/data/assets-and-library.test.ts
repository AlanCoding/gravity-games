import {describe,it,expect} from 'vitest';
import {items,locations,recipes} from './catalog';
import {libraryConcepts,itemTier,inCatalogFilter,prototypeProgramPlans} from './library';
import {artBindings,assetBinding,sourceIds} from '../assets/plan';
import {renderSvg,assetUrl,svgSources} from '../assets/render';
import {itemProcesses,processHosts} from './process-index';
describe('shared production SVG catalog',()=>{
  it('covers every Item, location and concept exactly once with a real source',()=>{
    expect(new Set(artBindings.map(b=>`${b.entity}:${b.entityId}`)).size).toBe(artBindings.length);
    for(const [entity,ids] of [['item',Object.keys(items)],['location',locations.map(l=>l.id)],['concept',libraryConcepts.map(c=>c.id)]] as const){
      expect(artBindings.filter(b=>b.entity===entity).length).toBe(ids.length);
      for(const id of ids){const binding=assetBinding(entity,id);expect(sourceIds).toContain(binding.artworkId);expect(svgSources[binding.artworkId]).toContain('viewBox="0 0 128 128"');}
    }
    for(const binding of artBindings){const svg=renderSvg(binding);expect(svg).not.toMatch(/<script|<foreignObject|<image|https?:\/\/(?!www.w3.org)/);expect(new TextEncoder().encode(svg).length).toBeLessThan(2500);}
  });
  it('shares silhouettes but actually changes gas colors and retains a broken-state symbol',()=>{
    const nitrogen=assetBinding('item','nitrogen-gas'),oxygen=assetBinding('item','oxygen-gas');
    expect(nitrogen.artworkId).toBe(oxygen.artworkId);
    expect(renderSvg(nitrogen)).toContain(nitrogen.palette.primary);
    expect(renderSvg(oxygen)).toContain(oxygen.palette.primary);
    expect(assetUrl('item','nitrogen-gas')).not.toBe(assetUrl('item','oxygen-gas'));
    expect(assetBinding('item','broken-robot').artworkId).toBe(assetBinding('item','robot').artworkId);
    expect(assetBinding('item','broken-robot').overlays).toContain('broken');
    expect(assetUrl('item','broken-robot')).not.toBe(assetUrl('item','robot'));
    expect(assetUrl('item','person')).toBe(assetUrl('item','person-true-believer'));
  });
  it('distinguishes accounting places and gates hidden ending art at the runtime entry point',()=>{
    expect(assetBinding('location','earth-atmosphere').overlays).toContain('atmosphere');
    expect(assetUrl('location','earth')).not.toBe(assetUrl('location','earth-atmosphere'));
    expect(assetUrl('ending','42')).toBeNull();
    expect(assetUrl('ending','42',new Set(['42']))).toMatch(/^data:image\/svg\+xml/);
    expect(renderSvg(assetBinding('ending','42')).replace(/<[^>]*>/g,'')).not.toContain('42');
  });
});
describe('scope and physical process indexing',()=>{
  it('keeps scope nested and future concepts out of physical stock',()=>{
    for(const id of Object.keys(items)){const tier=itemTier(id);if(inCatalogFilter(tier,'beginner'))expect(inCatalogFilter(tier,'mvp')).toBe(true);expect(inCatalogFilter(tier,'library')).toBe(true);}
    expect(itemTier('starbarge')).toBe('beginner');expect(itemTier('scoop-diver')).toBe('mvp');
    expect(new Set(libraryConcepts.map(c=>c.id)).size).toBe(libraryConcepts.length);
    for(const c of libraryConcepts){expect(items[c.id]).toBeUndefined();expect(c.missing.length).toBeGreaterThan(0);}
    expect(libraryConcepts.find(c=>c.id==='nswr')!.tier).toBe('library');
  });
  it('attaches operations to actual Items, preserving flexible-function construction',()=>{
    expect(itemProcesses('refinery').some(p=>p.id==='extract-alumina')).toBe(true);
    expect(itemProcesses('robot-repair-factory').some(p=>p.id==='repair-robot')).toBe(true);
    expect(itemProcesses('person').some(p=>p.id==='support-person')).toBe(true);
    for(const process of recipes){for(const id of processHosts(process))expect(items[id]).toBeDefined();if(!processHosts(process).length)expect(process.uses.some(u=>u.kind==='require-function'&&u.function==='construction')).toBe(true);}
  });
  it('requires many physical NSWR prototypes and retains explicit missing test specifications',()=>{
    const plan=prototypeProgramPlans.nswr;
    expect(plan.stages.reduce((n,s)=>n+s.units,0)).toBe(16);
    for(let i=1;i<plan.stages.length;i++)expect(plan.stages[i].predecessor).toBe(plan.stages[i-1].id);
    expect(plan.missing).toContain('numerical test loads and duration');
    expect(plan.status).toBe('design-outline');
  });
});
