const http=require('http');const PORT=59051;
function gj(p){return new Promise((res,rej)=>{http.get({host:'127.0.0.1',port:PORT,path:p},r=>{let b='';r.on('data',c=>b+=c);r.on('end',()=>{try{res(JSON.parse(b))}catch(e){rej(e)}})}).on('error',rej)})}
async function cn(f){const t=(await gj('/json/list')).find(f);const ws=new WebSocket(t.webSocketDebuggerUrl);await new Promise((r,j)=>{ws.addEventListener('open',r);ws.addEventListener('error',j)});let i=0;const p=new Map();ws.addEventListener('message',e=>{const m=JSON.parse(e.data.toString());if(m.id&&p.has(m.id)){p.get(m.id)(m);p.delete(m.id)}});return{ws,ev:x=>new Promise(r=>{const id=++i;p.set(id,m=>r(m.result?.result?.value??{exception:m.result?.exceptionDetails?.text}));ws.send(JSON.stringify({id,method:'Runtime.evaluate',params:{expression:x,returnByValue:true,awaitPromise:true}}))})}}
async function send(type){const c=await cn(t=>t.url.includes('/panel.html'));const r=await c.ev(`new Promise(res=>chrome.runtime.sendMessage({type:'${type}'},r=>res({response:r,error:chrome.runtime.lastError?.message})))`);c.ws.close();return r}
async function status(){const c=await cn(t=>t.type==='service_worker'&&t.url.includes('oepmeebkdiilkndapchedfnohpekbife'));const s=await c.ev(`(async()=>{const st=(await chrome.storage.session.get('runtimeState')).runtimeState;return {state:st?.state,reason:st?.reason,summary:st?.summary,lastEvents:(st?.events||[]).slice(-4).map(e=>e.message)}})()`);c.ws.close();return s}
(async()=>{
 console.log('BEFORE', JSON.stringify(await status()));
 console.log('START', JSON.stringify(await send('START_RUN')));
 await new Promise(r=>setTimeout(r,2500));
 console.log('AFTER START 2.5s', JSON.stringify(await status()));
 console.log('STOP', JSON.stringify(await send('STOP_RUN')));
 console.log('AFTER STOP', JSON.stringify(await status()));
 await new Promise(r=>setTimeout(r,10000));
 console.log('AFTER STOP 10s', JSON.stringify(await status()));
})().catch(e=>{console.error('ERROR',e.message);process.exit(1)});
