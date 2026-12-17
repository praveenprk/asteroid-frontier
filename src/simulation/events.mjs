export const EVENT_LIMIT=250;
export function recordEvent(log,time,category,source,message){
 log.push({time,category,source,message});while(log.length>EVENT_LIMIT){const i=log.findIndex(e=>!["history","alert"].includes(e.category));log.splice(i<0?0:i,1);}
}
export function validEvents(log){return Array.isArray(log)&&log.length<=EVENT_LIMIT&&log.every(e=>e&&Number.isFinite(e.time)&&e.time>=0&&['production','logistics','construction','fleet','shipyard','history','alert'].includes(e.category)&&typeof e.source==='string'&&e.source.length<=100&&typeof e.message==='string'&&e.message.length<=250)}

