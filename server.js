// 'Touille game server: serves the game and relays live player state between everyone online.
const http=require('http'),fs=require('fs'),path=require('path'),{WebSocketServer}=require('ws');
const PORT=process.env.PORT||3000,PUB=path.join(__dirname,'public');
const server=http.createServer((req,res)=>{
  let p=decodeURIComponent((req.url||'/').split('?')[0]);if(p==='/')p='/index.html';
  const f=path.join(PUB,path.normalize(p).replace(/^(\.\.[\/\\])+/,''));
  if(!f.startsWith(PUB))return res.writeHead(403).end();
  fs.readFile(f,(e,d)=>{if(e)return res.writeHead(404).end('Not found');
    const ext=path.extname(f);res.writeHead(200,{'Content-Type':{'.html':'text/html; charset=utf-8','.js':'text/javascript','.png':'image/png'}[ext]||'application/octet-stream'});res.end(d)});
});
const wss=new WebSocketServer({server,maxPayload:8192});
const rooms=new Map(); // name -> Map(peerId -> {ws, presence})
const okRoom=n=>typeof n==='string'&&/^[a-z0-9][a-z0-9_.-]{0,47}$/.test(n);
let nextId=1;
function send(ws,m){if(ws.readyState===1)ws.send(JSON.stringify(m))}
function peersOf(name){const r=rooms.get(name);return r?[...r].map(([id,v])=>({peer:id,presence:v.presence})):[]}
function broadcast(name,m,except){const r=rooms.get(name);if(r)for(const[id,v]of r)if(id!==except)send(v.ws,m)}
wss.on('connection',ws=>{
  const id='p'+(nextId++).toString(36)+Math.random().toString(36).slice(2,6);
  const mine=new Set();let budget=40,last=Date.now();
  send(ws,{t:'hello',id});
  ws.on('message',buf=>{
    const now=Date.now();budget=Math.min(40,budget+(now-last)/1000*30);last=now;if(budget<1)return;budget--;
    let m;try{m=JSON.parse(buf)}catch(e){return}
    if(!m||!okRoom(m.room))return;
    if(m.t==='join'){if(mine.size>=4&&!mine.has(m.room))return;
      if(!rooms.has(m.room))rooms.set(m.room,new Map());const r=rooms.get(m.room);
      if(!r.has(id)){if(r.size>=200)return;r.set(id,{ws,presence:{}});mine.add(m.room)}
      send(ws,{t:'peers',room:m.room,peers:peersOf(m.room)});broadcast(m.room,{t:'peer',room:m.room,peer:id,presence:{}},id)}
    else if(m.t==='presence'){const r=rooms.get(m.room);if(!r||!r.has(id)||typeof m.p!=='object'||!m.p)return;
      const cur=r.get(id);Object.assign(cur.presence,m.p);if(JSON.stringify(cur.presence).length>4096){cur.presence={}}
      broadcast(m.room,{t:'peer',room:m.room,peer:id,presence:cur.presence},id)}
    else if(m.t==='leave')leave(m.room);
  });
  function leave(name){const r=rooms.get(name);if(!r||!r.delete(id))return;mine.delete(name);if(!r.size)rooms.delete(name);broadcast(name,{t:'left',room:name,peer:id})}
  ws.on('close',()=>{for(const n of[...mine])leave(n)});
});
setInterval(()=>{for(const ws of wss.clients){if(ws.dead){ws.terminate();continue}ws.dead=true;ws.ping()}},30000);
wss.on('connection',ws=>ws.on('pong',()=>ws.dead=false));
server.listen(PORT,()=>console.log("'Touille running on port "+PORT));
