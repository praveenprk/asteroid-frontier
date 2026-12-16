// Fictional mass-unit recipes inspired by asteroid composition, not measured reserves.
export const MATERIALS=['mixed','iron','nickel','silicate','ice','carbon'];
export const emptyMaterials=()=>Object.fromEntries(MATERIALS.map(k=>[k,0]));
export function materialFor(sector,a){const n=Math.abs(Math.floor(a.x*17+a.y*31))%100;const profiles={kepler:[45,60,90,95],bennu:[10,15,45,60],mars:[30,40,85,95],ceres:[10,15,40,85],psyche:[65,90,97,98],trojans:[10,15,50,65]};const q=profiles[sector]??profiles.kepler;return n<q[0]?'iron':n<q[1]?'nickel':n<q[2]?'silicate':n<q[3]?'ice':'carbon'}
export function validMaterials(m,total){return !!m&&MATERIALS.every(k=>Number.isSafeInteger(m[k])&&m[k]>=0)&&MATERIALS.reduce((n,k)=>n+m[k],0)===total}
export function migrateMaterials(m,total){if(m!==undefined){if(!validMaterials(m,total))throw Error('Invalid material inventory');return m}return {...emptyMaterials(),mixed:total}}
export function moveMaterials(from,to,n){if(!Number.isSafeInteger(n)||n<0||MATERIALS.reduce((s,k)=>s+from[k],0)<n)throw Error('Insufficient material');const moved=emptyMaterials();for(const k of MATERIALS){const q=Math.min(n,from[k]);from[k]-=q;to[k]+=q;moved[k]=q;n-=q}return moved}
export function refineMaterials(input){const out={metal:0,water:0,ceramic:0,carbonFeed:0,waste:0};for(const k of MATERIALS){const n=input[k];const yieldN=Math.floor(n*(k==='mixed'?.6:k==='iron'||k==='nickel'?.8:.7));const key=k==='ice'?'water':k==='silicate'?'ceramic':k==='carbon'?'carbonFeed':'metal';out[key]+=yieldN;out.waste+=n-yieldN}return out}
