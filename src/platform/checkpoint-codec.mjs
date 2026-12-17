// Lossless compact encoding. Legacy object checkpoints remain readable.
// Feed bytes directly: WebKit can issue internal blob-URL requests for Blob.stream(),
// which are vulnerable to access-control errors when the document is reloading.
function byteStream(bytes){
 return new ReadableStream({start(controller){controller.enqueue(bytes);controller.close()}});
}
export async function encodeCheckpoint(snapshot){
 const plain=new TextEncoder().encode(JSON.stringify(snapshot));
 if(typeof CompressionStream!=='function'||typeof DecompressionStream!=='function')return {snapshot,bytes:plain.byteLength};
 const data=new Uint8Array(await new Response(byteStream(plain).pipeThrough(new CompressionStream('gzip'))).arrayBuffer());
 return data.byteLength<plain.byteLength?{codec:'gzip-json-v1',data,bytes:data.byteLength}:{snapshot,bytes:plain.byteLength};
}
export async function decodeCheckpoint(record){
 if(record===null||record===undefined)return null;
 if(!record.codec)return record;
 if(record.codec!=='gzip-json-v1')throw new Error('Unknown checkpoint encoding');
 if(typeof DecompressionStream!=='function')throw new Error('Browser cannot decode compressed checkpoint');
 const plain=await new Response(byteStream(record.data instanceof Uint8Array?record.data:new Uint8Array(record.data)).pipeThrough(new DecompressionStream('gzip'))).text();
 return {revision:record.revision,snapshot:JSON.parse(plain),bytes:record.bytes};
}
