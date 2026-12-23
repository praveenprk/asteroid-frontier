// Synthetic cockpit/telemetry sound, not sound propagating through vacuum.
export class MachineAudio {
  constructor(){this.context=null;this.voices=new Map();this.muted=false;}
  async unlock(){
    try {
      if(!this.context){
        const AC=window.AudioContext||window.webkitAudioContext;
        if(!AC)return false;
        this.context=new AC();
        this.master=this.context.createGain();
        this.master.gain.value=this.muted?0:0.55;
        this.master.connect(this.context.destination);
      }
      await this.context.resume();
      return this.context.state==='running';
    } catch {return false;}
  }
  setMuted(value){this.muted=value;if(this.master)this.master.gain.setTargetAtTime(value?0:0.55,this.context.currentTime,.03);}
  cue(freq,duration=.15,volume=.045,glide=.65){
    if(!this.context||this.context.state!=='running'||this.muted)return;
    const c=this.context,t=c.currentTime,o=c.createOscillator(),g=c.createGain();
    o.type='sine';o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(freq*glide,t+duration);
    g.gain.setValueAtTime(volume,t);g.gain.exponentialRampToValueAtTime(.0001,t+duration);
    o.connect(g);g.connect(this.master);o.start();o.stop(t+duration);
    o.onended=()=>{o.disconnect();g.disconnect();};
  }
  // Filtered noise for impacts and fractures.
  burst({from=1800,to=90,duration=.6,volume=.2}={}){
    if(!this.context||this.context.state!=='running'||this.muted)return;
    const c=this.context,t=c.currentTime,n=Math.ceil(c.sampleRate*duration),b=c.createBuffer(1,n,c.sampleRate),d=b.getChannelData(0);
    for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*(1-i/n)**2;
    const s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=b;f.type='lowpass';f.frequency.setValueAtTime(from,t);f.frequency.exponentialRampToValueAtTime(to,t+duration);g.gain.value=volume;
    s.connect(f);f.connect(g);g.connect(this.master);s.start();s.onended=()=>{for(const x of [s,f,g])x.disconnect()};
  }
  arpeggio(notes,gap=.09,volume=.04){notes.forEach((f,i)=>setTimeout(()=>this.cue(f,.7,volume,.997),i*gap*1000))}
  update(sources){
    if(!this.context||this.context.state!=='running')return;
    const c=this.context,t=c.currentTime,active=new Set();
    // Bound the number of audible machines; simulation fleet size is independent.
    for(const s of sources.filter(s=>s.level>.001).sort((a,b)=>b.level-a.level).slice(0,16)){
      active.add(s.id);
      let v=this.voices.get(s.id);
      if(!v){
        const o=c.createOscillator(),mod=c.createOscillator(),depth=c.createGain(),g=c.createGain(),filter=c.createBiquadFilter();
        const pan=c.createStereoPanner?c.createStereoPanner():null;
        o.type=s.kind==='laser'?'sawtooth':s.kind==='transit'?'sine':'triangle';mod.type='sine';
        mod.frequency.value=s.kind==='laser'?43:s.kind==='transit'?7:17;
        depth.gain.value=s.kind==='laser'?95:s.kind==='transit'?24:9;
        o.frequency.value=s.kind==='laser'?820:72;
        filter.type='lowpass';filter.frequency.value=s.kind==='laser'?2600:350;
        g.gain.value=0;mod.connect(depth);depth.connect(o.frequency);o.connect(filter);filter.connect(g);
        if(pan){g.connect(pan);pan.connect(this.master);}else g.connect(this.master);
        o.start();mod.start();v={o,mod,depth,g,filter,pan};this.voices.set(s.id,v);
      }
      v.o.frequency.setTargetAtTime(s.kind==='laser'?760+(s.pitch||0):s.kind==='transit'?110+(s.pitch||0):70+(s.pitch||0),t,.05);
      v.g.gain.setTargetAtTime(s.level,t,.035);
      if(v.pan)v.pan.pan.setTargetAtTime(Math.max(-1,Math.min(1,s.pan||0)),t,.08);
    }
    for(const [id,v] of this.voices)if(!active.has(id)){
      v.g.gain.setTargetAtTime(0,t,.025);v.o.stop(t+.15);v.mod.stop(t+.15);
      v.o.onended=()=>{for(const n of [v.o,v.mod,v.depth,v.g,v.filter,v.pan])n?.disconnect();};
      this.voices.delete(id);
    }
  }
}
