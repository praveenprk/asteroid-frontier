// Generative score: slow modal pads, sparse bells and a soft pulse while working. Nothing is sampled.
const CHORDS=[[0,7,14,16,23],[-4,3,12,15,19],[-7,5,9,16,21],[-2,5,14,17,21],[-5,2,11,14,21],[-9,3,7,14,19]],BELLS=[0,2,4,7,9,11,14,16,19],ROOT=110;
const hz=n=>ROOT*Math.pow(2,n/12);
export class AmbientScore{
 constructor(machine){this.machine=machine;this.on=true;this.next=0;this.step=0;this.bell=0;this.out=null}
 setEnabled(v){this.on=v;if(this.out)this.out.gain.setTargetAtTime(v?1:0,this.machine.context.currentTime,.4)}
 prepare(c){
  this.out=c.createGain();this.out.gain.value=this.on?1:0;this.out.connect(this.machine.master);
  this.wet=c.createGain();this.wet.gain.value=.55;const d1=c.createDelay(2),d2=c.createDelay(2),f=c.createGain(),lp=c.createBiquadFilter();d1.delayTime.value=.61;d2.delayTime.value=.93;f.gain.value=.52;lp.type='lowpass';lp.frequency.value=1700;this.wet.connect(d1);d1.connect(d2);d2.connect(lp);lp.connect(f);f.connect(d1);d1.connect(this.out);d2.connect(this.out);
 }
 voice(c,t,f,dur,vol,type,cut,attack){const o=c.createOscillator(),o2=c.createOscillator(),g=c.createGain(),l=c.createBiquadFilter();o.type=o2.type=type;o.frequency.value=f;o2.frequency.value=f*1.004;l.type='lowpass';l.frequency.setValueAtTime(cut*.5,t);l.frequency.linearRampToValueAtTime(cut,t+dur*.5);l.frequency.linearRampToValueAtTime(cut*.4,t+dur);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+attack);g.gain.setTargetAtTime(0,t+dur-attack*.6,attack*.45);o.connect(l);o2.connect(l);l.connect(g);g.connect(this.out);g.connect(this.wet);o.start(t);o2.start(t);o.stop(t+dur+attack*2);o2.stop(t+dur+attack*2);o.onended=()=>{for(const n of [o,o2,l,g])n.disconnect()}}
 update({active=true,intensity=0}={}){
  const m=this.machine,c=m.context;if(!c||c.state!=='running'||!active||!this.on||m.muted)return;if(!this.out)this.prepare(c);const t=c.currentTime;
  if(t>this.next){const dur=11,ch=CHORDS[this.step++%CHORDS.length];this.next=t+dur-1.5;this.chord=ch;for(const [i,n] of ch.entries())this.voice(c,t+i*.35,hz(n),dur,i?.021:.05,i?'sawtooth':'triangle',i?620+intensity*500:300,3.4)}
  if(t>this.bell){this.bell=t+(1.1+Math.random()*3.6)*(1-intensity*.55);const n=BELLS[Math.floor(Math.random()*BELLS.length)]+24;this.voice(c,t,hz(n),1.3,.016,'sine',4200,.012)}
 }
}
