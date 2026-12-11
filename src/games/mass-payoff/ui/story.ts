import {itemAvatar,locationAvatar} from './avatars';
export const storyPanels=[
 {title:'The universe has a logistics problem.',text:'There is plenty of stuff. Unfortunately, almost all of it is somewhere else. Your company has three spacecraft, a collection of robots, and a suspiciously optimistic accountant.',art:()=>locationAvatar('earth')+itemAvatar('starbarge')},
 {title:'Your first employee weighs 500 kilograms.',text:'The robots have agreed to build the future. You have agreed to provide batteries. Neither party has read the entire agreement.',art:()=>itemAvatar('robot')+itemAvatar('battery')},
 {title:'Planet B is not furnished.',text:'Bring a factory. Bring the parts to connect the factory. Bring something that can build the connection. Then let the machines get on with it.',art:()=>locationAvatar('mars')+itemAvatar('factory')},
 {title:'Convergent Instrumentality',text:'A million people. One shared inventory. Every tank, every panel, every improbable little foothold adds up. Nothing vanishes. Even victory has tailings.',art:()=>itemAvatar('person-true-believer')+itemAvatar('solar-array')},
];
export function storyView(index:number,music:boolean){const p=storyPanels[index];return `<section class="mp-story"><p class="mp-eyebrow">TRANSMISSION ${String(index+1).padStart(2,'0')} / ${storyPanels.length}</p><div class="mp-story-art" aria-hidden="true">${p.art()}</div><h2>${p.title}</h2><p class="mp-story-copy">${p.text}</p><div class="mp-story-controls"><button data-story="previous" ${index?'':'disabled'}>← Previous</button><button data-story="next">${index===storyPanels.length-1?'Enter Play →':'Continue →'}</button><button data-story="music" aria-pressed="${music}">${music?'Mute':'Enable'} chiptune</button><button data-section="play">Skip transmission</button></div><small>Original synthesized theme · audio starts only when you choose it.</small></section>`;}
/** Tiny original arpeggio; no external media or autoplay. */
export class StoryMusic{
 private context:AudioContext|undefined;private timer:ReturnType<typeof setInterval>|undefined;
 async start(){this.stop();const ctx=new AudioContext();this.context=ctx;await ctx.resume();if(this.context!==ctx)return;let step=0;const notes=[60,67,72,76,64,71,76,79,57,64,69,72,55,62,67,71];
 const play=()=>{if(ctx.state!=='running')return;const osc=ctx.createOscillator(),gain=ctx.createGain(),now=ctx.currentTime;osc.type='square';osc.frequency.value=440*2**((notes[step++%notes.length]-69)/12);gain.gain.setValueAtTime(0,now);gain.gain.linearRampToValueAtTime(.018,now+.008);gain.gain.exponentialRampToValueAtTime(.0001,now+.18);osc.connect(gain);gain.connect(ctx.destination);osc.start(now);osc.stop(now+.2);osc.onended=()=>{osc.disconnect();gain.disconnect();};};play();this.timer=setInterval(play,220);
 }
 stop(){if(this.timer!==undefined)clearInterval(this.timer);this.timer=undefined;const ctx=this.context;this.context=undefined;if(ctx)void ctx.close();}
}
