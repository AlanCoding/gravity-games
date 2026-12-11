import {describe,it,expect} from 'vitest';
import '../runtime/register';
import {initialWorld,credit} from '../runtime/state';
import {newSchedule} from '../runtime/transport';
import {locationItem} from '../runtime/automation';
import {serialize} from '../runtime/persistence';
import {processList,automaticProcessList,routeList,localMissions,missionPanel} from './activity-lists';
describe('global activity lists',()=>{
 it('shows processes at different locations with their current statuses and cancellation',()=>{
  const w=initialWorld();for(const [id,location,status] of [['a','earth','running'],['b','mars','queued']] as const)w.batches.push({id,location,status,recipe:'build-robot',count:2,inputs:{},outputs:{},reserved:{},functions:{},start:0,finish:86400,paused:false,blocker:status==='queued'?'Missing steel':undefined});
  const html=processList(w);expect(html).toContain('<th scope="col">Location</th>');expect(html).toContain('data-open-site="earth"');expect(html).toContain('data-open-site="mars"');expect(html).toContain('In progress');expect(html).toContain('Missing steel');expect(html).toContain('data-cancel-batch="b"');expect(html).not.toContain('<select');expect(html).not.toContain('Work across');
 });
 it('lists only present automatic actors, shows waits, and does not change the world while rendering',()=>{
  const w=initialWorld();credit(w,'mars','refinery',1,true);const config=locationItem(w,'mars','refinery');config.processes=[{recipe:'electrolyze-alumina',enabled:true}];config.blockers['electrolyze-alumina']='Waiting for alumina';
  const before=serialize(w),html=automaticProcessList(w);expect(serialize(w)).toBe(before);expect(html).toContain('Waiting for alumina');expect(html).toContain('data-actor-location="mars"');expect(html).not.toContain('data-actor-location="saturn"');
 });
 it('lists origin and destination independently of any selected location',()=>{
  const w=initialWorld();newSchedule(w,{origin:'earth',destination:'leo',craft:'starbarge',returnToOrigin:true,cargo:{},buyInputs:true},[{item:'steel',priority:1}]);newSchedule(w,{origin:'mars-orbit',destination:'mars',craft:'frostfire',returnToOrigin:false,cargo:{},buyInputs:false},[{item:'robot',priority:1}]);
  const html=routeList(w);expect(html).toContain('<th scope="col">Origin</th>');expect(html).toContain('<th scope="col">Destination</th>');expect(html).toContain('data-open-site="earth"');expect(html).toContain('data-open-site="mars-orbit"');expect(html).not.toContain('data-field="location"');
 });
 it('shows only payoff missions with a local destination, package or flight',()=>{
  const w=initialWorld();expect(localMissions(w,'mars-orbit')).toEqual([]);expect(missionPanel(w,'mars-orbit')).toContain('No missions at this location.');expect(missionPanel(w,'mars-orbit')).not.toContain('Lunar');expect(localMissions(w,'earth')).toHaveLength(3);expect(missionPanel(w,'earth')).toContain('Reward: $');expect(missionPanel(w,'earth')).toContain('Deliver the supplied package');
  credit(w,'mars-orbit','nasa|nasa-lunar-orbiter',1,true);expect(localMissions(w,'mars-orbit').map(c=>c.id)).toEqual(['nasa-lunar-orbiter']);expect(missionPanel(w,'mars-orbit')).toContain('Plan package delivery');
 });
});

import {configureLocationIndustry,makeTarget} from '../runtime/targets';
it('shows direct Target work even when the actor has no private process requests',()=>{const w=initialWorld();configureLocationIndustry(w,'mars');w.locationPlans!.mars.targets=[makeTarget(w,'Build',{factory:1},{kind:'Maintain',scale:1})];credit(w,'mars','robot',1,true);expect(automaticProcessList(w)).toContain('build factory');});
