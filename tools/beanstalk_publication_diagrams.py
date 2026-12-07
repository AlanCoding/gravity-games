#!/usr/bin/env python3
"""Draw conceptual publication figures (SVG and PNG), not simulation output.
Run with Matplotlib installed: python tools/beanstalk_publication_diagrams.py
"""
from pathlib import Path
import math
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.patches import Circle, FancyBboxPatch

OUT = Path(__file__).resolve().parents[1] / 'planning/beanstalk-conductor/sustainability/figures'
OUT.mkdir(exist_ok=True)
INK='#193448'; BLUE='#176b91'; GOLD='#ba641b'; GRAY='#657984'; PALE='#edf3f6'
plt.rcParams.update({'font.family':'DejaVu Sans', 'font.size':12, 'svg.fonttype':'none'})

def canvas(title, subtitle, height=5.4):
    fig,ax=plt.subplots(figsize=(12,height))
    fig.patch.set_facecolor('white'); ax.set(xlim=(0,12),ylim=(0,height)); ax.axis('off')
    fig.subplots_adjust(left=.025,right=.975,bottom=.04,top=.97)
    ax.text(.15,height-.35,title,fontsize=21,weight='bold',color=INK)
    ax.text(.15,height-.73,subtitle,fontsize=11,color=GRAY)
    return fig,ax

def txt(ax,x,y,s,size=12,color=INK,ha='center',**kw):
    ax.text(x,y,s,fontsize=size,color=color,ha=ha,va='center',**kw)

def arrow(ax,a,b,color=BLUE,style='-',lw=2):
    ax.annotate('',xy=b,xytext=a,arrowprops=dict(arrowstyle='->',color=color,lw=lw,linestyle=style))

def bar(ax,x,y,L=1.4,angle=0,color=INK,alpha=1):
    dx=L/2*math.sin(angle);dy=L/2*math.cos(angle)
    ax.plot([x-dx,x+dx],[y-dy,y+dy],color=color,lw=4,alpha=alpha)
    ax.scatter([x-dx,x+dx],[y-dy,y+dy],s=140,color=color,alpha=alpha,zorder=3)
    return (x-dx,y-dy),(x+dx,y+dy)

def box(ax,x,y,w,h):
    ax.add_patch(FancyBboxPatch((x,y),w,h,boxstyle='round,pad=0.08',fc=PALE,ec='none'))

def save(fig,name,description):
    for ax in fig.axes:
        for text in ax.texts:
            if getattr(text, 'arrow_patch', None) is not None and text.get_text():
                text.set_bbox(dict(facecolor='white', edgecolor='none', alpha=.94, pad=2))
    from matplotlib.text import Text
    for text in fig.findobj(Text):
        if text.get_text():
            text.set_fontsize(min(36, 2 * text.get_fontsize()))
    fig.savefig(OUT/f'{name}.svg',metadata={'Title':name.replace('-',' '),'Description':description},facecolor='white')
    svg = OUT/f'{name}.svg'
    svg.write_text('\n'.join(line.rstrip() for line in svg.read_text().splitlines()) + '\n')
    fig.savefig(OUT/f'{name}.png',dpi=160,facecolor='white')
    plt.close(fig)

# An enlarged but calibrated two-stage example, distinct from the study preset.
# Units cancel: mu=1, first CM radius=1, first length=.2.
MU=1.; RI=.9; RO=1.1
W1=math.sqrt((RI**-2+RO**-2)/(RI+RO))
q=W1**2*RO**3
RA=RO*q/(2-q)
W2=W1*RO**2/RA**2
lo=RA;hi=RA*3
for _ in range(80):
    mid=(lo+hi)/2
    w=math.sqrt((RA**-2+mid**-2)/(RA+mid))
    if w>W2:lo=mid
    else:hi=mid
R2O=(lo+hi)/2;R2=(RA+R2O)/2
A=(RO+RA)/2;E=(RA-RO)/(RA+RO)
FLIGHT=math.pi*math.sqrt(A**3)
# Check the figure's claimed ideal transfer independently of the drawing.
H=math.sqrt(2*RO*RA/(RO+RA))
assert abs(W1*RO-H/RO)<1e-12
assert abs(W2*RA-H/RA)<1e-12
assert abs(math.sqrt((RA**-2+R2O**-2)/(RA+R2O))-W2)<1e-12
GREEN='#357b62'

