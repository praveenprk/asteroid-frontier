// Stable, deterministic layout for existing facilities; no save migration required.
export function facilityPosition(id){
 const index=id-1,ring=Math.floor(index/8),angle=-Math.PI/2+(index%8)*Math.PI/4;
 const radius=235+ring*150;
 return {x:Math.cos(angle)*radius,y:Math.sin(angle)*radius};
}
export function facilityAt(facilities,x,y,radius=48){
 return facilities.find(f=>{const p=facilityPosition(f.id);return Math.hypot(p.x-x,p.y-y)<=radius})??null;
}
