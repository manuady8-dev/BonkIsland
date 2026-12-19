/* Game: base comune dei giochi 3D (scena, input, camera, multiplayer, avatar). Richiede three r128, net.js, profile.js */
window.Game={create(o){
const T=THREE,P=Profile.get(),cv=document.createElement('canvas');
document.body.appendChild(cv);cv.style.cssText='position:fixed;inset:0;width:100%;height:100%';
document.body.style.cssText='margin:0;overflow:hidden;background:#000;font:14px system-ui;user-select:none;-webkit-user-select:none';
const R=new T.WebGLRenderer({canvas:cv,antialias:true}),S=new T.Scene(),C=new T.PerspectiveCamera(70,1,.1,600);
S.background=new T.Color(o.sky||0x9bd7ff);S.add(new T.HemisphereLight(0xffffff,0x556655,1));
const sun=new T.DirectionalLight(0xffffff,.8);sun.position.set(30,60,20);S.add(sun);
const rs=()=>{R.setSize(innerWidth,innerHeight,false);C.aspect=innerWidth/innerHeight;C.updateProjectionMatrix()};addEventListener('resize',rs);rs();
const ui=document.createElement('div');ui.style.cssText='position:fixed;left:50%;top:10px;transform:translateX(-50%);color:#fff;text-shadow:0 1px 3px #000;font-weight:700;text-align:center;pointer-events:none;z-index:8;max-width:90vw';
const mid=document.createElement('div');mid.style.cssText='position:fixed;left:0;right:0;top:35%;text-align:center;color:#fff;font:900 clamp(22px,5vw,44px) system-ui;-webkit-text-stroke:2px #000;paint-order:stroke fill;pointer-events:none;z-index:8';
const hint=document.createElement('div');hint.style.cssText='position:fixed;left:50%;bottom:16px;transform:translateX(-50%);background:#000a;color:#fff;padding:8px 14px;border-radius:10px;z-index:8;pointer-events:none;text-align:center';
document.body.append(ui,mid,hint);
const G={T,S,C,R,cv,P,keys:{},solids:[],ups:[],remotes:{},extra:{},room:null,mdx:0,mdy:0,locked:false,joinT:Date.now(),t:0};
const mat=c=>new T.MeshLambertMaterial({color:c});G.mat=mat;
G.box=(w,h,d,c,x,y,z,solid)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),mat(c));m.position.set(x,y,z);S.add(m);if(solid)G.solids.push({a:[x-w/2,y-h/2,z-d/2],b:[x+w/2,y+h/2,z+d/2]});return m};
G.hud=h=>ui.innerHTML=h;G.msg=(t,ms)=>{mid.textContent=t;clearTimeout(G._m);if(ms)G._m=setTimeout(()=>mid.textContent='',ms)};
G.hint=h=>hint.innerHTML=h;
// avatar
G.avatar=(col,name)=>{const g=new T.Group();g.rotation.order='YXZ';const sh=mat(col),sk=mat(0xf4c28a),pn=mat(0x34495e);
 const mk=(w,h,d,m,x,y,z)=>{const b=new T.Mesh(new T.BoxGeometry(w,h,d),m);b.position.set(x,y,z);g.add(b);return b};
 mk(.8,.9,.4,sh,0,1.15,0);const la=mk(.3,.8,.3,sk,-.55,1.2,0),ra=mk(.3,.8,.3,sk,.55,1.2,0);mk(.35,.8,.35,pn,-.2,.4,0);mk(.35,.8,.35,pn,.2,.4,0);
 const hd=new T.Mesh(new T.SphereGeometry(.32,16,12),sk);hd.position.y=1.9;g.add(hd);mk(.08,.08,.05,mat(0x111111),-.12,1.95,.3);mk(.08,.08,.05,mat(0x111111),.12,1.95,.3);
 const c=document.createElement('canvas');c.width=256;c.height=64;const x=c.getContext('2d');x.font='bold 30px system-ui';x.textAlign='center';x.fillStyle='#fff';x.strokeStyle='#000';x.lineWidth=5;
 x.strokeText(name||'',128,42);x.fillText(name||'',128,42);const sp=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c),depthTest:false}));sp.scale.set(2,.5,1);sp.position.y=2.6;g.add(sp);
 g.userData={sh,la,ra};return g};
