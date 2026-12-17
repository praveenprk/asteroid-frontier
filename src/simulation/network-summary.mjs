import {SECTORS} from './expeditions.mjs';
import {CLASSES,capitalStatus,cargoKind} from './capital-fleet.mjs';
import {stationOnline} from './stations.mjs';
import {expeditionStatus,expeditionCapacity} from './expeditions.mjs';
export const STOCK_KEYS=['ore','metal','ceramic','water','carbonFeed','droneKits'];
const stock=(s,k)=>s[k]??0;
export function networkSummary(i,sites,miners,cruisers,p,e){
 const stations=[{id:'kepler',name:'Kepler',stock:Object.fromEntries(STOCK_KEYS.map(k=>[k,stock(i,k)])),facilities:i.facilities?.length??0,active:i.facilities?.filter(f=>f.job||f.shipment).length??0,drones:0,beds:0,ready:true,refining:!!i.repeat?.refine},...sites.map(o=>({id:String(o.id),name:(SECTORS[o.sector]?.name??'Kepler')+' / '+(stationOnline(o)?'Station ':'Outpost ')+o.id,stock:Object.fromEntries(STOCK_KEYS.map(k=>[k,k==='droneKits'?o.local?.droneKits??0:stock(o,k)])),facilities:(o.local?.modules.length??0)+1,active:(o.refine?1:0)+(o.local?.modules.filter(m=>m.job).length??0),drones:o.mining?.drones??0,beds:8*(o.habitation?.habitats.filter(m=>m.remaining===0).length??0),ready:!o.construction,refining:!o.construction}))];
 for(const s of stations)s.status=!s.ready?'Under construction':s.active?'Producing':s.refining&&s.stock.ore<20?'Needs raw ore':'Idle';
 const totals=Object.fromEntries(STOCK_KEYS.map(k=>[k,stations.reduce((n,s)=>n+s.stock[k],0)]));
 const ships=[...miners.map(v=>({id:'M'+v.id,status:expeditionStatus(v),cargo:v.cargo,capacity:expeditionCapacity(v),kind:'ore',repeat:!!v.repeatSector,eta:v.remaining})),...cruisers.map(v=>({id:'C'+v.id,status:capitalStatus(v),cargo:v.cargo,capacity:CLASSES[v.kind].capacity,kind:cargoKind(v),repeat:!!v.repeat,eta:v.remaining}))];
 return {stations,totals,ships,credits:p.credits,gross:e.gross,drones:p.drones+stations.reduce((n,s)=>n+s.drones,0),beds:stations.reduce((n,s)=>n+s.beds,0)};
}
