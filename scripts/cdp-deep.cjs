const http = require('http');
const PORT = 59051;
const EXT_ID = 'oepmeebkdiilkndapchedfnohpekbife';
function getJson(p){return new Promise((res,rej)=>{http.get({host:'127.0.0.1',port:PORT,path:p},r=>{let b='';r.on('data',c=>b+=c);r.on('end',()=>{try{res(JSON.parse(b))}catch(e){rej(e)}})}).on('error',rej)})}
async function conn(filter){const t=(await getJson('/json/list')).find(filter);const ws=new WebSocket(t.webSocketDebuggerUrl);await new Promise((r,j)=>{ws.addEventListener('open',r);ws.addEventListener('error',j)});let id=0;const p=new Map();ws.addEventListener('message',e=>{const m=JSON.parse(e.data.toString());if(m.id&&p.has(m.id)){p.get(m.id)(m);p.delete(m.id)}});return{ws,send:(method,params={})=>new Promise(r=>{const i=++id;p.set(i,r);ws.send(JSON.stringify({id:i,method,params}))})}}
async function ev(c,e){const r=await c.send('Runtime.evaluate',{expression:e,returnByValue:true,awaitPromise:true});return r.result?.result?.value??{exception:r.result?.exceptionDetails?.text}}
(async()=>{
const c=await conn(t=>t.type==='service_worker'&&t.url.includes(EXT_ID));
const d=await ev(c,`(async()=>{
 const cfg=(await chrome.storage.local.get('config')).config;
 const st=(await chrome.storage.session.get('runtimeState')).runtimeState;
 return {
  task:{autoContinue:cfg.task?.autoContinue,loopFeed:cfg.task?.loopFeed,scrollPauseMs:cfg.task?.scrollPauseMs,actionPauseMs:cfg.task?.actionPauseMs},
  queueLen:st?.queue?.length,
  cacheKeys:Object.keys(st?.cardsCache||{}).length,
  processedLen:st?.processed?.length,
  activeAction:st?.activeAction,
  pendingActions:st?.pendingActions,
  completedRounds:st?.completedRounds,
  emptyScrolls:st?.emptyScrolls,
  allEvents:(st?.events||[]).map(e=>e.at.slice(11,19)+' '+e.type+': '+e.message),
 };
})()`);
console.log(JSON.stringify(d,null,2));c.ws.close();
})().catch(e=>{console.error('ERROR',e.message);process.exit(1)});
