// Schematic solar-system lanes. This is map geometry, not an orbital propagator.
export const SOLAR_CENTER=Object.freeze({x:360,y:190});
export const SOLAR_NODES=Object.freeze([
 {id:'bennu',x:278,y:220},{id:'mars',x:430,y:142},{id:'ceres',x:213,y:95},{id:'psyche',x:532,y:252},{id:'trojans',x:603,y:77},{id:'kepler',x:80,y:320},
 {id:'mercury',x:355,y:110},{id:'venus',x:440,y:225},{id:'luna',x:260,y:150},{id:'saturn',x:560,y:315},{id:'uranus',x:665,y:205},{id:'neptune',x:100,y:110},{id:'kuiper',x:300,y:45}
].map(Object.freeze));
const point=k=>SOLAR_NODES.find(n=>n.id===k);
export function lanePoint(from,to,fraction){
 const a=point(from),b=point(to);if(!a||!b)return null;
 const t=Math.max(0,Math.min(1,Number.isFinite(fraction)?fraction:0));
 if(t===0||from===to)return {x:a.x,y:a.y};if(t===1)return {x:b.x,y:b.y};
 const c=SOLAR_CENTER,ra=Math.hypot(a.x-c.x,a.y-c.y),rb=Math.hypot(b.x-c.x,b.y-c.y);
 const aa=Math.atan2(a.y-c.y,a.x-c.x),ab=Math.atan2(b.y-c.y,b.x-c.x);
 let delta=ab-aa;while(delta>Math.PI)delta-=Math.PI*2;while(delta<-Math.PI)delta+=Math.PI*2;
 const angle=aa+delta*t,r=Math.min(ra+(rb-ra)*t,340/Math.max(.0001,Math.abs(Math.cos(angle))),169.99/Math.max(.0001,Math.abs(Math.sin(angle))));
 return {x:c.x+r*Math.cos(angle),y:c.y+r*Math.sin(angle)};
}
export function laneSamples(from,to,steps=48){if(!point(from)||!point(to)||from===to)return [];return Array.from({length:steps+1},(_,i)=>lanePoint(from,to,i/steps))}
export function laneHeading(from,to,t){const a=lanePoint(from,to,Math.max(0,t-.004)),b=lanePoint(from,to,Math.min(1,t+.004));return a&&b?Math.atan2(b.y-a.y,b.x-a.x):0}
