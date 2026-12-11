import {it,expect} from 'vitest';
import './register';
import {initialWorld,atomic,transferAtomic,credit} from './state';
import {clone} from './exact';
import {fillVessels} from './industry';
import {launch} from './transport';
it('matches full transactions for a tank fill and a departure',()=>{
 const a=initialWorld();credit(a,'earth','cryo-vessel',2,true);const b=clone(a);
 atomic(a,d=>fillVessels(d,'earth','cryo-vessel','methane',1000));
 transferAtomic(b,d=>fillVessels(d,'earth','cryo-vessel','methane',1000),'earth');
 expect(b).toEqual(a);
 const plan={origin:'earth',destination:'leo',craft:'starbarge',cargo:{},returnToOrigin:true,buyInputs:true};
 atomic(a,d=>launch(d,plan));transferAtomic(b,d=>launch(d,plan),'earth');expect(b).toEqual(a);
});
it('rolls back inventory, ages and appended work after a failed transfer',()=>{
 const w=initialWorld(),before=clone(w);
 expect(()=>transferAtomic(w,d=>{d.inventories.earth.steel=0;d.wear[0].quantity=0;d.cash=0;d.nextId++;d.logs.push({time:0,text:'discard'});throw new Error('failure');})).toThrow('failure');
 expect(w).toEqual(before);
});

it('scoped age transactions isolate local maintenance credits and retain remote ages',()=>{
 const w=initialWorld();credit(w,'leo','ai-satellite',2,true);const local=w.wear.find(c=>c.location==='earth')!;local.maintenanceCredits={repair:123};const remote=w.wear.find(c=>c.location==='leo')!,before=clone(w);
 expect(()=>transferAtomic(w,d=>{const c=d.wear.find(c=>c.location==='earth')!;c.quantity=0;c.maintenanceCredits!.repair=0;throw new Error('failure');},'earth')).toThrow('failure');expect(w).toEqual(before);
 transferAtomic(w,d=>{d.wear.find(c=>c.location==='earth')!.quantity-=1;},'earth');expect(w.wear.find(c=>c.location==='leo')).toBe(remote);expect(w.wear.find(c=>c.location==='leo')).toEqual(before.wear.find(c=>c.location==='leo'));
});
