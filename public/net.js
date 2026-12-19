// Gives the game the same multiplayer calls it uses on Claude, backed by this site's own server.
(function(){
  if(location.protocol==='file:')return; // opened from a downloaded file: play solo, no server
  let ws,me=null,ready,rooms=new Map(),queue=[];
  function connect(){
    ready=new Promise(res=>{
      ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host);
      ws.onmessage=e=>{let m;try{m=JSON.parse(e.data)}catch(x){return}
        if(m.t==='hello'){me=m.id;res();for(const r of rooms.values())r._rejoin();return}
        const r=rooms.get(m.room);if(!r)return;
        if(m.t==='peers'){r._peers=new Map(m.peers.filter(p=>p.peer!==me).map(p=>[p.peer,p.presence]));r._fire([])}
        else if(m.t==='peer'){r._peers.set(m.peer,m.presence);r._fire([])}
        else if(m.t==='left'){r._peers.delete(m.peer);r._fire([{peer:m.peer}])}};
      ws.onclose=()=>{me=null;for(const r of rooms.values()){r._peers.clear();r._fire([])}setTimeout(connect,2000)};
    });
  }
  connect();
  const out=m=>{if(ws&&ws.readyState===1)ws.send(JSON.stringify(m))};
  function makeRoom(name){
    const r={_peers:new Map(),_cbs:[],_mine:{},
      _fire(left){const v={peers:r.peers(),left};for(const f of r._cbs)try{f(v)}catch(e){}},
      _rejoin(){out({t:'join',room:name});if(Object.keys(r._mine).length)out({t:'presence',room:name,p:r._mine})},
      presence(p){Object.assign(r._mine,p);out({t:'presence',room:name,p});return Promise.resolve()},
      peers(){return[{peer:me||'me',sameTab:true,kind:'viewer',presence:r._mine},...[...r._peers].map(([k,v])=>({peer:k,kind:'viewer',presence:v}))]},
      onPeers(fn){r._cbs.push(fn);fn({peers:r.peers(),left:[]})},
      emit(){},on(){},
      join(n){return ready.then(()=>{if(rooms.has(n))return rooms.get(n);const x=makeRoom(n);rooms.set(n,x);x._rejoin();return x})},
      leave(){out({t:'leave',room:name});rooms.delete(name);return Promise.resolve()}};
    return r;
  }
  window.claude={use(n){if(n!=='room')return Promise.resolve(null);
    return ready.then(()=>{if(!rooms.has('main')){const r=makeRoom('main');rooms.set('main',r);r._rejoin()}return rooms.get('main')})}};
})();
