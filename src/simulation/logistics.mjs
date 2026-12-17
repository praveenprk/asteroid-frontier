// Route state is independent of the selected UI sector. Missing fields are legacy Kepler saves.
export const sectorName=(k,sectors)=>sectors[k]?.name??'Kepler';
export const berthSector=v=>v.berthSector??'kepler';
export const berthName=(v,sectors)=>v.berthSite?'Station '+v.berthSite+' / '+sectorName(berthSector(v),sectors):sectorName(berthSector(v),sectors);
export const destination=(id,sites=[])=>{
 const site=sites.find(o=>o.id===id&&o.construction===0);
 return site?{sector:site.sector??'kepler',site:site.id,label:'Station '+site.id,stock:site}:{sector:'kepler',site:null,label:'Kepler',stock:null};
};
// Fictional direct travel: same-sector docking takes 1s; inter-sector legs use the longer sector time.
export const travelSeconds=(from,to,sectors)=>from===to?1:Math.max(sectors[from]?.travel??0,sectors[to]?.travel??0);
export function startLeg(v,from,to,site,sectors){v.legFrom=from;v.legTo=to;v.legSite=site??null;v.legDuration=travelSeconds(from,to,sectors);v.remaining=v.legDuration;}
export function land(v){v.berthSector=v.legTo??'kepler';v.berthSite=v.legSite??null;clearLeg(v)}
export function clearLeg(v){delete v.legFrom;delete v.legTo;delete v.legSite;delete v.legDuration;}
export function validRoute(v,sectors,transit){
 const sector=k=>k==='kepler'||Object.hasOwn(sectors,k),site=n=>n==null||Number.isSafeInteger(n)&&n>0;
 if(v.berthSector!==undefined&&!sector(v.berthSector)||!site(v.berthSite))return false;
 if(v.legDuration===undefined)return v.legFrom===undefined&&v.legTo===undefined&&v.legSite===undefined;
 return transit&&sector(v.legFrom)&&sector(v.legTo)&&site(v.legSite)&&Number.isFinite(v.legDuration)&&v.legDuration>0&&v.legDuration<=travelSeconds(v.legFrom,v.legTo,sectors)&&v.remaining<=v.legDuration;
}
export function routePosition(v,phase,sectors){
 if(phase==='idle')return {from:berthSector(v),to:berthSector(v),fraction:1};
 if(phase==='mining'||phase==='collecting')return {from:v.sector,to:v.sector,fraction:1};
 const from=v.legFrom??(phase==='outbound'?'kepler':v.sector),to=v.legTo??(phase==='outbound'?v.sector:'kepler');
 return {from,to,fraction:Math.max(0,Math.min(1,1-v.remaining/(v.legDuration??sectors[v.sector].travel)))};
}
