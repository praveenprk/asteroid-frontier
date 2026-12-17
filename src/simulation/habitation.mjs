import {stationOnline} from './stations.mjs';
// Abstract game units and accelerated simulation time, not human survival estimates.
export const HABITAT={metal:100,ceramic:40,credits:1000,seconds:60,beds:8};
export const CREW_CHARTER=Object.freeze({people:4,credits:1200,seconds:40});
export const SUPPORT={metal:60,ceramic:20,credits:500,seconds:30,capacity:8};
export function habitatState(o){return o.habitation??={habitats:[],support:[],waterReserve:0,oxygenReserve:0}}
export function buildHabitation(o,p,kind){if(!stationOnline(o)||!['habitats','support'].includes(kind))return false;const c=kind==='habitats'?HABITAT:SUPPORT;if(o.metal<c.metal||(o.ceramic??0)<c.ceramic||p.credits<c.credits)return false;const h=habitatState(o);o.metal-=c.metal;o.ceramic-=c.ceramic;p.credits-=c.credits;h[kind].push({remaining:c.seconds});return true}
export function habitationCapacity(h){return {beds:h.habitats.filter(x=>x.remaining===0).length*HABITAT.beds,support:h.support.filter(x=>x.remaining===0).length*SUPPORT.capacity}}
// Civilian charter from Kepler. Capacity and supplies are abstract game units.
export function crewStatus(o,p={credits:Infinity}){
 const h=o.habitation,c=h?habitationCapacity(h):{beds:0,support:0},residents=h?.residents??0,transfer=h?.crewTransfer??null,needed=residents+CREW_CHARTER.people;
 const reason=!stationOnline(o)?'Station not online':transfer?'Charter already in progress':Math.min(c.beds,c.support)<needed?'Need '+needed+' beds and life-support capacity':(h.waterReserve<needed||h.oxygenReserve<needed)?'Need '+needed+' reserved water and oxygen':p.credits<CREW_CHARTER.credits?'Need '+CREW_CHARTER.credits+' credits':'';
 return {residents,transfer,capacity:Math.min(c.beds,c.support),reason};
}
export function commissionCrew(o,p){const status=crewStatus(o,p);if(status.reason)return false;const h=habitatState(o);p.credits-=CREW_CHARTER.credits;h.crewTransfer={people:CREW_CHARTER.people,remaining:CREW_CHARTER.seconds};return true}
export function advanceHabitation(o,dt,event=()=>{}){if(!stationOnline(o)||!o.habitation||!Number.isFinite(dt)||dt<=0)return;const h=o.habitation;for(const k of ['habitats','support'])for(const m of h[k])if(m.remaining>0){m.remaining=Math.max(0,m.remaining-dt);if(!m.remaining)event(o,k==='habitats'?'Habitat online':'Life support online')}
 const t=h.crewTransfer;if(!t)return;t.remaining=Math.max(0,t.remaining-dt);const needed=(h.residents??0)+t.people,c=habitationCapacity(h);if(t.remaining===0&&Math.min(c.beds,c.support)>=needed&&h.waterReserve>=needed&&h.oxygenReserve>=needed){h.residents=needed;delete h.crewTransfer;event(o,t.people+' civilian residents arrived from Kepler · population '+needed)}
}
export function stockSupport(o,amount){if(!stationOnline(o)||!o.habitation||!Number.isSafeInteger(amount)||amount<=0||(o.water??0)<amount||habitationCapacity(o.habitation).support===0)return false;o.water-=amount;o.habitation.waterReserve+=amount;return true}
export function produceOxygen(o,amount){if(!stationOnline(o)||!o.habitation||!Number.isSafeInteger(amount)||amount<=0||amount%9!==0||o.habitation.waterReserve<amount||habitationCapacity(o.habitation).support===0)return false;o.habitation.waterReserve-=amount;o.habitation.oxygenReserve+=amount/9*8;o.hydrogen=(o.hydrogen??0)+amount/9;return true}
export function validHabitation(o){const h=o.habitation;if(h===undefined)return true;const int=n=>Number.isSafeInteger(n)&&n>=0;return stationOnline(o)&&h&&Array.isArray(h.habitats)&&Array.isArray(h.support)&&h.habitats.every(m=>m&&typeof m==='object')&&h.support.every(m=>m&&typeof m==='object')&&int(h.waterReserve)&&int(h.oxygenReserve)&&(o.hydrogen===undefined||int(o.hydrogen))&&(h.residents===undefined||int(h.residents)&&h.residents<=Math.min(habitationCapacity(h).beds,habitationCapacity(h).support))&&(h.crewTransfer===undefined||h.crewTransfer&&h.crewTransfer.people===CREW_CHARTER.people&&Number.isFinite(h.crewTransfer.remaining)&&h.crewTransfer.remaining>=0&&h.crewTransfer.remaining<=CREW_CHARTER.seconds)&&['habitats','support'].every(k=>Array.isArray(h[k])&&h[k].every(m=>m&&Number.isFinite(m.remaining)&&m.remaining>=0&&m.remaining<=(k==='habitats'?HABITAT:SUPPORT).seconds))}
