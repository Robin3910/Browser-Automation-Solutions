const http=require('http');const PORT=59051;const EXT='oepmeebkdiilkndapchedfnohpekbife';
function gj(p){return new Promise((res,rej)=>{http.get({host:'127.0.0.1',port:PORT,path:p},r=>{let b='';r.on('data',c=>b+=c);r.on('end',()=>{try{res(JSON.parse(b))}catch(e){rej(e)}})}).on('error',rej)})}
async function cn(f){const t=(await gj('/json/list')).find(f);const ws=new WebSocket(t.webSocketDebuggerUrl);await new Promise((r,j)=>{ws.addEventListener('open',r);ws.addEventListener('error',j)});let i=0;const p=new Map();ws.addEventListener('message',e=>{const m=JSON.parse(e.data.toString());if(m.id&&p.has(m.id)){p.get(m.id)(m);p.delete(m.id)}});return{ws,ev:x=>new Promise(r=>{const id=++i;p.set(id,m=>r(m.result?.result?.value??{exception:m.result?.exceptionDetails?.text}));ws.send(JSON.stringify({id,method:'Runtime.evaluate',params:{expression:x,returnByValue:true,awaitPromise:true}}))})}}
(async()=>{const c=await cn(t=>t.type==='service_worker'&&t.url.includes(EXT));
const d=await c.ev(`(async()=>{
 const st=(await chrome.storage.session.get('runtimeState')).runtimeState;
 const q=(st.queue||[]).map(x=>x.cardHash);
 const ck=Object.keys(st.cardsCache||{});
 const proc=st.processed||[];
 return {
  queueLen:q.length, cacheLen:ck.length, processedLen:proc.length,
  queueSample:q.slice(0,5),
  cacheSample:ck.slice(0,5),
  queueInCache:q.filter(h=>ck.includes(h)).length,
  queueNotInCache:q.filter(h=>!ck.includes(h)).length,
  queueInProcessed:q.filter(h=>proc.includes(h)).length,
  state:st.state, summary:st.summary,
 };
})()`);
console.log(JSON.stringify(d,null,2));c.ws.close();})().catch(e=>{console.error('ERROR',e.message);process.exit(1)});