def orbital_axes(ax):
    extent=R2O*1.17
    ax.set(xlim=(-extent,extent),ylim=(-extent,extent));ax.set_aspect('equal');ax.axis('off')
    for r,c in [(1,BLUE),(R2,GREEN)]:ax.add_patch(Circle((0,0),r,fill=False,ec=c,lw=1.5,alpha=.6))
    ax.add_patch(Circle((0,0),.38,fc=INK));txt(ax,0,-.57,'Planet',10,color=INK)

def radial_bar(ax,inner,outer,phase,color,alpha=1):
    c=math.cos(phase);s=math.sin(phase)
    ax.plot([inner*c,outer*c],[inner*s,outer*s],color=color,lw=5,alpha=alpha,solid_capstyle='round')
    ax.scatter([inner*c,outer*c],[inner*s,outer*s],s=75,color=color,alpha=alpha,zorder=5)
    ax.scatter([(inner+outer)/2*c],[(inner+outer)/2*s],s=16,color='white',zorder=6)

def transfer(ax):
    for begin,end,alpha,lw in [(0,math.pi,1,2.8),(math.pi,2*math.pi,.25,1.2)]:
        ts=[begin+(end-begin)*i/160 for i in range(161)]
        xy=[(A*(1-E*E)/(1+E*math.cos(t))*math.cos(t),A*(1-E*E)/(1+E*math.cos(t))*math.sin(t)) for t in ts]
        ax.plot([p[0] for p in xy],[p[1] for p in xy],color=GOLD,ls=':',lw=lw,alpha=alpha)
    t=math.pi/2;r=A*(1-E*E)
    arrow(ax,(.09,r-.03),(-.17,r+.07),GOLD,lw=2)

def orbital_figure(title,subtitle):
    fig,axes=plt.subplots(1,2,figsize=(13,8.1))
    fig.subplots_adjust(left=.035,right=.965,top=.73,bottom=.23,wspace=.24)
    fig.suptitle(title,y=.97,fontsize=23,color=INK,weight='bold')
    fig.text(.5,.86,subtitle,ha='center',fontsize=12,color=GRAY)
    return fig,axes

fig,axes=orbital_figure('An ideal handoff',
    '')
for ax in axes:orbital_axes(ax);transfer(ax)
radial_bar(axes[0],RI,RO,0,BLUE)
radial_bar(axes[0],RA,R2O,math.pi-W2*FLIGHT,GREEN)
radial_bar(axes[1],RI,RO,W1*FLIGHT,BLUE)
radial_bar(axes[1],RA,R2O,math.pi,GREEN)
for ax,x in [(axes[0],RO),(axes[1],-RA)]:ax.scatter([x],[0],s=65,marker='o',color=GOLD,zorder=7)
axes[0].set_title('1  Release',fontsize=15,color=BLUE,pad=12)
axes[1].set_title('2  Catch',fontsize=15,color=GREEN,pad=12)
axes[0].annotate('No push needed',xy=(RO,0),xytext=(RO+.25,-1.15),fontsize=11,color=INK,arrowprops=dict(arrowstyle='-',color=GRAY))
axes[1].annotate('No impact',xy=(-RA,0),xytext=(-RA+.4,-1.65),fontsize=11,color=INK,arrowprops=dict(arrowstyle='-',color=GRAY))
# Insets use a common local radial frame, independently of orbital phase:
# left is inward and right is outward. Gravity acts even in the free state.
fig.set_size_inches(13,10)
fig.subplots_adjust(top=.80,bottom=.42)
for x,color,releasing in [(.055,BLUE,True),(.545,GREEN,False)]:
    fig.text(x,.355,'Payload velocity: same as tether tip',fontsize=8.5,color=INK)
    fig.text(x,.295,'Payload acceleration:',fontsize=8.5,color=INK)
    for y,attached,label in [(.215,releasing,'Before'),(.12,not releasing,'After')]:
        px=x+.205
        fig.text(x,y,label,fontsize=8.5,color=INK,va='center')
        axes[0].plot([px],[y],marker='o',markersize=10,color=GOLD,
                     transform=fig.transFigure,clip_on=False,zorder=10)
        if attached:
            direction=-1 if releasing else 1
            axes[0].annotate('',xy=(px+direction*.055,y),xytext=(px,y),
                xycoords=fig.transFigure,textcoords=fig.transFigure,
                arrowprops=dict(arrowstyle='->',lw=3,color=color))
        fig.text(x+.285,y,('Inward' if releasing else 'Outward') if attached else 'Zero',
                 fontsize=8.5,color=color if attached else GOLD,va='center')
