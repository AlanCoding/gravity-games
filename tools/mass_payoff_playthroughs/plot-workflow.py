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
axes[0].axhline(100000,color='#999',ls=':',label='Human-preparation threshold')
axes[0].set_ylabel('Working robot pool');axes[0].legend(loc='upper left',fontsize=8)
axes[1].step(x,[r['fabs'] for r in rows],where='post',color='#9364af',lw=2);axes[1].set_ylabel('Chip fabs')
axes[2].plot(x,[r['services'].get('electric-power',0)/1e6 for r in rows],color='#3b9278',lw=2);axes[2].set_ylabel('Spare power (MW)');axes[2].set_xlabel('Simulated years from normal start')
for ax in axes:
 ax.grid(alpha=.2); ax.axvline(28.008213552361397,color='#999',ls='--',lw=.8)
fig.suptitle('Planet B workflow investigation — growth, capital investment and spare power')
fig.savefig(root/'growth.png',dpi=150);fig.savefig(root/'growth.svg');plt.close(fig)
