const http = require('http');
const PORT = 59051;
const EXT_ID = 'oepmeebkdiilkndapchedfnohpekbife';
function gj(p){return new Promise((res,rej)=>{http.get({host:'127.0.0.1',port:PORT,path:p},r=>{let b='';r.on('data',c=>b+=c);r.on('end',()=>{try{res(JSON.parse(b))}catch(e){rej(e)}})}).on('error',rej)})}
async function conn(f){const t=(await gj('/json/list')).find(f);const ws=new WebSocket(t.webSocketDebuggerUrl);await new Promise((r,j)=>{ws.addEventListener('open',r);ws.addEventListener('error',j)});let id=0;const p=new Map();ws.addEventListener('message',e=>{const m=JSON.parse(e.data.toString());if(m.id&&p.has(m.id)){p.get(m.id)(m);p.delete(m.id)}});return{ws,ev:(expression)=>new Promise(r=>{const i=++id;p.set(i,m=>r(m.result?.result?.value??{exception:m.result?.exceptionDetails?.text}));ws.send(JSON.stringify({id:i,method:'Runtime.evaluate',params:{expression,returnByValue:true,awaitPromise:true}}))})}}
(async()=>{
const c=await conn(t=>t.type==='service_worker'&&t.url.includes(EXT_ID));
const d=await c.ev(`(async()=>{
  // 直接改 storage.local config（保持其它字段不变）
  const cfg=(await chrome.storage.local.get('config')).config;
  cfg.task.maxCardsPerSession = 100;
  await chrome.storage.local.set({config:cfg});
  return {maxCardsPerSession:cfg.task.maxCardsPerSession};
})()`);
console.log(JSON.stringify(d,null,2));c.ws.close();
})().catch(e=>{console.error('ERROR',e.message);process.exit(1)});
