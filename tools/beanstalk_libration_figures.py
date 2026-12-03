#!/usr/bin/env python3
"""Figures for the isolated release/replacement theory, not the long-run simulation."""
import json,math
from pathlib import Path
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from beanstalk_long_report import thin

ROOT=Path(__file__).resolve().parents[1]/'planning/beanstalk-conductor/sustainability'
r=json.loads((ROOT/'output/libration-cycle.json').read_text())
OUT=ROOT/'figures'
BLUE='#176b91';GOLD='#ba641b';INK='#193448';GRAY='#657984'
plt.rcParams.update({'font.size':18,'svg.fonttype':'none'})
def save(fig,name,description):
    fig.savefig(OUT/f'{name}.svg',metadata={'Description':description})
    p=OUT/f'{name}.svg';p.write_text('\n'.join(l.rstrip() for l in p.read_text().splitlines())+'\n')
    fig.savefig(OUT/f'{name}.png',dpi=160)
    plt.close(fig)

ex=r['examples'][1]
last=max((h for h in ex['history'] if h['segment']=='restored'),key=lambda h:abs(h['tilt']))
fig,axes=plt.subplots(1,3,figsize=(12,6.8))
fig.subplots_adjust(top=.76,bottom=.22,left=.05,right=.95,wspace=.22)
fig.suptitle('Restoring mass does not reset the motion',fontsize=29,color=INK,y=.98)
for i,(ax,title,angle) in enumerate(zip(axes,['Release','Replace','Later'],[0,ex['after']['tilt'],last['tilt']])):
    ax.set(xlim=(-1,1),ylim=(-1.2,1.2),aspect='equal');ax.axis('off')
    ax.set_title(title,fontsize=26,color=INK)
    ax.plot([0,0],[-1.1,1.1],ls='--',color=GRAY,lw=1.5)
    shown=6*angle;dx=-math.sin(shown)*.85;dy=math.cos(shown)*.85
    ax.plot([-dx,dx],[-dy,dy],color=BLUE,lw=5)
    ax.scatter([-dx,dx],[-dy,dy],s=140,color=BLUE)
    ax.scatter([dx],[dy],s=100,marker='s',color=GOLD)
    if i==0:ax.annotate('',xy=(dx+.7,dy),xytext=(dx+.15,dy),arrowprops=dict(arrowstyle='->',color=GOLD,lw=2))
    ax.text(0,-1.2,f'{abs(math.degrees(angle)):.2f}°',ha='center',va='top',fontsize=25,color=INK)
fig.text(.5,.12,'Same mass again. Angle and angular rate remain.',ha='center',fontsize=21,color=INK)
fig.text(.5,.045,'120 t payload / 1,200 t dry barbell • stage 3 • angles drawn 6× larger',ha='center',fontsize=16,color=GRAY)
save(fig,'replacement-cycle','Local radial frames from an isolated outer-end release and co-moving replacement at half an actual revolution. Tilts are actual values for m/M=0.1; drawn angles are magnified sixfold. Later sample is the following-orbit peak, not a long-run result.')

fig,ax=plt.subplots(figsize=(12,6.5))
fig.subplots_adjust(top=.84,bottom=.18,left=.12,right=.96)
for ex,color in zip(r['examples'],[BLUE,GOLD]):
    # Normalize by each replacement time to put the same physical event at x=1.
    points=thin([(p['time']/ex['catchTime'],math.degrees(p['tilt'])) for p in ex['history']],480)
    ax.plot([p[0] for p in points],[p[1] for p in points],color=color,lw=2,label=f"{ex['payloadTons']:.0f} t payload")
ax.axvline(1,color=GRAY,ls='--');ax.axhline(0,color=GRAY,lw=1)
ax.text(1.04,2.55,'Mass restored',color=GRAY,fontsize=19)
ax.set(xlabel='Time / release-to-replacement interval',ylabel='Radial tilt (degrees)',title='The largest swing comes after replacement')
ax.legend(fontsize=19,loc='upper left');ax.grid(alpha=.2)
save(fig,'replacement-response','Nonlinear endpoint-force integration of isolated stage-3 release/replacement cycles for 12 and 120 ton payloads. Equal co-moving outer-end mass returns at actual half-revolution. Signed tilt continues after replacement; no repeated cargo operations.')

fig,ax=plt.subplots(figsize=(12,6.5));fig.subplots_adjust(top=.83,bottom=.18,left=.12,right=.96)
rows=r['rows'];ax.plot([v['limitDegrees'] for v in rows],[v['optimisticEarthDays'] for v in rows],'-o',color=BLUE,lw=2)
ax.set(xscale='log',yscale='log',xlabel='Allowed peak tilt (degrees)',ylabel='Mass payoff (Earth days)',title='Angular limit and payoff')
actual=next(ex for ex in r['examples'] if ex['epsilon']==.01)
actual_angle=math.degrees(max(actual['maxBefore'],actual['maxAfter']))
actual_days=300*r['B']*r['earthTime']/86400
ax.scatter([actual_angle],[actual_days],s=90,color=GOLD,zorder=5)
ax.annotate('12 t: 144 days',xy=(actual_angle,actual_days),xytext=(.65,155),fontsize=17,color=GOLD,arrowprops=dict(arrowstyle='-',color=GOLD))
ax.set_xticks([.25,.5,1,2,5,10],['0.25','0.5','1','2','5','10']);ax.set_yticks([4,10,20,50,100,200],['4','10','20','50','100','200']);ax.grid(alpha=.25,which='both')
fig.text(.5,.035,'One isolated cycle + nominal flight capacity. Not a sustainable-operation guarantee.',ha='center',fontsize=16,color=GRAY)
save(fig,'angular-payoff','Conditional envelope combining one-cycle angular limits across all three tether geometries with nominal stage-3 reservation time. Whole-payload journey count is rounded up. Larger-angle cases are nonlinear checks, not validated full-ladder schedules.')
print(OUT)
