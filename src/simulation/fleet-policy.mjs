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

// Assign only idle uncommitted miners and one spare empty ore cruiser. Existing routes remain intact.
export function repeatBlockReason(v,e){
 if(v.follow)return 'Detach from flagship first';
 if(v.freight)return '';
 if(!v.sector)return 'Dispatch to a sector first';
 if(e.deposits[v.sector]===0)return 'Route depleted — select a fresh sector and dispatch';
 return '';
}
export function startMiningMission(e,c,k,sites=[]){
 if(!Object.hasOwn(SECTORS,k)||!(e.deposits[k]>0))return {reason:'Sector depleted or unavailable',miners:0,haulers:0};
 const ready=e.ships.filter(m=>m.state==='idle'&&!m.repeatSector);
 const active=e.ships.filter(m=>m.repeatSector===k);
 if(!ready.length&&!active.length)return {reason:'No available mining mothership — finish its current mission first',miners:0,haulers:0};
 for(const m of ready)setRepeatRoute(e,m.id,k);
 const linked=c.ships.some(v=>!v.freight&&!v.follow&&v.source==='miners'&&v.repeat&&v.sector===k);
 const v=!linked&&c.ships.find(v=>v.phase==='idle'&&!v.cargo&&!v.repeat&&!v.follow&&!v.freight);
 if(v){v.source='miners';v.sector=k;v.deliverySite=(ready[0]??active[0]).homeSite??null;delete v.exhaustedSector;delete v.nextSector;setCapitalRepeat(c,v.id,true)}
 return {miners:ready.length,haulers:v?1:0,reason:''};
}
