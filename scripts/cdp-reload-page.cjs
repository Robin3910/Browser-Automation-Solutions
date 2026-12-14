const http=require('http');const PORT=59051;
function gj(p){return new Promise((res,rej)=>{http.get({host:'127.0.0.1',port:PORT,path:p},r=>{let b='';r.on('data',c=>b+=c);r.on('end',()=>{try{res(JSON.parse(b))}catch(e){rej(e)}})}).on('error',rej)})}
async function cn(t){const ws=new WebSocket(t.webSocketDebuggerUrl);await new Promise((r,j)=>{ws.addEventListener('open',r);ws.addEventListener('error',j)});let i=0;const p=new Map();ws.addEventListener('message',e=>{const m=JSON.parse(e.data.toString());if(m.id&&p.has(m.id)){p.get(m.id)(m);p.delete(m.id)}});return{ws,send:(method,params={})=>new Promise(r=>{const id=++i;p.set(id,m=>r(m.result));ws.send(JSON.stringify({id,method,params}))})}}
(async()=>{
 const ts=await gj('/json/list');
 const page=ts.find(t=>t.type==='page'&&t.url.includes('xiaohongshu.com'));
 if(!page){console.log('no XHS page');return}
 const c=await cn(page);
 await c.send('Page.enable');
 await c.send('Page.reload',{ignoreCache:true});
 console.log('reloaded',page.url);
 c.ws.close();
})().catch(e=>{console.error('ERROR',e.message);process.exit(1)});
