/* Read-only telemetry for ordnance scenarios. install() adds a page-side
   recorder that samples guided rounds, mines, lures and the pilot's shield and
   drive state once per animation frame, and logs every audio cue, spoken line
   and 3D effect the game requests. It changes no game state: the wrapped
   functions call the originals with the same arguments.
     import * as ord from './ordnance-telemetry.mjs' */

export const install=play=>play.stage(()=>{
 if(window.__ord)return true;
 const o=window.__ord={bolts:[],state:[],events:[],ids:new WeakMap(),next:1,live:new Map(),lastState:-1};
 const r=n=>Math.round(n*100)/100,v3=a=>a.map(r);
 const event=(type,detail)=>o.events.push({t:r(simTime),wall:Math.round(performance.now()),type,...detail});
 const cue=AudioDeck.cue,speak=AudioDeck.speak;
 AudioDeck.cue=function(name,position,detail){event('cue',{name,kind:detail?.kind});return cue.apply(this,arguments)};
 AudioDeck.speak=function(line,speaker){event('speak',{line,speaker});return speak.apply(this,arguments)};
 const fx=window.effect3D;
 window.effect3D=function(type,pos,size){event('effect',{effect:type,pos:v3(pos),size,range:r(dist(pos,flight.pos))});return fx.apply(this,arguments)};
 const id=b=>{let i=o.ids.get(b);if(!i){i=o.next++;o.ids.set(b,i)}return i};
 (function tick(){
  requestAnimationFrame(tick);
  if(typeof mode==='undefined'||mode!=='flight'||!flight)return;
  const film=o.film;
  if(film&&film.frames.length<film.count&&performance.now()-film.last>=film.every){
   // This callback runs after the game's own frame callback, so both canvases hold the frame just drawn.
   film.last=performance.now();const g=film.pen,w=film.canvas.width,h=film.canvas.height;
   g.drawImage(document.querySelector('#space'),0,0,w,h);g.drawImage(document.querySelector('#overlay'),0,0,w,h);
   film.frames.push({t:r(simTime),ms:Math.round(film.last-film.began),bolts:bolts.length,data:film.canvas.toDataURL('image/jpeg',.84)});
  }
  const seen=new Set();
  for(const b of bolts){
   if(!b.missileModel&&!b.track)continue;
   const i=id(b),prey=b.decoy?getE(b.decoy):b.who==='player'?getE(b.lock):b.victim?getE(b.victim):{pos:flight.pos};
   seen.add(i);
   const row={id:i,t:r(simTime),who:b.who,kind:b.missileKind,age:r(b.age),ttl:r(b.ttl),track:b.track,decoy:b.decoy||0,pos:v3(b.pos),vel:v3(b.vel),prey:prey?v3(prey.pos):null,toPilot:r(dist(b.pos,flight.pos))};
   if(!o.live.has(i))event('launch',{id:i,who:b.who,kind:b.missileKind,pos:row.pos,speed:r(V.len(b.vel)),fromPilot:row.toPilot,nose:r(V.dot(V.unit(b.vel),flight.direction[2]))});
   o.live.set(i,row);o.bolts.push(row);
  }
  for(const [i,row] of o.live)if(!seen.has(i)){o.live.delete(i);event('round-gone',{id:i,who:row.who,kind:row.kind,age:row.age,ttl:row.ttl,expired:row.age>=row.ttl-.05,decoy:row.decoy,miss:row.prey?r(Math.hypot(row.pos[0]-row.prey[0],row.pos[1]-row.prey[1],row.pos[2]-row.prey[2])):null})}
  if(simTime-o.lastState<.05)return;
  o.lastState=simTime;
  const t=target();
  o.state.push({t:r(simTime),wall:Math.round(performance.now()),pos:v3(flight.pos),speed:r(V.len(flight.vel)),yaw:r(flight.yaw),pitch:r(flight.pitch),boost:!!flight.boost,
   shield:r(p.shield),hull:r(p.hull),recovery:r(p.shieldRecovery||0),charge:p.shieldCharge==null?null:r(p.shieldCharge),bats:p.bats,
   cruise:!!flight.cruise,cruiseCharge:r(flight.charge||0),cruiseDisabled:r(p.cruiseDisabled||0),
   radio:radio&&radio.time>0?radio.line:'',toast:document.querySelector('#toast')?.classList.contains('show')?document.querySelector('#toast').textContent:'',
   mines:world.filter(e=>e.kind==='mine'&&!e.dead).map(e=>({id:e.id,owner:e.owner,pos:v3(e.pos),fromPilot:r(dist(e.pos,flight.pos)),armed:simTime>=(e.armedAt||0),safe:simTime<(e.safeUntil||0)})),
   foes:world.filter(e=>e.kind==='enemy'&&!e.dead).map(e=>({id:e.id,hull:r(e.health??0),shield:r(e.shield??0),dist:r(dist(e.pos,flight.pos))})),
   lures:world.filter(e=>e.kind==='decoy'&&!e.dead).map(e=>({id:e.id,pos:v3(e.pos),fromPilot:r(dist(e.pos,flight.pos)),life:r(e.life)})),
   target:t?{id:t.id,kind:t.kind,pos:v3(t.pos),hull:r(t.health??0),shield:r(t.shield??0),dist:r(dist(t.pos,flight.pos)),cruise:!!t.cruise,cruiseDisabled:r(t.cruiseDisabled||0)}:null});
 })();
 return true;
});