# Embed glyphs in this SVG so a browser cannot substitute a serif font.
from matplotlib.text import Text
for text in fig.findobj(Text):
    text.set_fontfamily('Montserrat')
with matplotlib.rc_context({'svg.fonttype':'path'}):
    save(fig,'ideal-handoff','Calibrated ideal two-tether transfer. Position and velocity match at each encounter. Stacked before/after insets use a common local radial frame: left is inward, right is outward, regardless of orbital phase. Dots denote cargo. Tether-provided acceleration changes from inward to zero at release, and from zero to outward at catch. Gravity acts throughout free flight; zero denotes no tether force, not zero total gravitational acceleration.')

# Close-ups in a common local frame: radial is horizontal, tangent is up.
# Illustrative velocity differences, not a solved single transfer trajectory.
fig,axes=plt.subplots(1,2,figsize=(13,8.5))
fig.subplots_adjust(left=.035,right=.965,top=.79,bottom=.29,wspace=.20)
fig.suptitle('When velocities do not match',y=.96,fontsize=23,color=INK,weight='bold')
for ax,color,releasing in [(axes[0],BLUE,True),(axes[1],GREEN,False)]:
    ax.set(xlim=(-2.1,2.5),ylim=(-1,3.1),aspect='equal');ax.axis('off')
    ax.set_title('1  Release: add a push' if releasing else '2  Capture: absorb the mismatch',
                 fontsize=11,color=color,pad=24)
    ax.add_patch(Circle((-1.65,0),.33,fc=INK))
    txt(ax,-1.65,-.58,'Planet',8.5)
    endpoints=(-.55,.4) if releasing else (.4,1.35)
    # The dotted circular reference follows the barbell center, not its cargo tip.
    center_x=sum(endpoints)/2
    orbit_diameter=2*(center_x+1.65)
    ax.add_patch(matplotlib.patches.Arc((-1.65,0),orbit_diameter,orbit_diameter,
                                       theta1=-23,theta2=65,color=GRAY,alpha=.4,lw=1.4,ls=':'))
    ax.plot(endpoints,[0,0],color=color,lw=5,solid_capstyle='round')
    ax.scatter(endpoints,[0,0],color=color,s=100,zorder=5)
    ax.scatter([center_x],[0],s=22,color='white',zorder=6)
    ax.scatter([.4],[0],s=85,color=GOLD,zorder=6)
    # Slight lateral separation makes two velocities at the same endpoint legible.
    tip_height=2.45*(10/11 if releasing else 8/10)
    arrow(ax,(.32,0),(.32,tip_height),color,lw=3)
    arrow(ax,(.48,0),(.48,2.45),GOLD,lw=3)
    txt(ax,-.08,tip_height,'Tip',8.5,color=color,ha='right')
    txt(ax,.73,2.55,'Cargo',8.5,color=GOLD,ha='left')
    ax.plot([.65,1.55],[tip_height,tip_height],color=GRAY,lw=1,ls=':')
    ax.plot([.65,1.55],[2.45,2.45],color=GRAY,lw=1,ls=':')
    ax.annotate('',xy=(1.55,2.45),xytext=(1.55,tip_height),
                arrowprops=dict(arrowstyle='<->',color=INK,lw=2))
    txt(ax,1.75,(tip_height+2.45)/2,'Δv',10,ha='left')
    txt(ax,.4,-.58,'Cargo at tether tip',8.5)
for x,lines in [(.055,['Tip: 10 m/s → cargo: 11 m/s','Release Δv: 1 m/s','Push can speed up or slow down.']),
                (.545,['Cargo: 10 m/s · tip: 8 m/s','Capture Δv: 2 m/s','Measured just before attachment.'])]:
    for y,line in zip([.225,.16,.095],lines):
        fig.text(x,y,line,fontsize=8.5,color=INK)
