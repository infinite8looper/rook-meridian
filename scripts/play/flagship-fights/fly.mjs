// node capfight.mjs SAVE SEED marker|cap [LIMIT] [warmJS]
const W=process.cwd();process.chdir(W);
const fs=await import('node:fs');const {manualGame,pilotGrades}=await import(W+'/scripts/play/manual-pilot.mjs');
const S=process.cwd()+'/scripts/play/flagship-fights/';
const [save,seed='0',sel='marker',limit='300',warm='']=process.argv.slice(2);
const d=JSON.parse(fs.readFileSync(S+'saves/'+save+'.json'));
const {run:r0}=manualGame({storage:new Map([['sirius.pilot.3.classic',JSON.stringify(d.pilot??d)]]),startFree:false}),run=c=>r0(c,3e6);
const out=run(`mountViewer=renderPortVista=()=>{};ui.querySelector=()=>null;Math.random=seeded('cap ${seed}');startPilot('classic');renderer.cam=null;
 fitBenchmark(progressionFits[storyFitSteps[p.mission.index]-1],'mixed');p.hull=maxHull();p.shield=maxShield();flight.energy=100;
 ${warm?`for(let n=0;n<9000&&!(${warm});n++)updateFlight(.05);if(!(${warm}))throw Error('no fight');p.hull=maxHull();p.shield=maxShield();`:''}
 const g=${JSON.stringify({...pilotGrades.typical,passes:+(process.env.PASS??350)})},pilot=manualPilot('${seed}',g,30),dt=1/30;
 const notes=[],n0=notify;notify=function(t,x){notes.push(simTime.toFixed(0)+' '+t);return n0(t,x)};
 const caps=new Map(),rec=e=>caps.get(e.id)||caps.set(e.id,{name:e.name,h0:e.health,s0:e.shield||0,max:e.maxHealth,g:defenseGunCount(e),me:0,ally:0,hits:0,aim:0,near:0,shoot:0,first:null,last:null,shieldGone:null,dead:null,low:1,fits:0}).get(e.id);
 const diag={n:0,any:0,open:0,fire:0,fireOpen:0,close:0,k:-1,log:[]};let T=0;const h0=hurt;hurt=function(e,dm,sd,k,credit=true){const c=e.capital&&isHostile(e),a=(e.health||0)+(e.shield||0),r=h0.apply(this,arguments);if(c){const q=rec(e),w=a-Math.max(0,e.health||0)-(e.shield||0);if(credit){q.me+=w;q.hits++;q.first??=T;q.last=T}else q.ally+=w}return r};
 const inc={on:0,off:0,onD:0,offD:0,cap:0},rp=resolveProjectileContact;resolveProjectileContact=function(b,hit){if(!hit.player){const e=hit.entity,h=(e?.health||0)+(e?.shield||0),r=rp.apply(this,arguments);if(e&&e.expeditionRole&&!e.expeditionFoe){const n=getE(b.source)?.name||'?',k=e.name+' < '+n;diag.f??={};diag.f[k]=Math.round((diag.f[k]||0)+h-Math.max(0,e.health||0)-(e.shield||0))}return r}const a=p.hull+p.shield,r=rp.apply(this,arguments),w=a-p.hull-p.shield;if(w>0){const e=getE(b.source),v=e&&!lookingBack()&&fireFrame().project(e.pos),on=v&&v.z>0&&v.x>=0&&v.x<=1&&v.y>=0&&v.y<=1;inc[on?'on':'off']++;inc[on?'onD':'offD']+=w;if(e?.capital)inc.cap+=w}return r};
 const bolt={me:0,other:0,by:{}},lb=launchBolt;launchBolt=function(pos,vel,shot){const e=shot&&getE(shot.source);if(e?.capital&&isHostile(e)){const v=shot.victim===flight.id||shot.victim===flight||!getE(shot.victim);bolt[v?'me':'other']++;bolt.by[e.name]=(bolt.by[e.name]||0)+1}return lb.apply(this,arguments)};
 const key=()=>{const m=p.mission||{},e=m.expeditionState||{};return [m.index,m.step,e.leg||'',e.phase||m.defense?.phase||m.bellFlight?.phase||''].join('.')};
 const foes=()=>world.filter(e=>!e.dead&&isHostile(e)&&!e.cloak&&dist(e.pos,flight.pos)<9000);
 let mine=null,wait=0,quiet=0,end=null,shoot=0,inR=0,far=0,ph=[key()],next=0,tr=[],stream=0;
 while(true){
  if(mode!=='flight'){end=mode;break}if(!p.mission){end='done';break}
  if(!mine||mine.dead||!isHostile(mine)||!world.includes(mine)){wait+=dt;focusId=null;if(!T||wait>=g.retarget){const o=getE(objectiveId),c=nearest(foes().filter(e=>e.capital));mine=('${sel}'==='near'&&nearest(foes().filter(isFlightVessel)))||('${sel}'==='cap'&&c)||(o&&!o.dead&&isHostile(o)&&o)||nearest(foes().filter(isFlightVessel))||nearest(foes())||null;wait=0}}
  if(mine&&(flight.cruise||flight.charge>0)){flight.cruise=false;flight.charge=0}if(mine)focusId=mine.id;
  pilot.fly();T+=dt;const f=mine&&!mine.dead,near=f&&dist(mine.pos,flight.pos)-(mine.r||0)<gun().range;
  if(mouse.fire)shoot+=dt;if(near)inR+=dt;
  if(f&&mine.capital){const q=rec(mine);q.aim+=dt;if(near)q.near+=dt;if(mouse.fire&&near)q.shoot+=dt}
  for(const [id,q] of caps){const e=getE(id);if(e&&!e.dead){q.low=Math.min(q.low,e.health/e.maxHealth);if(!e.shield&&q.s0)q.shieldGone??=T;q.fits=Math.max(q.fits,Object.values(e.fittingHealth||{}).filter(x=>x===0).length)}else q.dead??=T}
  if(mine?.gunDeck&&!mine.dead){const m=deckGunMounts(mine),tg=m.find(g=>g.key===mine.trackedGun),aim=aimSolution(mine),d=aim&&V.sub(aim,flight.pos),f2=V.basis(flight.yaw,flight.pitch,flight.roll)[2];
   const open=tg?deckGunOpen(mine,tg):null,ang=d?Math.acos(clamp(V.dot(V.unit(d),f2),-1,1))*57.3:-1,q=diag;
   q.n++;q.any+=m.some(g=>deckGunOpen(mine,g))?1:0;q.open+=open?1:0;q.fire+=mouse.fire?1:0;q.fireOpen+=mouse.fire&&open?1:0;q.close+=dist(mine.pos,flight.pos)<120?1:0;
   if(Math.floor(T/5)!==q.k){q.k=Math.floor(T/5);const L=V.sub(flight.pos,mine.pos),b=V.basis(mine.yaw,mine.pitch,mine.roll);q.log.push([Math.round(T),mine.trackedGun||'-',open?'open':'shut','ang'+Math.round(ang),'d'+Math.round(d?V.len(d):0),'spd'+Math.round(V.len(flight.vel)),'loc'+b.map(a=>(V.dot(L,a)/mine.scale).toFixed(1)).join(','),'g'+m.length,'s'+Math.round(mine.shield),'h'+Math.round(mine.health),'me'+Math.round(p.shield)+'/'+Math.round(p.hull)].join(' '))}}
  const k=key();if(k!==ph.at(-1))ph.push(k+'@'+T.toFixed(0)),ph.push(k);
  quiet=foes().length?0:quiet+dt;if(quiet>25){end='clear';break}
  if(notes.length&&/ restored/.test(notes.at(-1))){end='LOST';break}
  if(T>=next){next+=30;tr.push(foes().length+':'+(mine?mine.name.slice(0,14)+'/'+Math.round(dist(mine.pos,flight.pos)):'-'))}
  if(T>${limit}){end='limit';break}}
 const R=x=>x==null?null:Math.round(x);
 JSON.stringify({end,T:R(T),ship:ship().name,shoot:R(100*shoot/T)+'%',inRange:R(100*inR/T)+'%',incoming:{hits:inc.on+inc.off,seen:R(100*inc.on/Math.max(1,inc.on+inc.off))+'%',dmg:R(inc.onD+inc.offD),fromCap:R(inc.cap)},capShots:bolt,diag:diag,caps:[...caps.values()].sort((a,b)=>b.me-a.me).slice(0,4).map(q=>q.name+' hull'+R(q.h0)+'+'+R(q.s0)+' me'+R(q.me)+'('+q.hits+'h) ally'+R(q.ally)+' aim'+R(q.aim)+' near'+R(q.near)+' fire'+R(q.shoot)+' first'+R(q.first)+' shield0@'+R(q.shieldGone)+' dead@'+R(q.dead)+' low'+R(100*q.low)+'% guns'+q.g+' lost'+q.fits),ph:ph.filter((x,i)=>!i||x.includes('@')).slice(0,7),tr:tr.join(' '),notes:notes.slice(-3)})`);
const o=JSON.parse(out);const G=o.diag;delete o.diag;console.log(save,sel,seed,JSON.stringify(o));console.log('any',(G.any/G.n).toFixed(2),'open',(G.open/G.n).toFixed(2),'fire',(G.fire/G.n).toFixed(2),'fireOpen',(G.fireOpen/G.n).toFixed(2),'under120m',(G.close/G.n).toFixed(2));console.log('FRIENDS',JSON.stringify(G.f));console.log(G.log.join('\n'));
