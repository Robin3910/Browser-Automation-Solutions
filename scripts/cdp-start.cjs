const http = require('http');
const PORT = 59051;
function gj(p){return new Promise((res,rej)=>{http.get({host:'127.0.0.1',port:PORT,path:p},r=>{let b='';r.on('data',c=>b+=c);r.on('end',()=>{try{res(JSON.parse(b))}catch(e){rej(e)}})}).on('error',rej)})}
async function conn(f){const t=(await gj('/json/list')).find(f);const ws=new WebSocket(t.webSocketDebuggerUrl);await new Promise((r,j)=>{ws.addEventListener('open',r);ws.addEventListener('error',j)});let id=0;const p=new Map();ws.addEventListener('message',e=>{const m=JSON.parse(e.data.toString());if(m.id&&p.has(m.id)){p.get(m.id)(m);p.delete(m.id)}});return{ws,ev:(expression)=>new Promise(r=>{const i=++id;p.set(i,m=>r(m.result?.result?.value??{exception:m.result?.exceptionDetails?.text}));ws.send(JSON.stringify({id:i,method:'Runtime.evaluate',params:{expression,returnByValue:true,awaitPromise:true}}))})}}
(async()=>{
const c=await conn(t=>t.url.includes('/panel.html'));
const result=await c.ev(`(async()=>{
  return await new Promise(resolve=>{
    chrome.runtime.sendMessage({type:'START_RUN'}, (r)=>resolve({response:r, error:chrome.runtime.lastError?.message}));
  });
})()`);
console.log(JSON.stringify(result,null,2));c.ws.close();
})().catch(e=>{console.error('ERROR',e.message);process.exit(1)});
