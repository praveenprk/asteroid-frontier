import {extractAmount} from './core-kernel.mjs';
// NASA-inspired locations, fictional deposits, transit times and mining rates.
export const SECTORS=Object.freeze({
 bennu:{name:'Bennu vicinity',note:'Carbon-rich near-Earth asteroid',source:'https://science.nasa.gov/solar-system/asteroids/101955-bennu/facts/',travel:12,stock:6000},
 mars:{name:'Mars / Phobos vicinity',note:'Mars has two moons; local mining targets are fictional',source:'https://science.nasa.gov/mars/moons/',travel:18,stock:9000},
 ceres:{name:'Ceres vicinity',note:'Water-rich dwarf planet in the main belt',source:'https://science.nasa.gov/dwarf-planets/ceres/facts/',travel:24,stock:12000},
 psyche:{name:'Psyche vicinity',note:'Metal-rich main-belt asteroid',source:'https://science.nasa.gov/solar-system/asteroids/16-psyche/',travel:28,stock:16000},
 trojans:{name:'Jupiter Trojan region',note:'Asteroids sharing Jupiter’s solar orbit',source:'https://science.nasa.gov/mission/lucy/',travel:40,stock:22000}
});
export const SHIP_COST={metal:180,credits:1800,kits:4,seconds:60};
export const expeditionCapacity=ship=>240+240*(ship.cargoTier??0);
export function upgradeExpedition(s,id,p,i){const ship=s.ships.find(x=>x.id===id);if(!ship||ship.state!=='idle'||(ship.cargoTier??0)>=3||i.metal<80||p.credits<800)return false;i.metal-=80;p.credits-=800;ship.cargoTier=(ship.cargoTier??0)+1;return true}
export function newExpeditions(){return {nextId:1,ships:[],job:null,deposits:Object.fromEntries(Object.entries(SECTORS).map(([k,v])=>[k,v.stock]))}}
export function buildMothership(s,p,i,engine=0){
 const c=SHIP_COST;if(s.job||s.ships.length>=12||i.metal<c.metal||p.credits<c.credits||i.droneKits<c.kits||!Number.isInteger(engine)||engine<0||engine>3)return false;
 i.metal-=c.metal;p.credits-=c.credits;i.droneKits-=c.kits;s.job={remaining:c.seconds,engine};return true;
}
export function dispatchShip(s,id,sector){
 const ship=s.ships.find(x=>x.id===id);if(!ship||ship.state!=='idle'||!Object.hasOwn(SECTORS,sector)||s.deposits[sector]<=0)return false;
 ship.sector=sector;ship.state='outbound';ship.remaining=SECTORS[sector].travel;return true;
}
export function setRepeatRoute(s,id,sector){const ship=s.ships.find(x=>x.id===id);if(!ship||(sector!==null&&!Object.hasOwn(SECTORS,sector)))return false;ship.repeatSector=sector;return true}
export function recallShip(s,id){
 const ship=s.ships.find(x=>x.id===id);if(!ship||ship.state!=='mining')return false;
 ship.state='return';ship.remaining=SECTORS[ship.sector].travel;ship.work=0;return true;
}
export function advanceExpeditions(s,i,dt,event=()=>{}){
 if(!Number.isFinite(dt)||dt<=0)return;
 if(s.job){s.job.remaining-=dt;if(s.job.remaining<=0){const ship={id:s.nextId++,engine:s.job.engine,state:'idle',sector:null,remaining:0,cargo:0,work:0,trips:0};s.ships.push(ship);s.job=null;event(ship,'Mothership commissioned')}}
 for(const ship of s.ships){
  if(ship.state==='idle'){if(ship.repeatSector&&dispatchShip(s,ship.id,ship.repeatSector))event(ship,'Automatic departure for '+SECTORS[ship.repeatSector].name);continue;}
  if(ship.state==='mining'){
   ship.work+=dt*(4+ship.engine*2);
   const n=extractAmount(Math.floor(ship.work),s.deposits[ship.sector],expeditionCapacity(ship)-ship.cargo);
   ship.work-=n;ship.cargo+=n;s.deposits[ship.sector]-=n;
   if(ship.cargo===expeditionCapacity(ship)||!s.deposits[ship.sector]){ship.work=0;recallShip(s,ship.id);event(ship,'Returning with '+ship.cargo+' ore')}
   continue;
  }
  ship.remaining-=dt;if(ship.remaining>0)continue;
  if(ship.state==='outbound'){ship.state='mining';ship.remaining=0;event(ship,'Arrived at '+SECTORS[ship.sector].name)}
  else{const amount=ship.cargo;i.ore+=amount;ship.cargo=0;ship.work=0;ship.trips++;if(amount){ship.delivered=(ship.delivered??0)+amount;ship.lastDelivery=amount}ship.state='idle';ship.remaining=0;event(ship,'Delivered '+amount+' ore to Kepler')}
 }
}
export function validExpeditions(s){
 const int=n=>Number.isSafeInteger(n)&&n>=0,engine=n=>int(n)&&n<=3;
 return !!s&&int(s.nextId)&&s.nextId>=1&&Array.isArray(s.ships)&&s.ships.length<=12&&new Set(s.ships.map(x=>x?.id)).size===s.ships.length&&
 Object.keys(SECTORS).every(k=>int(s.deposits?.[k])&&s.deposits[k]<=SECTORS[k].stock)&&
 (s.job===null||(s.ships.length<12&&s.job&&engine(s.job.engine)&&Number.isFinite(s.job.remaining)&&s.job.remaining>0&&s.job.remaining<=60))&&
 s.ships.every(x=>x&&int(x.id)&&x.id>0&&x.id<s.nextId&&engine(x.engine)&&(x.repeatSector===undefined||x.repeatSector===null||Object.hasOwn(SECTORS,x.repeatSector))&&(x.cargoTier===undefined||int(x.cargoTier)&&x.cargoTier<=3)&&int(x.cargo)&&x.cargo<=expeditionCapacity(x)&&(x.delivered===undefined||int(x.delivered))&&(x.lastDelivery===undefined||int(x.lastDelivery))&&int(x.trips)&&Number.isFinite(x.work)&&x.work>=0&&x.work<1&&['idle','outbound','mining','return'].includes(x.state)&&(x.sector===null?x.state==='idle':Object.hasOwn(SECTORS,x.sector))&&Number.isFinite(x.remaining)&&(['outbound','return'].includes(x.state)?x.remaining>0&&x.remaining<=SECTORS[x.sector].travel:x.remaining===0)&&(x.state!=='idle'||x.cargo===0));
}
