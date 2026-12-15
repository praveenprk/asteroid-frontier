// Pure simulation telemetry. Durations use active simulation seconds.
export function newMetrics(cargo=0,cap=40){
 return {elapsed:0,fillElapsed:0,fillStartCargo:cargo,fillCapacity:cap,lastFill:null,filled:cargo>=cap,playerMined:0,drones:{}};
}
export function advanceMetrics(m,dt,before,after,cap){
 m.elapsed+=dt;
 if(cap!==m.fillCapacity||after<before){
   m.fillElapsed=0;m.fillStartCargo=after;m.fillCapacity=cap;m.filled=after>=cap;
 }
 if(!m.filled){
   m.fillElapsed+=dt;
   if(after>=cap){m.lastFill={seconds:m.fillElapsed,from:m.fillStartCargo,capacity:cap};m.filled=true;}
 }
}
export function droneMetrics(m,id){
 return m.drones[id]??(m.drones[id]={seconds:0,mining:0,travel:0,waiting:0,recharge:0,extracted:0,delivered:0,trips:0,tripSeconds:0,lastTrip:null});
}
export function recordDrone(m,id,dt,before,after){
 const d=droneMetrics(m,id);
 d.seconds+=dt;
 if(before.state==='MINING')d.mining+=dt;
 else if(before.state==='OUTBOUND'||before.state==='RETURN')d.travel+=dt;
 else if(before.state==='RECHARGE')d.recharge+=dt;
 else d.waiting+=dt;
 if(after.state==='OUTBOUND'&&before.state==='IDLE')d.tripSeconds=0;
 if(['OUTBOUND','MINING','RETURN','UNLOAD'].includes(before.state))d.tripSeconds+=dt;
 if(after.cargo>before.cargo)d.extracted+=after.cargo-before.cargo;
 if(after.cargo<before.cargo)d.delivered+=before.cargo-after.cargo;
 if(before.state==='UNLOAD'&&after.state==='RECHARGE'){d.trips++;d.lastTrip=d.tripSeconds;d.tripSeconds=0;}
}
export function validMetrics(m){
 const n=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0;
 const fields=(o,keys)=>o&&keys.every(k=>n(o[k]));
 return fields(m,['elapsed','fillElapsed','fillStartCargo','fillCapacity','playerMined'])&&typeof m.filled==='boolean'&&
 (m.lastFill===null||fields(m.lastFill,['seconds','from','capacity']))&&m.drones&&typeof m.drones==='object'&&!Array.isArray(m.drones)&&
 Object.entries(m.drones).every(([id,d])=>/^D[1-9][0-9]*$/.test(id)&&fields(d,['seconds','mining','travel','waiting','recharge','extracted','delivered','trips','tripSeconds'])&&(d.lastTrip===null||n(d.lastTrip)));
}