/** Start a dense page-side frame burst: the 3D canvas and the HUD overlay canvas composited at `width` px,
    one frame every `every` ms, taken inside the animation frame (a CDP screenshot can take a second on a busy
    machine, far too slow to see a launch). DOM panels and toasts are not in these frames. */
export const filmStart=(play,{count=16,every=90,width=960}={})=>play.stage((count,every,width,height)=>{
 const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
 window.__ord.film={canvas,pen:canvas.getContext('2d'),frames:[],count,every,last:0,began:performance.now()};return true;
},count,every,width,Math.round(width*play.height/play.width));

/** Wait for the burst to finish, write the frames under <output>/<name>/ and return [{file,label}] for play.sheet(). */
export async function filmEnd(play,name){
 const {mkdir,writeFile}=await import('node:fs/promises'),path=await import('node:path');
 await play.waitFor('__ord.film.frames.length>=__ord.film.count',30000,60).catch(()=>{});
 const total=await play.evaluate('__ord.film.frames.length'),dir=path.join(play.output,name);await mkdir(dir,{recursive:true});
 const frames=[];
 for(let i=0;i<total;i++){
  const frame=await play.evaluate('__ord.film.frames['+i+']'),file=path.join(dir,String(i).padStart(3,'0')+'.jpg');
  await writeFile(file,Buffer.from(frame.data.split(',')[1],'base64'));
  frames.push({file,t:frame.ms,label:'#'+i+'  +'+(frame.ms/1000).toFixed(2)+'s  sim '+frame.t.toFixed(2)+'  bolts '+frame.bolts});
 }
 await play.evaluate('(__ord.film=null,true)');
 return frames;
}

/** Take everything recorded since the last call and clear the buffers. */
export const drain=play=>play.stage(()=>{const o=window.__ord,out={bolts:o.bolts,state:o.state,events:o.events};o.bolts=[];o.state=[];o.events=[];return out});

const angle=(a,b)=>{const la=Math.hypot(...a),lb=Math.hypot(...b);if(!la||!lb)return 0;return Math.acos(Math.max(-1,Math.min(1,(a[0]*b[0]+a[1]*b[1]+a[2]*b[2])/la/lb)))};
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];

/** Per-round flight summary from drained rows: speed, peak and mean turn rate (deg/s, measured from the
    velocity heading between frames at least 80 ms of sim time apart), total turn, flight time and miss distance. */
export function summarise(data){
 const rounds=new Map();
 for(const row of data.bolts){if(!rounds.has(row.id))rounds.set(row.id,[]);rounds.get(row.id).push(row)}
 const out=[];
 for(const [id,rows] of rounds){
  let peak=0,total=0,turning=0,last=rows[0],firstLead=null;
  for(const row of rows){
   if(row.prey&&firstLead===null)firstLead=angle(row.vel,sub(row.prey,row.pos))*180/Math.PI;
   const dt=row.t-last.t;if(dt<.08)continue;
   const turn=angle(last.vel,row.vel)*180/Math.PI,rate=turn/dt;
   if(rate>peak)peak=rate;total+=turn;if(rate>1)turning+=dt;last=row;
  }
  const first=rows[0],end=rows[rows.length-1],gone=data.events.find(e=>e.type==='round-gone'&&e.id===id);
  out.push({id,who:first.who,kind:first.kind,track:first.track,trackDeg:Math.round(first.track*180/Math.PI*10)/10,speed:Math.round(Math.hypot(...first.vel)),
   offBoreAtLaunch:firstLead===null?null:Math.round(firstLead*10)/10,peakTurnDeg:Math.round(peak*10)/10,meanTurnDeg:turning?Math.round(total/turning*10)/10:0,totalTurnDeg:Math.round(total*10)/10,
   flight:Math.round((end.t-first.t+first.age)*100)/100,ttl:first.ttl,diverted:rows.some(r=>r.decoy),
   end:gone?(gone.expired?'expired':'impact'):'in flight',miss:gone?.miss??null});
 }
 return out;
}

/** Bearing of an entity in the pilot's frame: [right, up, ahead] unit components and range, or null. Read only. */
export const bearing=(play,id)=>play.stage(id=>{const e=getE(id);if(!e||e.dead)return null;const d=V.sub(e.pos,flight.pos),u=V.unit(d),b=flight.direction;return {right:V.dot(u,b[0]),up:V.dot(u,b[1]),ahead:V.dot(u,b[2]),range:V.len(d)}},id);

/** Steer with real arrow keys for `ms`, closing the loop on a bearing read from the page every `step` ms.
    away:false turns the nose onto the entity; away:true puts it on the tail. `each` runs once per step
    (return true to stop). Keys are released on exit. */
export async function steer(play,id,ms,{away=false,step=110,dead=.05,each}={}){
 const held=new Set(),set=async(code,on)=>{if(on&&!held.has(code)){held.add(code);await play.keyDown(code)}else if(!on&&held.has(code)){held.delete(code);await play.keyUp(code)}};
 const end=Date.now()+ms;let last=null;
 try{
  while(Date.now()<end){
   const b=await bearing(play,id);last=b;
   if(b){
    const sign=away?-1:1,behind=b.ahead*sign<0,x=b.right*sign,y=b.up*sign;
    await set('ArrowRight',x>dead||behind&&x>=0);await set('ArrowLeft',x<-dead||behind&&x<0);
    await set('ArrowUp',y>dead);await set('ArrowDown',y<-dead);
   }else for(const code of [...held])await set(code,false);
   if(each&&await each(b))break;
   await play.wait(step);
  }
 }finally{for(const code of [...held])await set(code,false)}
 return last;
}