for text in fig.findobj(Text):text.set_fontfamily('Montserrat')
with matplotlib.rc_context({'svg.fonttype':'path'}):
    save(fig,'nonideal-delta-v','Two independent schematic encounters in a common local radial frame. Arrows show tangential velocities, with their difference marked delta-v. Release adds a signed tangential correction to the departing cargo velocity. Capture records the magnitude of the incoming cargo velocity minus the receiving tip velocity immediately before attachment. Example speeds are illustrative; the two panels are not one solved trajectory. Capture changes the tether motion as momentum is shared.')

fig,axes=orbital_figure('Release changes the orbit',
    'Barbell movement after release of payload')
for ax in axes:
    ax.set(xlim=(-1.45,1.55),ylim=(-1.35,1.35));ax.set_aspect('equal');ax.axis('off')
    ax.add_patch(Circle((0,0),1,fill=False,ec=BLUE,lw=1.8,ls='--'))
    ax.add_patch(Circle((0,0),.25,fc=INK));txt(ax,0,-.57,'Planet',10,color=INK)
axes[0].set_title('1  Before',fontsize=15,color=BLUE,pad=12)
axes[1].set_title('2  After',fontsize=15,color=GOLD,pad=12)
for label in list(axes[1].texts):
    if label.get_text() == 'Planet': label.remove()
for ax in axes:
    radial_bar(ax,.88,1.12,0,BLUE)
    ax.scatter([1.12],[0],s=90,marker='s',color=GOLD,zorder=7)
arrow(axes[0],(1.12,.06),(1.12,.47),GOLD)
axes[0].annotate('Cargo',xy=(1.12,0),xytext=(.5,-.85),fontsize=11,color=INK,arrowprops=dict(arrowstyle='-',color=GRAY))
axes[0].text(-1.25,1.13,'Circular reference',fontsize=11,color=BLUE)
# Deliberately schematic deviation. NOT a Kepler fit to a distributed tether.
ts=[2*math.pi*i/240 for i in range(241)]
xs=[.14+.86*math.cos(t) for t in ts];ys=[.84*math.sin(t) for t in ts]
axes[1].plot(xs,ys,color=GOLD,lw=2.5,ls=':')
arrow(axes[1],(.14,.84),(-.12,.8),GOLD)
axes[1].annotate('New orbit',xy=(-.72,0),xytext=(-1.3,-.85),fontsize=11,color=INK,arrowprops=dict(arrowstyle='-',color=GRAY))
arrow(axes[1],(1.12,.08),(1.13,.5),GOLD,':')
save(fig,'release-disturbance','Passive outer-end release changes mass balance without a velocity impulse. A schematic exaggerated noncircular CM path illustrates subsequent motion; no quantitative deviation or wobble amplitude is asserted.')

# Same orbit schematic as the preceding figure. Orientation is deliberately
# exaggerated; counterclockwise under-rotation at opposition has theta < pi.
fig,axes=orbital_figure('Half an orbit later', '')
left,right=axes
left.set(xlim=(-1.45,1.55),ylim=(-1.35,1.35),aspect='equal');left.axis('off')
left.set_title('Center reaches 180°',fontsize=14,color=INK,pad=12)
left.add_patch(Circle((0,0),1,fill=False,ec=BLUE,lw=1.5,ls='--',alpha=.5))
left.plot(xs,ys,color=GOLD,lw=2.5,ls=':')
left.add_patch(Circle((0,0),.25,fc=INK))
txt(left,0,-.42,'Planet',10)
left.plot([-.96,1.15],[0,0],color=GRAY,lw=1,ls='--')
radial_bar(left,.88,1.12,0,BLUE,alpha=.25)
left.annotate('Release',xy=(1,0),xytext=(.65,-.75),fontsize=11,color=INK,arrowprops=dict(arrowstyle='-',color=GRAY))
# The outer end points above-left: its inertial rotation is less than 180°.
lag=math.radians(25);theta=math.pi-lag;cx=-.72
for ax,center,half in [(left,cx,.25),(right,0,.82)]:
    dx=half*math.cos(theta);dy=half*math.sin(theta)
    ax.plot([center-dx,center+dx],[-dy,dy],color=BLUE,lw=5)
    ax.scatter([center-dx,center+dx],[-dy,dy],s=100,color=BLUE,zorder=5)
    ax.scatter([center],[0],s=22,color=GOLD,zorder=6)
