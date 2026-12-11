import {it,expect} from 'vitest';
import './register';
import {initialWorld} from './state';
import {saveWorld,loadWorld,serialize,type SnapshotStore} from './persistence';
it('round-trips a current world above the old 2 MB loader limit through snapshot storage',async()=>{
 let payload:string|null=null;const store:SnapshotStore={readSave:async()=>payload,writeSave:async p=>{payload=p;}};
 const w=initialWorld();w.logs=[{time:0,text:'a'.repeat(2100000)}];
 const info=await saveWorld(w,store);expect(info.chunks).toBe(0);expect(serialize((await loadWorld(store)).world)).toBe(serialize(w));
});
it('reports a failed snapshot write without discarding the prior saved world',async()=>{
 let payload:string|null=null,fail=false;const store:SnapshotStore={readSave:async()=>payload,writeSave:async p=>{if(fail)throw new Error('quota');payload=p;}};
 const w=initialWorld();await saveWorld(w,store);const before=serialize(w);w.cash=123;fail=true;
 await expect(saveWorld(w,store)).rejects.toThrow('quota');expect(serialize((await loadWorld(store)).world)).toBe(before);
});
