export const EVENT_LIMIT=250;
export function recordEvent(log,time,category,source,message){
 log.push({time,category,source,message});if(log.length>EVENT_LIMIT)log.splice(0,log.length-EVENT_LIMIT);
}
export function validEvents(log){return Array.isArray(log)&&log.length<=EVENT_LIMIT&&log.every(e=>e&&Number.isFinite(e.time)&&e.time>=0&&['production','logistics','construction','fleet','shipyard'].includes(e.category)&&typeof e.source==='string'&&e.source.length<=100&&typeof e.message==='string'&&e.message.length<=250)}
