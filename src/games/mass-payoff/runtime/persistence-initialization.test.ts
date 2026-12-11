import {it,expect,vi} from 'vitest';
it('loads online stock in a fresh module graph without first creating a world',async()=>{
 const {initialWorld}=await import('./state');
 const text=JSON.stringify(initialWorld());
 vi.resetModules();
 const {deserialize}=await import('./persistence');
 expect(deserialize(text).inventories.earth['launch-pad']).toBeGreaterThan(0);
});