G.me={x:0,y:0,z:0,vy:0,ry:0,cy:0,cp:.35,g:null,on:false};
G.setColor=c=>{G.extra.c=c;if(G.me.g)G.me.g.userData.sh.color.set(c)};
// input
addEventListener('keydown',e=>{G.keys[e.code]=1;if(e.code==='Space'&&e.target===document.body)e.preventDefault()});addEventListener('keyup',e=>G.keys[e.code]=0);
addEventListener('blur',()=>G.keys={});
document.addEventListener('pointerlockchange',()=>G.locked=document.pointerLockElement===cv);
document.addEventListener('mousemove',e=>{if(G.locked){G.mdx+=e.movementX;G.mdy+=e.movementY}});
cv.addEventListener('mousedown',e=>{if(!G.locked){cv.requestPointerLock&&cv.requestPointerLock();return}G.onClick&&G.onClick(e.button)});
cv.addEventListener('contextmenu',e=>e.preventDefault());
// collisioni
const hit=(x,y,z)=>{for(const s of G.solids)if(x+.4>s.a[0]&&x-.4<s.b[0]&&z+.4>s.a[2]&&z-.4<s.b[2]&&y+1.8>s.a[1]+.01&&y<s.b[1]-.01)return s;return null};
G.walk=(dt,speed,jump,blocked)=>{const m=G.me;if(!blocked){m.cy-=G.mdx*.0025;m.cp=Math.max(-.3,Math.min(1.1,m.cp+G.mdy*.0025))}G.mdx=G.mdy=0;
 const fw=(G.keys.KeyW|0)-(G.keys.KeyS|0),rt=(G.keys.KeyD|0)-(G.keys.KeyA|0);
 let dx=0,dz=0;if(!blocked&&(fw||rt)){const fx=Math.sin(m.cy),fz=Math.cos(m.cy);dx=fx*fw-fz*rt;dz=fz*fw+fx*rt;const l=Math.hypot(dx,dz);dx=dx/l*speed;dz=dz/l*speed;
  let d=Math.atan2(dx,dz)-m.ry;d=Math.atan2(Math.sin(d),Math.cos(d));m.ry+=d*Math.min(1,dt*14)}
 if(m.kx){dx+=m.kx;dz+=m.kz;m.kx*=.9;m.kz*=.9;if(Math.abs(m.kx)+Math.abs(m.kz)<.3)m.kx=m.kz=0}
 let nx=m.x+dx*dt;if(hit(nx,m.y,m.z))nx=m.x;m.x=nx;let nz=m.z+dz*dt;if(hit(m.x,m.y,nz))nz=m.z;m.z=nz;
 m.vy-=30*dt;if(m.gr&&!blocked&&G.keys.Space)m.vy=jump||11;let ny=m.y+m.vy*dt;m.gr=false;
 const s=hit(m.x,ny,m.z);if(s){if(m.vy<0){ny=s.b[1];m.gr=true}else ny=s.a[1]-1.8;m.vy=0}if(ny<=0){ny=0;m.vy=0;m.gr=true}m.y=ny;
 const lim=o.limit||80;m.x=Math.max(-lim,Math.min(lim,m.x));m.z=Math.max(-lim,Math.min(lim,m.z))};
G.cam=()=>{const m=G.me,d=7,h=Math.cos(m.cp)*d;C.position.set(m.x-Math.sin(m.cy)*h,m.y+1.6+Math.sin(m.cp)*d,m.z-Math.cos(m.cy)*h);C.lookAt(m.x,m.y+1.5,m.z)};
// rete
const hs=[];G.on=(t,f)=>{hs.push([t,f]);if(G.room)G.room.on(t,f)};G.emit=(t,d)=>{G.room&&G.room.emit(t,d)};
G.order=()=>G.room?G.room.peers().filter(p=>p.presence&&p.presence.t).sort((a,b)=>a.presence.t-b.presence.t||(a.peer<b.peer?-1:1)):[];
G.isHost=()=>{if(!G.room)return true;const q=G.order();return !q.length||q[0].peer===G.room.id};
G.others=()=>Object.values(G.remotes);
const pres=()=>Object.assign({t:G.joinT,n:P.name,x:+G.me.x.toFixed(2),y:+G.me.y.toFixed(2),z:+G.me.z.toFixed(2),r:+G.me.ry.toFixed(2),v:1},G.extra);
G.sync=()=>{const ids={};for(const p of G.room.peers()){if(p.isMe||!p.presence||!p.presence.t)continue;ids[p.peer]=1;let r=G.remotes[p.peer];
  if(!r){r={id:p.peer,g:o.makeRemote?o.makeRemote(p.presence):G.avatar(p.presence.c||0xcccccc,p.presence.n),d:p.presence};r.g.position.set(p.presence.x||0,p.presence.y||0,p.presence.z||0);S.add(r.g);G.remotes[p.peer]=r;G.onJoin&&G.onJoin(r)}r.d=p.presence}
 for(const id in G.remotes)if(!ids[id]){S.remove(G.remotes[id].g);const r=G.remotes[id];delete G.remotes[id];G.onLeave&&G.onLeave(r)}
 G.count=1+Object.keys(G.remotes).length;G.onPeers&&G.onPeers()};
G.count=1;
Net.use(o.room).then(r=>{G.room=r;hs.forEach(h=>r.on(h[0],h[1]));r.onPeers(G.sync);r.presence(pres());setInterval(()=>r.presence(pres()),80);G.sync();G.onReady&&G.onReady()}).catch(()=>G.msg('Offline: multiplayer non disponibile',4000));
// loop
let last=performance.now();
const loop=now=>{requestAnimationFrame(loop);const dt=Math.min(.05,(now-last)/1000);last=now;G.t+=dt;
 for(const f of G.ups)f(dt);
 for(const id in G.remotes){const r=G.remotes[id],d=r.d,g=r.g,k=Math.min(1,dt*12);g.position.x+=((d.x||0)-g.position.x)*k;g.position.y+=((d.y||0)-g.position.y)*k;g.position.z+=((d.z||0)-g.position.z)*k;
  let a=(d.r||0)-g.rotation.y;a=Math.atan2(Math.sin(a),Math.cos(a));g.rotation.y+=a*k;g.visible=d.v!==0;
  if(g.userData.sh&&d.c!=null)g.userData.sh.color.set(d.c);G.onRemote&&G.onRemote(r,dt)}
 hint.style.display=(G.locked||o.nolock)?'none':'block';R.render(S,C)};
G.start=()=>{G.hint(o.help||'Clicca per giocare · WASD muovi · Spazio salta · Invio chat');requestAnimationFrame(loop)};
G.floor=(size,c)=>{const m=new T.Mesh(new T.PlaneGeometry(size,size),mat(c));m.rotation.x=-Math.PI/2;S.add(m);return m};
return G}};
