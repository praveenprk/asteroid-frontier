import {SECTORS,setRepeatRoute} from './expeditions.mjs';
import {recallCapital,setCapitalRepeat} from './capital-fleet.mjs';
// Never choose a new mining destination automatically. Stop exhausted repeats and finish cargo.
export function handleDepletion(e,c,sites=[],event=()=>{}){
 let changed=0;
 for(const m of e.ships){if(m.repeatSector&&e.deposits[m.repeatSector]===0){const k=m.repeatSector;setRepeatRoute(e,m.id,null);m.exhaustedSector=k;event('M'+m.id,'Mining repeat stopped: '+SECTORS[k].name+' exhausted');changed++}}
 for(const v of c.ships){if(v.freight||v.follow||v.source!=='miners'||v.nextSector||!v.sector||e.deposits[v.sector]!==0)continue;
  if(v.repeat||v.phase==='collecting'||v.phase==='outbound'){const k=v.sector;recallCapital(c,v.id,false,sites);v.exhaustedSector=k;event('C'+v.id,'Returning from exhausted '+SECTORS[k].name);changed++}
 }
 return changed;
}
// Explicit player order, only affects ships assigned to the chosen old sector.
export function redeployMiningGroup(e,c,from,to,sites=[]){
 if(from===to||!Object.hasOwn(SECTORS,from)||!Object.hasOwn(SECTORS,to)||!(e.deposits[to]>0))return 0;
 let count=0;
 for(const m of e.ships){if(m.repeatSector!==from&&m.exhaustedSector!==from&&!(m.sector===from&&m.state!=='idle'&&!m.repeatSector))continue;setRepeatRoute(e,m.id,to);count++}
 for(const v of c.ships){if(v.freight||v.follow||v.source!=='miners'||v.nextSector||v.sector!==from&&v.exhaustedSector!==from)continue;
  if(v.phase!=='idle')recallCapital(c,v.id,false,sites);
  delete v.exhaustedSector;
  if(v.phase==='idle')v.sector=to;else v.nextSector=to;
  setCapitalRepeat(c,v.id,true);count++;
 }
 return count;
}
