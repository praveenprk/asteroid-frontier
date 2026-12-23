// Finite, hand-written sites. Positions derive from stable IDs, so only recovered IDs are saved.
const site=(id,sector,kind,title,reward,text)=>Object.freeze({id,sector,kind,title,reward,text});
export const DISCOVERIES=Object.freeze([
 site('k1','kepler','probe','Survey probe Halden-3',120,'Its last transmission was queued, never sent: "Belt density higher than modelled. Recommend a permanent station." Dated eleven years before Kepler was funded.'),
 site('k2','kepler','derelict','Tug Patient Margin',180,'No breach, no fire. The crew parked her, shut each system down in order and left the galley clean. The logbook ends with a grocery list.'),
 site('k3','kepler','crystal','Resonant growth',220,'It rings at the same pitch your mining beam does. Not similar. The same. Somebody tuned the beam to match, and never wrote down why.'),
 site('k4','kepler','derelict','Ore barge Lakshmi Row',240,'Cargo manifest lists forty tonnes of nickel. The hold contains forty tonnes of nickel. Nobody ever came to claim it.'),
 site('k5','kepler','probe','Relay buoy 9',160,'Still relaying. It has repeated one engineer’s test phrase every ninety seconds for six years: "If you can hear this, the hard part is done."'),
 site('k6','kepler','crystal','The Lattice',320,'Growth rings date it younger than the station. Whatever seeded it arrived after you did.'),
 site('k7','kepler','derelict','Prospector 001',420,'Same hull class as yours. Same registry prefix. The number stamped on the keel is one lower than your own.'),
 site('k8','kepler','probe','Marker stone',500,'A machined plate, bolted to nothing: THE FRONTIER IS NOT A PLACE. IT IS WHOEVER IS STILL BUILDING.'),
 site('bennu1','bennu','probe','Sample canister',300,'Sealed, labelled for return to Earth, and missed by its pickup. The dust inside is older than the Sun’s planets.'),
 site('mars1','mars','derelict','Phobos ferry',340,'Ticket stubs drift in the cabin. Every one is a return.'),
 site('ceres1','ceres','crystal','Brine bloom',360,'Salt structures that fold like leaves. The survey team’s only note reads: "Do not sell this one."'),
 site('psyche1','psyche','derelict','Foundry skiff',420,'Her crew tried to cast a bell from raw asteroid iron. It is still aboard, and it is very nearly perfect.'),
 site('trojans1','trojans','probe','Long-baseline antenna',460,'Pointed away from every inhabited world. The receiver is on. The log is empty, but someone kept checking it.'),
 site('mercury1','mercury','derelict','Sunshade hauler',400,'The shade failed years ago. The paint on one side is white; on the other there is no paint.'),
 site('venus1','venus','probe','Cloud-deck balloon',380,'It climbed until the air ran out, then kept going. Nobody has explained the second part.'),
 site('luna1','luna','derelict','Commuter shuttle 88',320,'A child’s drawing is taped beside the airlock: a small blue circle, labelled HOME, and an arrow pointing out.'),
 site('saturn1','saturn','crystal','Ring-shard choir',560,'Ice splinters orbit each other in a stable knot. The mathematics says it should last another nine hundred years.'),
 site('uranus1','uranus','probe','Tilted observer',620,'It was launched sideways by mistake, and is the only instrument that ever saw the pole.'),
 site('neptune1','neptune','derelict','Survey ship Far Enough',700,'The final entry is a vote. Turn back: two. Continue: five. She is pointing outwards.'),
 site('kuiper1','kuiper','crystal','The First Seed',1000,'The same lattice, the same pitch, and vastly older. Everything you found near Kepler grew from a piece of this.')
]);
export const SCAN=Object.freeze({range:1500,speed:950,cooldown:5,hold:2.2,reach:120});
export const newDiscoveries=()=>({found:[]});
export function sitePosition(d){
 let h=2166136261;for(const c of d.id+d.sector)h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;h^=h>>>13;h=Math.imul(h,1540483477)>>>0;
 const angle=(h&65535)/65536*Math.PI*2,distance=700+((h>>>16)&65535)/65536*2300;return {x:Math.cos(angle)*distance,y:Math.sin(angle)*distance};
}
export const sectorSites=(s,sector)=>DISCOVERIES.filter(d=>d.sector===sector&&!s.found.includes(d.id)).map(d=>({...d,...sitePosition(d)}));
export function claimDiscovery(s,p,id,sector){
 const d=DISCOVERIES.find(d=>d.id===id);if(!d||d.sector!==sector||s.found.includes(id))return null;const q=sitePosition(d);
 if(Math.hypot(q.x-p.x,q.y-p.y)>SCAN.reach||!Number.isSafeInteger(p.credits+d.reward))return null;
 s.found.push(id);p.credits+=d.reward;return d;
}
export const validDiscoveries=s=>!!s&&Array.isArray(s.found)&&new Set(s.found).size===s.found.length&&s.found.every(id=>DISCOVERIES.some(d=>d.id===id));
