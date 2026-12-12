"""Plot accepted quarterly lunar campaign samples; no simulated extrapolation."""
import json
import sys
from pathlib import Path
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt

root=Path(sys.argv[1])
samples=json.loads((root/'samples.json').read_text())
x=[s['year'] for s in samples]
fig,axes=plt.subplots(2,2,figsize=(12,8),constrained_layout=True)
for key,label in [('robot','Working robots'),('factory','Factories'),('refinery','Refineries')]:
    axes[0,0].plot(x,[s['inventory'].get(key,0) for s in samples],label=label)
axes[0,0].set(title='Lunar industrial inventory',ylabel='Whole items',yscale='symlog')
for key,label in [('online-lunar-solar-array','Installed lunar arrays'),('lunar-solar-array','Stored lunar arrays')]:
    axes[0,1].plot(x,[s['inventory'].get(key,0)/1e3 for s in samples],label=label)
axes[0,1].set(title='Locally manufactured solar arrays',ylabel='Tonnes')
for key,label in [('electric-power','Available power'),('heat-rejection','Available cooling')]:
    axes[1,0].plot(x,[s['services'].get(key,0)/1e6 for s in samples],label=label)
axes[1,0].set(title='Capacity after running processes',ylabel='MW')
for key,label in [('electronics','Electronics'),('aluminum-metal','Aluminum'),('polymer','Polymer'),('native-copper','Copper')]:
    axes[1,1].plot(x,[s['inventory'].get(key,0)/1e3 for s in samples],label=label)
axes[1,1].set(title='Lunar material inventories',ylabel='Tonnes')
for ax in axes.flat:
    ax.set_xlabel('Years from normal start')
    ax.grid(alpha=.2)
    ax.legend(fontsize=8)
fig.suptitle('Lunar glassworks · normal-start campaign',fontsize=16)
fig.savefig(root/'growth.png',dpi=150)
