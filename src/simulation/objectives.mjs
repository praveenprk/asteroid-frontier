import {constructionStatus,WORKSHOP,MUSEUM} from './construction.mjs';
import {settlementStatus} from './civilization.mjs';
import {SECTORS,SHIP_COST} from './expeditions.mjs';
import {CLASSES} from './capital-fleet.mjs';
import {stationOnline,STATION_COST} from './stations.mjs';
import {HABITAT,SUPPORT,crewStatus,CREW_CHARTER} from './habitation.mjs';
import {MODULES} from './local-industry.mjs';
import {OUTPOST_COST} from './outposts.mjs';

// Read-only, re-derived from live state. Priorities are policy, not a quest ledger.
// All quantities are existing simulation units. No rewards or commands are issued here.
const name=k=>SECTORS[k]?.name??'Kepler';
const num=n=>Math.max(0,n??0);
const deficit=(cost,stock,credits)=>[['metal','metal'],['ceramic','ceramic'],['kits','droneKits'],['credits','credits']].flatMap(([k,field])=>{const n=Math.max(0,(cost[k]??0)-(k==='credits'?credits:num(stock[field])));return n?[n+' '+(k==='credits'?'CR':k==='kits'?'drone kits':k)]:[]});
const low=k=>Math.min(2400,Math.floor(SECTORS[k].stock*.25));
const isActiveMiner=(m,k)=>(m.sector===k&&m.state!=='idle')||m.repeatSector===k;
const sortedSites=s=>[...s].sort((a,b)=>a.id-b.id);
export function deriveObjectives({player:p,industry:i,expeditions:e,capitalFleet:c,outposts:o,economy,primary,activeSector='kepler',docked=false,dockedOutpost=0,delivered=0,stage=0}){
 const miners=e.ships,cruisers=c.ships,sites=sortedSites(o.sites),stations=sites.filter(stationOnline),remote=stations.filter(s=>(s.sector??'kepler')!=='kepler'),targetStation=remote[0]??stations[0],auto=economy.auto.includes('kepler');
 const first=stage>=1||delivered>=20,drone=stage>=2||p.drones>0,frontier=stage>=3||delivered>=250;
 const receipt=cruisers.some(v=>v.delivered>0||v.lastDelivery?.amount>0);
 const activeRoutes=cruisers.filter(v=>!v.follow&&v.source==='miners'&&v.repeat&&v.sector&&num(e.deposits[v.sector])>0&&miners.some(m=>isActiveMiner(m,v.sector)));
 const habitatReady=stations.some(s=>s.habitation?.habitats.some(m=>m.remaining===0)&&s.habitation?.support.some(m=>m.remaining===0)&&s.habitation.waterReserve>0&&s.habitation.oxygenReserve>0);
 const milestone=(id,title,met,detail)=>({id,title,met:!!met,detail});
 const milestones=[
 milestone('extract','First extraction',first,delivered+' ore delivered'),
 milestone('drones','Autonomous mining',drone,p.drones+' flagship drones'),
 milestone('frontier','Frontier established',frontier,'250 ore delivered to Kepler by primary operation'),
 milestone('miners','Independent mining fleet',miners.length>0,miners.length+' expedition motherships'),
 milestone('haul','Proven cargo delivery',receipt,cruisers.reduce((n,v)=>n+num(v.delivered),0)+' tracked ore delivered by cruisers'),
 milestone('routes','Repeating mining and hauling',activeRoutes.some(v=>miners.some(m=>m.repeatSector===v.sector&&num(e.deposits[v.sector])>0)),activeRoutes.length+' linked repeat routes'),
 milestone('market','Automated Kepler market',i.repeat?.refine&&auto,(i.repeat?.refine?'Refining on':'Refining off')+' · '+(auto?'Auto-sales on':'Auto-sales off')+' · '+economy.gross+' CR gross (all recorded sales)'),
 milestone('station','Remote industrial station',remote.length>0,remote.length+' online remote stations'),
 milestone('habitat','Habitation readiness',habitatReady,'Online habitat, life support, water and oxygen at one station'),
 milestone('residents','First permanent residents',stations.some(s=>(s.habitation?.residents??0)>0),stations.reduce((n,s)=>n+(s.habitation?.residents??0),0)+' residents across stations')
 ];
 const items=[];const add=(id,title,reason,action,panel='none',extra={})=>items.push({id,title,reason,action,panel,...extra});
 const build=(id,title,cost,stock,action,panel,extra={})=>{const missing=deficit(cost,stock,p.credits);add(id,title,missing.length?'Missing '+missing.join(', ')+'.': 'Required materials and credits available.',missing.length?(extra.station?'Supply Station '+extra.station+' locally; then '+action: 'Acquire the missing resources, then '+action):action,panel,extra)};
 const bestSector=(except)=>Object.keys(SECTORS).filter(k=>k!==except&&num(e.deposits[k])>low(k)).sort((a,b)=>e.deposits[b]-e.deposits[a]||a.localeCompare(b))[0];
 if(!first){add('extract','Deliver your first 20 ore',delivered+'/20 ore delivered.',p.cargo>0?'Dock at Kepler [E] to unload.':'Mine nearby asteroids [SPACE], then dock at Kepler.', 'none');return {items,milestones};}
 if(!drone){add('drones','Deploy your first mining drone',p.credits+' / 220 CR for a drone.',p.credits>=220?'Dock at Kepler and buy a drone.':'Sell ore at Kepler to reach 220 CR.','dock',{tab:'shipyard'});return {items,milestones};}
 if(!frontier){add('frontier','Deliver 250 ore',delivered+'/250 ore delivered.','Mine with your drones and unload at Kepler.','none');return {items,milestones};}
 if(p.cargo>=p.cap&&p.cap>0&&!docked&&primary.phase!=='outbound'&&primary.phase!=='return'){
 const local=cruisers.some(v=>!v.freight&&v.phase==='collecting'&&v.sector===activeSector&&(v.source??'flagship')==='flagship'&&v.cargo<CLASSES[v.kind].capacity);
 if(!local)add('full','Unload flagship cargo',p.cargo+'/'+p.cap+' ore onboard. No available local flagship pickup.',activeSector==='kepler'?'Dock at Kepler [E].':'Dock at a local station and deposit, or return to Kepler [X].',activeSector==='kepler'?'none':'expeditions');
 }
 const firstCrewSite=stations.find(s=>s.habitation?.crewTransfer)||stations.find(s=>!crewStatus(s,p).reason);
 if(firstCrewSite&&!stations.some(s=>(s.habitation?.residents??0)>0)){const status=crewStatus(firstCrewSite,p);if(status.transfer)add('crew-transfer','First residents in transit',status.transfer.remaining?'Civilian charter · '+Math.ceil(status.transfer.remaining)+'s remaining.':'Charter arrived; awaiting adequate reserved water and oxygen.','Review Station '+firstCrewSite.id,'stations',{station:firstCrewSite.id});else add('crew-arrival','Welcome the first residents','Station '+firstCrewSite.id+' is ready for '+CREW_CHARTER.people+' residents.','Charter crew from Kepler · '+CREW_CHARTER.credits+' CR','stations',{station:firstCrewSite.id});}
 const inhabited=stations.find(s=>s.habitation?.residents>0);
 if(inhabited&&!settlementStatus(inhabited).supplied)add('civil-supply','Supply the residents at Station '+inhabited.id,'Workforce paused: reserved water or oxygen is low.','Deliver local water and reserve supplies.','stations',{station:inhabited.id});
 if(inhabited&&settlementStatus(inhabited).supplied){const w=constructionStatus(inhabited),extra={station:inhabited.id};if(w.job)add('civil-building','Construction in progress',w.job.kind+' · '+Math.ceil(w.job.remaining/Math.max(1,w.rate))+'s remaining.','Workers and droids build automatically.','stations',extra);else if(!w.workshop)build('workshop','Establish a construction workshop',WORKSHOP,inhabited,'build the workshop at your settlement.','stations',extra);else if(!w.droids)add('construction-droid','Assemble your first construction droid','Workshop online.','Assemble a construction droid at Station '+inhabited.id,'stations',extra);else if(!inhabited.civilWorks?.museum)build('museum','Build Humanity’s Heritage orbital museum',MUSEUM,inhabited,'commission the museum at your settlement.','stations',extra);}
 // Finite reserves: first rescue loaded cruisers on exhausted routes, then recommend moving production.
 for(const v of cruisers){if(v.phase==='collecting'&&v.source==='miners'&&v.cargo>0&&v.sector&&num(e.deposits[v.sector])===0)add('partial-'+v.id,'Deliver C'+v.id+' partial load',name(v.sector)+' is depleted; '+v.cargo+' ore is still onboard.','Deliver now to '+(v.deliverySite?'Station '+v.deliverySite:'Kepler')+' [X]; then stop repeat.','expeditions')}
 for(const k of Object.keys(SECTORS)){
 const active=miners.some(m=>isActiveMiner(m,k))||cruisers.some(v=>!v.freight&&v.source==='miners'&&v.repeat&&v.sector===k);
 const left=num(e.deposits[k]);if(!active||left>low(k))continue;
 const next=bestSector(k);
 add('depletion-'+k,left===0?'Redeploy from '+name(k):'Prepare to redeploy from '+name(k),left+' / '+SECTORS[k].stock+' ore remaining ('+Math.round(left/SECTORS[k].stock*100)+'%).',next?'Finish existing shipments; stop repeat on old routes, then assign miners and haulers to '+name(next)+'.':'Finish existing shipments and stop depleted routes. No large fresh reserves remain.','expeditions',next?{sector:next,fromSector:k}:{});
 }
 if(!miners.length){if(e.job)add('miner-building','Mining mothership under construction',Math.ceil(e.job.remaining)+'s remaining.','Wait for commissioning.','none');else build('build-miner','Commission an independent miner',SHIP_COST,i,'build a mothership at Kepler.','dock',{tab:'shipyard'});}
 if(!cruisers.length){if(c.job)add('cruiser-building','Cargo cruiser under construction',Math.ceil(c.job.remaining)+'s remaining.','Wait for commissioning.','none');else build('build-cruiser','Build a cargo cruiser',CLASSES.freighter,i,'build a cargo cruiser at Kepler.','dock',{tab:'shipyard'});}
 if(miners.length){
 const viable=Object.keys(SECTORS).filter(k=>num(e.deposits[k])>low(k)&&miners.some(m=>isActiveMiner(m,k)));
 if(!viable.length&&!items.some(x=>x.id.startsWith('depletion-'))){const k=bestSector();if(k)add('dispatch-miners','Assign autonomous mining route',miners.length+' motherships commissioned; no active healthy mining sector.','Select '+name(k)+' and enable repeat for a mining mothership.','expeditions',{sector:k});}
 for(const k of viable){
 const m=miners.find(m=>isActiveMiner(m,k)&&m.repeatSector!==k);
 if(m&&!miners.some(v=>v.repeatSector===k))add('repeat-miner-'+k,'Keep mining active at '+name(k),'M'+m.id+' is assigned but no mothership repeats this sector.','Enable repeat for a mining mothership in this sector.','expeditions',{sector:k});
 if(cruisers.length&&!cruisers.some(v=>v.source==='miners'&&v.sector===k&&!v.follow&&v.repeat))add('link-hauler-'+k,'Connect a cargo route to '+name(k),'Mining is active but no repeating cruiser collects its output.','Assign an available cruiser: Pickup mining motherships, choose a delivery station, dispatch and repeat.','expeditions',{sector:k});
 }
 if(!receipt&&activeRoutes.length)add('first-haul','Verify first autonomous delivery','A mining pickup route is configured, but no non-zero cruiser delivery is recorded yet.','Watch cargo and last delivery in Fleet [N]; send a partial load home if needed.','fleet');
 }
 for(const v of cruisers){
 if(v.freight||v.follow||v.phase!=='collecting')continue;
 if((v.source??'flagship')==='flagship'&&(v.sector!==activeSector||docked))add('waiting-'+v.id,'Reassign waiting cruiser C'+v.id,'At '+name(v.sector)+'; flagship is elsewhere or docked.','Choose a valid pickup source in its sector, follow the flagship, or recall it.','expeditions',v.sector?{sector:v.sector}:{});
 else if(v.source==='miners'&&!miners.some(m=>isActiveMiner(m,v.sector)))add('waiting-'+v.id,'Restore cargo supply for C'+v.id,'No mining mothership assigned to '+name(v.sector)+'.','Assign a miner there or recall and redeploy the cruiser.','expeditions',v.sector?{sector:v.sector}:{});
 else if(v.source?.startsWith('station:')&&!sites.some(s=>'station:'+s.id===v.source&&!s.construction&&(s.sector??'kepler')===v.sector))add('waiting-'+v.id,'Correct pickup source for C'+v.id,'The chosen station is not available in its route sector.','Select a station in the assigned sector or another pickup source.','expeditions');
 }
 if(!i.repeat?.refine)add('refine','Enable continuous refining','Kepler has '+num(i.ore)+' raw ore; automatic refining is off.','Enable continuous refining in N → Stations.','stations');
 if(!auto)add('auto-market','Automate surplus metal sales','Kepler auto-sales are off.','Enable auto-sell surplus metal in N → Stations.','stations');
 if(auto&&i.repeat?.refine&&num(i.metal)<=200&&num(i.ore)<20)add('market-supply','Restore refining supply','Kepler has '+num(i.metal)+' metal and '+num(i.ore)+' ore. Auto-sales preserve 200 metal.','Deliver more ore to Kepler; sales resume when surplus exists.','stations');
 if(!targetStation){
 const site=sites.find(s=>(s.sector??'kepler')!=='kepler')??sites[0];
 if(site){if(site.construction>0||site.station?.remaining>0)add('station-building','Complete station construction','Outpost '+site.id+' has '+Math.ceil(site.construction||site.station.remaining)+'s remaining.','Wait for construction to finish.','stations');else build('station-upgrade','Upgrade Outpost '+site.id,STATION_COST,site,'dock there and upgrade the outpost.','stations',{station:site.id});}
 else if(o.kits)add('deploy','Deploy a remote outpost','One outpost kit aboard.','Travel to a remote sector; deploy [B] at a clear site 1000–3350m from origin.','expeditions',bestSector()?{sector:bestSector()}:{});
 else if(sites.length<12)build('outpost-kit','Prepare a remote outpost',OUTPOST_COST,i,'buy an outpost kit at Kepler.','dock',{tab:'expansion'});
 }else{
 const s=targetStation,station='Station '+s.id;
 if(!s.mining?.drones){
 if(s.local?.droneKits)add('station-drone','Activate '+station+' mining',s.local.droneKits+' local kits available.','Deploy a station mining drone in N → Stations.','stations',{station:s.id});
 else if(s.local?.modules.some(m=>m.kind==='fabricator'&&m.remaining===0)){if(!s.local.autoFabricate)add('station-kits','Produce local drone kits',station+' fabricator is online.','Enable kit production in N → Stations.','stations',{station:s.id});else add('station-kits','Supply local kit production',station+' has '+num(s.metal)+' metal and no kits.','Wait for fabrication or supply 12 metal and 80 CR per kit.','stations',{station:s.id});}
 else if(s.local?.modules.some(m=>m.kind==='fabricator'))add('station-fabricator-building','Complete local fabricator',station+' fabricator is under construction.','Wait for the module, then enable kit production.','stations',{station:s.id});
 else build('station-fabricator','Build a fabricator at '+station,MODULES.fabricator,s,'dock there and build a fabricator.','stations',{station:s.id});
 }
 const h=s.habitation??{habitats:[],support:[],waterReserve:0,oxygenReserve:0};
 if(!h.habitats.length)build('habitat','Build habitation at '+station,HABITAT,s,'build a habitat in N → Stations.','stations',{station:s.id});
 else if(!h.habitats.some(m=>m.remaining===0))add('habitat-building','Complete habitat construction',station+' habitat is under construction.','Wait for completion.','stations',{station:s.id});
 else if(!h.support.length)build('support','Build life support at '+station,SUPPORT,s,'build life support in N → Stations.','stations',{station:s.id});
 else if(!h.support.some(m=>m.remaining===0))add('support-building','Complete life support',station+' life support is under construction.','Wait for completion.','stations',{station:s.id});
 else if(!h.oxygenReserve||!h.waterReserve){const need=!h.oxygenReserve&&h.waterReserve>=9?'Electrolyse 9 reserved water.':num(s.water)>=9?'Reserve 9 local water; keep some reserved after electrolysis.':'Mine ice locally and refine it to water, then reserve 9 water.';
 add('water-oxygen','Stock life support at '+station,'Reserved water '+h.waterReserve+' · oxygen '+h.oxygenReserve+' · available water '+num(s.water)+'.',need,'stations',{station:s.id});}
 }
 if(!items.length&&inhabited&&!bestSector())add('settled','First settlement established','All accessible mining reserves exhausted; '+inhabited.habitation.residents+' residents at Station '+inhabited.id+'.','Preserve supplies and prepare for new construction and sectors.','stations',{station:inhabited.id});
 if(!items.length)add('steady','Maintain the industrial network','No immediate bottleneck detected. Resources remain finite.','Review fleet, stocks and revenue; expand when needed.','stations');
 return {items,milestones};
}
