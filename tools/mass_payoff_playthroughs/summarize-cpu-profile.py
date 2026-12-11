"""Self-time CPU samples, grouped by source function. No timing instrumentation."""
import json,sys,collections
from pathlib import Path
p=Path(sys.argv[1]);profile=json.loads((p/'cpu-profile.json').read_text());nodes={n['id']:n for n in profile['nodes']};times=collections.Counter()
for node,dt in zip(profile['samples'],profile['timeDeltas']):
 f=nodes[node]['callFrame'];times[(f['functionName'] or '<anonymous>',f['url'].split('/')[-1])]+=dt
seconds=sum(times.values())/1e6
rows=[{'function':f,'file':u,'selfSeconds':t/1e6,'percent':100*t/sum(times.values())} for (f,u),t in times.most_common(30)]
(p/'profile-summary.json').write_text(json.dumps({'sampledSeconds':seconds,'note':'Sampling wall-time estimates; simultaneous campaigns and tests may affect timing. See isolated benchmark for wall time.', 'topSelfTime':rows},indent=2)+'\n')
print(json.dumps(rows[:12],indent=2))
