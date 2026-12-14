const http=require('http');const PORT=59051;const EXT='oepmeebkdiilkndapchedfnohpekbife';
function gj(p){return new Promise((res,rej)=>{http.get({host:'127.0.0.1',port:PORT,path:p},r=>{let b='';r.on('data',c=>b+=c);r.on('end',()=>{try{res(JSON.parse(b))}catch(e){rej(e)}})}).on('error',rej)})}
async function cn(f){const t=(await gj('/json/list')).find(f);const ws=new WebSocket(t.webSocketDebuggerUrl);await new Promise((r,j)=>{ws.addEventListener('open',r);ws.addEventListener('error',j)});let i=0;const p=new Map();ws.addEventListener('message',e=>{const m=JSON.parse(e.data.toString());if(m.id&&p.has(m.id)){p.get(m.id)(m);p.delete(m.id)}});return{ws,ev:x=>new Promise(r=>{const id=++i;p.set(id,m=>r(m.result?.result?.value??{exception:m.result?.exceptionDetails?.text}));ws.send(JSON.stringify({id,method:'Runtime.evaluate',params:{expression:x,returnByValue:true,awaitPromise:true}}))})}}
(async()=>{const c=await cn(t=>t.type==='service_worker'&&t.url.includes(EXT));
const d=await c.ev(`(async()=>{
 const db=await new Promise((res,rej)=>{const r=indexedDB.open('xhs-ai-companion');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});
 const all=await new Promise(res=>{const q=db.transaction('decisions','readonly').objectStore('decisions').getAll();q.onsuccess=()=>res(q.result)});
 const sorted=all.sort((a,b)=>(b.createdAt||'').localeCompare(a.createdAt||''));
 const actions=await new Promise(res=>{const q=db.transaction('actions','readonly').objectStore('actions').getAll();q.onsuccess=()=>res(q.result)});
 const drafts=await new Promise(res=>{const q=db.transaction('drafts','readonly').objectStore('drafts').getAll();q.onsuccess=()=>res(q.result)});
 return {
  latestDecisions:sorted.slice(0,3).map(x=>({keys:Object.keys(x), sample:JSON.stringify(x).slice(0,500)})),
  actionsCount:actions.length, latestActions:actions.slice(-5).map(x=>({action:x.action,outcome:x.outcome,at:x.createdAt})),
  draftsCount:drafts.length, latestDrafts:drafts.slice(-3).map(x=>({title:x.title?.slice(0,20),status:x.status})),
 };
})()`);
console.log(JSON.stringify(d,null,2));c.ws.close();})().catch(e=>{console.error('ERROR',e.message);process.exit(1)});