arrow(left,(.14,.84),(-.12,.8),GOLD)
arrow(left,(-.70,.15),(-.70,-.15),GOLD)
left.annotate('Opposition',xy=(cx,0),xytext=(-1.35,-.95),fontsize=11,color=INK,arrowprops=dict(arrowstyle='-',color=GRAY))
right.set(xlim=(-1.35,1.35),ylim=(-1.35,1.35),aspect='equal');right.axis('off')
right.set_title('Orientation still lags',fontsize=14,color=BLUE,pad=12)
right.plot([-1.1,1.1],[0,0],color=GRAY,lw=2,ls='--')
txt(right,0,-.62,'Radial alignment',11,color=GRAY)
arc=[theta+(math.pi-theta)*i/35 for i in range(36)]
right.plot([math.cos(a) for a in arc],[math.sin(a) for a in arc],color=GOLD,lw=2)
arrow(right,(-.99,.12),(-1,0),GOLD)
right.annotate('Still turning',xy=(-.96,.22),xytext=(-1.05,.85),fontsize=12,color=INK,arrowprops=dict(arrowstyle='-',color=GRAY))
fig.text(.5,.14,'Tidal locking is compromised because angular speed\nis slower than the new, faster, orbit',ha='center',fontsize=12,color=INK)
save(fig,'opposition-lag','Counterclockwise schematic at 180-degree CM opposition on the same exaggerated inward orbit. The barbell is under-rotated: its outer end points upper-left, short of the radial horizontal alignment. A local enlargement shows the remaining rotation. Orbit and 25-degree illustrated tilt are not measured values.')

fig,axes=orbital_figure('A disturbed catch',
    'Same cargo path. Different endpoint position.')
for ax in axes:orbital_axes(ax);transfer(ax)
radial_bar(axes[0],RA,R2O,math.pi,GREEN)
radial_bar(axes[1],RA,R2O,math.pi,GRAY,.3)
radial_bar(axes[1],RA*.94,R2O*.94,math.pi+.20,GREEN)
for ax in axes:ax.scatter([-RA],[0],s=65,marker='s',color=GOLD,zorder=7)
axes[0].set_title('Ideal',fontsize=13,color=GREEN,pad=12)
axes[1].set_title('Disturbed',fontsize=13,color=GOLD,pad=12)
axes[0].annotate('Match',xy=(-RA,0),xytext=(-1.25,-1.6),fontsize=11,color=INK,arrowprops=dict(arrowstyle='-',color=GRAY))
axes[1].annotate('Cargo',xy=(-RA,0),xytext=(-1.25,1.9),fontsize=11,color=GOLD,arrowprops=dict(arrowstyle='-',color=GOLD))
axes[1].annotate('Endpoint',xy=(-RA*.94*math.cos(.2),-RA*.94*math.sin(.2)),xytext=(-1.1,-1.7),fontsize=11,color=GREEN,arrowprops=dict(arrowstyle='-',color=GREEN))
fig.text(.1,.16,'Position + velocity match.',fontsize=12,color=INK)
fig.text(.56,.16,'Wait or correct before release.',fontsize=12,color=INK)
fig.text(.5,.035,'Illustration—not an observed miss.',ha='center',fontsize=10,color=GRAY)
save(fig,'disturbed-encounter','Ideal and hypothetically disturbed arrivals in the same orbital geometry. The disturbed endpoint offset is illustrative, not simulated. Reservations protect committed flights from new mass-handling events.')

