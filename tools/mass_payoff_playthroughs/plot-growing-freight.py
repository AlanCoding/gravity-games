"""Charts from recorded samples; no simulation or interpolation of missing events.
Run with an environment containing matplotlib (no other plotting dependencies).
"""
import json, sys
from pathlib import Path
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
root=Path(sys.argv[1]); control=Path(sys.argv[2])
a=json.loads((root/'series.json').read_text()); b=json.loads((control/'series.json').read_text())
b=[r for r in b if r['year']<=a[-1]['year']+1e-9]
plt.rcParams.update({'font.size':10,'axes.spines.top':False,'axes.spines.right':False,'figure.facecolor':'white','axes.grid':True,'grid.alpha':.18})
x=[r['year'] for r in a]; xb=[r['year'] for r in b]
fig,ax=plt.subplots(1,2,figsize=(12,4.5),layout='constrained')
ax[0].plot(x,[r['robots'] for r in a],label='Growing freight',color='#146c94',lw=2)
ax[0].plot(xb,[r['robots'] for r in b],label='Unchanged control',color='#b56b35',lw=2)
ax[0].plot(x,[r['freeRobots'] for r in a],label='Growing freight: free robots',color='#146c94',ls=':',alpha=.8)
ax[0].set(ylabel='Robots',title='Mars workforce');ax[0].legend()
for field,label,color in [('factories','Factories','#146c94'),('refineries','Refineries','#a35920'),('fabs','Chip fabs','#497a42')]:
 ax[1].plot(x,[r[field] for r in a],label=label,color=color,lw=2)
ax[1].set(yscale='symlog',ylabel='Installed units (symlog)',title='Growing freight: production equipment');ax[1].legend()
for z in ax:z.set_xlabel('Game year')
fig.suptitle('Same year-10 checkpoint; Mars production composition unchanged')
fig.savefig(root/'growth.png',dpi=170);fig.savefig(root/'growth.svg');plt.close(fig)
fig,ax=plt.subplots(1,2,figsize=(12,4.5),layout='constrained')
for z,stock,factor,spare,title in [(ax[0],'solarKg',200*.3/1.524**2/1e6,'powerSpareMW','Electric power'),(ax[1],'radiatorKg',200/1e6,'coolingSpareMW','Heat rejection')]:
 z.plot(x,[r[stock]*factor for r in a],label='Installed capacity',color='#527c49',lw=2)
 z.plot(x,[r[spare] for r in a],label='Available after current claims',color='#146c94',lw=2)
 z.plot(xb,[r[spare] for r in b],label='Control: available',color='#b56b35',ls='--')
 z.set(xlabel='Game year',ylabel='MW',title=title);z.legend()
fig.suptitle('Mars services — monthly samples, not daily minima')
fig.savefig(root/'services.png',dpi=170);fig.savefig(root/'services.svg');plt.close(fig)
fig,ax=plt.subplots(3,2,figsize=(12,10),layout='constrained')
for z,(item,label) in zip(ax.flat,[('electronics','Electronics'),('native-copper','Copper'),('aluminum-metal','Aluminum'),('polymer','Polymer'),('steel','Steel'),('methane','Methane')]):
 z.plot(x,[r['stock'][item]/1000 for r in a],label='Growing freight',color='#146c94',lw=2)
 z.plot(xb,[r['stock'][item]/1000 for r in b],label='Unchanged control',color='#b56b35',ls='--')
 z.set(xlabel='Game year',ylabel='Tonnes',title=label);z.set_ylim(bottom=0)
ax.flat[0].legend();fig.suptitle('Mars inventory on hand — excludes material committed to production')
fig.savefig(root/'inventories.png',dpi=170);fig.savefig(root/'inventories.svg');plt.close(fig)
