import {emptyMaterials,moveMaterials,validMaterials} from './materials.mjs';
// Fictional fixed market prices. Settlement occurs only when inventory leaves the network.
export const PRICES=Object.freeze({ore:5,metal:10,ceramic:12,water:6,carbonFeed:8});
export const AUTO={seconds:30,reserve:200,batch:20};
const int=n=>Number.isSafeInteger(n)&&n>=0;
const sourceId=s=>typeof s==='string'&&/^(kepler|station-[1-9][0-9]*)$/.test(s);
export const portKey=id=>id==null?'kepler':'station-'+id;
export function stockTarget(e,id,kind){return e?.targets?.[id]?.[kind]??null}
export function setStockTarget(e,id,kind,value){
 if(!sourceId(id)||!Object.hasOwn(PRICES,kind)||value!==null&&(!int(value)||value>1000000))return false;
 if(value===null){if(e.targets?.[id])delete e.targets[id][kind];return true}
 e.targets??={};e.targets[id]??={};e.targets[id][kind]=value;return true;
}
export function validTargets(e){return e.targets===undefined||!!e.targets&&typeof e.targets==='object'&&!Array.isArray(e.targets)&&Object.entries(e.targets).every(([id,t])=>sourceId(id)&&t&&typeof t==='object'&&!Array.isArray(t)&&Object.entries(t).every(([k,n])=>Object.hasOwn(PRICES,k)&&int(n)&&n<=1000000))}
export function stockNeeds(e,sources,cruisers=[]){const rows=[];for(const {id,stock} of sources)for(const [kind,target] of Object.entries(e.targets?.[id]??{})){const inbound=cruisers.filter(v=>v.freight?.kind===kind&&v.phase==='return'&&portKey(v.legSite)===id).reduce((n,v)=>n+v.cargo,0);rows.push({id,kind,target,stock:stock[kind]??0,inbound,deficit:Math.max(0,target-(stock[kind]??0)-inbound)})}return rows}
export function validSales(e){return e.salesBySource===undefined||e.salesBySource&&typeof e.salesBySource==='object'&&!Array.isArray(e.salesBySource)&&Object.entries(e.salesBySource).every(([id,n])=>sourceId(id)&&n&&int(n.gross)&&int(n.count))&&Object.values(e.salesBySource).reduce((n,v)=>n+v.gross,0)<=e.gross&&Object.values(e.salesBySource).reduce((n,v)=>n+v.count,0)<=e.count}
export function newEconomy(){return {gross:0,count:0,last:null,auto:[],clock:0}}
export function validEconomy(e){return !!e&&validTargets(e)&&validSales(e)&&int(e.gross)&&int(e.count)&&Array.isArray(e.auto)&&e.auto.every(sourceId)&&new Set(e.auto).size===e.auto.length&&Number.isFinite(e.clock)&&e.clock>=0&&e.clock<AUTO.seconds&&(e.count===0?e.last===null&&e.gross===0:!!e.last&&sourceId(e.last.source)&&Object.hasOwn(PRICES,e.last.kind)&&int(e.last.amount)&&e.last.amount>0&&e.last.credits===e.last.amount*PRICES[e.last.kind]&&int(e.last.credits)&&e.gross>=e.last.credits)}
export function recordSale(e,source,kind,amount){if(!sourceId(source)||!Object.hasOwn(PRICES,kind)||!int(amount)||!amount)return false;const credits=amount*PRICES[kind];if(!int(credits)||!int(e.gross+credits)||!int(e.count+1))return false;e.gross+=credits;e.count++;e.salesBySource??={};const account=e.salesBySource[source]??={gross:0,count:0};account.gross+=credits;account.count++;e.last={source,kind,amount,credits};return true}
export function sellStock(e,p,stock,source,kind,amount){if(!Object.hasOwn(PRICES,kind)||!sourceId(source)||!int(amount)||!amount||!int(stock[kind])||stock[kind]<amount||!int(p.credits+amount*PRICES[kind]))return false;if(kind==='ore'&&!validMaterials(stock.materials,stock.ore))return false;if(!recordSale(e,source,kind,amount))return false;if(kind==='ore')moveMaterials(stock.materials,emptyMaterials(),amount);stock[kind]-=amount;p.credits+=e.last.credits;return true}
export function toggleAuto(e,source){if(!sourceId(source))return false;if(e.auto.includes(source))e.auto=e.auto.filter(x=>x!==source);else e.auto.push(source);return true}
export function advanceMarket(e,p,sources,dt,event=()=>{}){if(!Number.isFinite(dt)||dt<=0)return;e.clock+=dt;if(e.clock<AUTO.seconds)return;e.clock%=AUTO.seconds;for(const {id,stock} of sources){if(!e.auto.includes(id))continue;const amount=Math.min(AUTO.batch,Math.max(0,stock.metal-(stockTarget(e,id,'metal')??AUTO.reserve)));if(amount&&sellStock(e,p,stock,id,'metal',amount))event(e.last)}}
