"""Compact report figure from the ordinary campaign observations."""
import json, sys
from pathlib import Path
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
root=Path(sys.argv[1]); rows=json.loads((root/'growth.json').read_text())
x=[r['year'] for r in rows]
fig,axes=plt.subplots(3,1,figsize=(9,8),sharex=True,constrained_layout=True)
axes[0].plot(x,[r['robots'] for r in rows],color='#4c83c5',lw=2)
threshold=max((t.get('condition',{}).get('amounts',{}).get('robot',0) for t in rows[-1].get('locationTargets',[]) if t.get('mode',{}).get('kind')=='Gate'),default=100000)
axes[0].axhline(threshold,color='#999',ls=':',label='Current human-preparation threshold')
axes[0].set_ylabel('Working robot pool');axes[0].legend(loc='upper left',fontsize=8)
axes[1].step(x,[r['fabs'] for r in rows],where='post',color='#9364af',lw=2);axes[1].set_ylabel('Chip fabs')
axes[2].plot(x,[r['services'].get('electric-power',0)/1e6 for r in rows],color='#3b9278',lw=2);axes[2].set_ylabel('Spare power (MW)');axes[2].set_xlabel('Simulated years from normal start')
elapsed=0
edits=[]
for row in json.loads((root/'commands.json').read_text()):
 command=row['command']
 if command['kind']=='advance': elapsed+=command['seconds']/(365.25*86400)
 elif elapsed: edits.append(elapsed)
for ax in axes:
 ax.grid(alpha=.2)
 for year in edits: ax.axvline(year,color='#999',ls='--',lw=.8)
 if (root/'model-revisions.json').exists():
  for revision in json.loads((root/'model-revisions.json').read_text()):ax.axvline(revision['year'],color='#9364af',ls=':',lw=1)
fig.suptitle('Planet B workflow investigation — growth, capital investment and spare power')
fig.savefig(root/'growth.png',dpi=150);fig.savefig(root/'growth.svg');plt.close(fig)

# Physical inventories include automatic reservations and contained fluids.
fig,axes=plt.subplots(3,1,figsize=(9,8),sharex=True,constrained_layout=True)
for ax,fields in zip(axes,[['steel','aluminum-metal','native-copper'],['electronics','polymer'],['methane','liquid-oxygen']]):
 for field in fields:
  ax.plot(x,[r.get('materials',{}).get(field,0)/1000 for r in rows],label=field.replace('-',' '))
 ax.set_yscale('symlog',linthresh=1);ax.set_ylabel('Tonnes');ax.grid(alpha=.2);ax.legend(loc='upper left',fontsize=8)
 for year in edits: ax.axvline(year,color='#999',ls='--',lw=.8)
 if (root/'model-revisions.json').exists():
  for revision in json.loads((root/'model-revisions.json').read_text()):ax.axvline(revision['year'],color='#9364af',ls=':',lw=1)
axes[-1].set_xlabel('Simulated years from normal start')
fig.suptitle('Mars physical inventory — includes reserved inputs and contained fluids\nLogarithmic scale above one tonne')
fig.savefig(root/'materials.png',dpi=150);fig.savefig(root/'materials.svg');plt.close(fig)

# Optional monthly observations from a resumed human-support investigation.
if (root/'support-progress.json').exists():
 support=json.loads((root/'support-progress.json').read_text())
 state=json.loads((root/'save.json').read_text())
 target=next(t for t in state['locationPlans']['mars']['targets'] if t.get('support'))
 scale=target['mode']['scale']
 fig,axes=plt.subplots(3,1,figsize=(9,8),sharex=True,constrained_layout=True)
 sx=[r['year'] for r in support]
 growth=[r for r in rows if r['year']>=sx[0]]
 axes[0].plot([r['year'] for r in growth],[r['robots']/1000 for r in growth],color='#4c83c5')
 axes[0].set_ylabel('Robots (thousands)')
 for ax,fields in zip(axes[1:],[['online-minimal-habitat','civil-services-complex'],['online-solar-array','online-service-robot','refinery']]):
  for field in fields:
   goal=target['composition'][field]*scale
   ax.plot(sx,[r['mars'].get(field,0)/goal*100 for r in support],label=field.replace('online-','').replace('-',' '))
  ax.axhline(100,color='#999',ls=':');ax.set_ylabel('% of support target');ax.legend(fontsize=8)
 for ax in axes:
  ax.grid(alpha=.2)
  if target.get('workflow',{}).get('activatedAt'):
   ax.axvline(target['workflow']['activatedAt']/31557600,color='#999',ls='--')
 axes[-1].set_xlabel('Simulated years from normal start')
 fig.suptitle('Human-support continuation — installed stock, not certified population\nDashed line: 500,000-robot preparation gate')
 fig.savefig(root/'support.png',dpi=150);fig.savefig(root/'support.svg');plt.close(fig)