fig,ax=canvas('Timing matters','Same kick. Different phase.',5.8)
for offset,label,kick_time in [(.3,'Reinforce',2*math.pi),(6.2,'Cancel',math.pi)]:
    box(ax,offset,1.1,5.4,3.5)
    txt(ax,offset+2.7,4.2,label,14,weight='bold')
    x0=offset+.4;y0=2.5;w=4.5
    ax.plot([x0,x0+w],[y0,y0],color=GRAY,lw=1)
    times=[i/100*4*math.pi for i in range(101)]
    values=[math.sin(t)+(math.sin(t-kick_time) if t>=kick_time else 0) for t in times]
    ax.plot([x0+w*t/(4*math.pi) for t in times],[y0+.47*v for v in values],color=BLUE,lw=2.5)
    middle=x0+w*kick_time/(4*math.pi)
    ax.plot([middle,middle],[1.4,3.65],ls=':',color=GOLD)
    arrow(ax,(middle, y0-.5),(middle,y0),GOLD)
    txt(ax,offset+2.7,1.45,'Second kick',10,color=GOLD)
txt(ax,6,.58,'Illustrative oscillator—not simulation data.',11)
save(fig,'phase-timing','Analytical oscillator illustration with a second rate impulse of the same sign: after one full cycle it doubles amplitude; after half a cycle it cancels. Real dispatcher phase control is not demonstrated.')
fig,ax=canvas('Moving cargo changes the tether', 'Instantaneous model: catch → shift → release', 6.5)
for x,label in [(2,'1  Catch low'),(6,'2  Move up'),(10,'3  Release')]:
    txt(ax,x,4.75,label,14,weight='bold')
    ax.plot([x-1,x+1],[2.9,2.9],ls=':',color=GRAY,lw=1)
bar(ax,2,2.9,L=1.6)
ax.scatter([2],[2.1],s=170,marker='s',color=GOLD,zorder=7)
bar(ax,6,2.65,L=1.6)
ax.scatter([6],[3.45],s=170,marker='s',color=GOLD,zorder=7)
arrow(ax,(6.45,2.1),(6.45,3.45),GOLD)
arrow(ax,(5.5,2.9),(5.5,2.65),BLUE)
bar(ax,10,2.65,L=1.6)
ax.scatter([10],[3.45],s=170,marker='s',color=GOLD,zorder=7)
arrow(ax,(10.2,3.45),(11.1,3.45),GOLD,':')
txt(ax,2,1.22,'Payload enters',11)
txt(ax,6,1.22,'Body shifts inward',11)
txt(ax,10,1.22,'Orbit disturbed',11)
txt(ax,6,.55,'Same spin now ≠ no wobble later',14,color=BLUE,weight='bold')
save(fig,'cargo-shift','Exaggerated instantaneous catch-shift-release map. Moving an isolated payload between symmetric ends preserves spin but displaces the dry body inward at fixed total CM. The complete cycle shifts dry CM by mL/(M+m); subsequent orbital forcing can cause wobble.')

fig,ax=canvas('The optimistic payoff bound', 'Count occupied time—not angular swing.', 6.5)
# Widths proportional to the actual nominal flights adjacent to stage 3.
start=.7; width=10.6; split=43.094170590599/(43.094170590599+113.06069100393164)
box(ax,start,3.1,width*split,1.25)
ax.add_patch(FancyBboxPatch((start+width*split,3.1),width*(1-split),1.25,boxstyle='round,pad=0.08',fc='#f8eadb',ec='none'))
txt(ax,start+width*split/2,3.72,'Arrive\n3.18 h',13,color=BLUE)
txt(ax,start+width*split+width*(1-split)/2,3.72,'Depart\n8.33 h',13,color=GOLD)
arrow(ax,(start+width*split,4.8),(start+width*split,4.38),INK)
txt(ax,start+width*split,5.1,'Move cargo: 0 h',11)
txt(ax,6,2.45,'Stage 3 reserved: 11.51 h per journey',14,weight='bold')
txt(ax,6,1.52,'300 journeys × 11.51 h ÷ 24 ≈ 144 days',14,color=BLUE,weight='bold')
txt(ax,6,.6,'Earth-scaled • both directions count • ideal flights',11)
save(fig,'payoff-bound','Stage-3 reservation bottleneck. Nominal arrival and departure flights occupy it for 3.18 and 8.33 Earth-scaled hours per journey. Instantaneous shifts take no time; windows and disturbances are relaxed. 300 journeys give a conditional 143.86-day lower bound, not an achievable schedule or wobble bound.')
print(OUT)
