import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {game} from '../scripts/play/seed-chapter.mjs';

function aftPilot(){
 const {run}=game();
 run(`world=[];mode='flight';flight.view='cockpit';flight.rearLook=true;flight.pos=[0,0,0];
  simTime=20;flight.lastHit=-20;flight.direction=V.basis(.7,.2,.5);environment.sensorRange=2500;
  const ahead=d=>V.mul(flight.direction[2],d);
  const leader=add('escort','Wing leader',ahead(-500));focusId=leader.id;
  flight.auto=leader.id;flight.autoMode='wing';const notices=[];notify=t=>notices.push(t);`);
 return run;
}
test('both rear lamps share the actual aft contact and impact warning without disturbing formation or pilot focus',()=>{
 const run=aftPilot();
 assert.ok(run('aftSeatWarning().contact===leader&&!aftSeatWarning().active'));
 run(`const bow=add('enemy','Forward bandit',ahead(30)),far=add('enemy','Far fighter',ahead(-2506));
  const unseen=add('enemy','Jammed fighter',ahead(-1300));environment.sensorRange=1000;
  const bandit=add('enemy','Tail fighter',ahead(-900));
  const initial=aftSeatWarning();acknowledgeAftWarning();`);
 assert.ok(run("initial.threat===bandit&&!initial.acknowledged&&aftSeatWarning().acknowledged&&notices.at(-1).includes('Tail fighter astern · 900 m')"));
 assert.ok(run("focusId===leader.id&&flight.auto===leader.id&&flight.autoMode==='wing'&&flight.rearLook"));
 run(`const near=add('enemy','Closing fighter',ahead(-260));`);
 assert.ok(run('aftSeatWarning().threat===near&&!aftSeatWarning().acknowledged'));
 run(`acknowledgeAftWarning();simTime+=.1;takeHit(3);const afterHit=aftSeatWarning();acknowledgeAftWarning();`);
 assert.ok(run("afterHit.hit===simTime&&!afterHit.acknowledged&&aftSeatWarning().acknowledged&&notices.at(-1).includes('Closing fighter')&&notices.at(-1).includes('Impact · shield')"));
 run('simTime+=1.41;const held=aftSeatWarning();near.dead=bandit.dead=true;const clear=aftSeatWarning();bandit.dead=false');
 assert.ok(run('held.acknowledged&&held.hit===null&&!clear.active&&!aftSeatWarning().acknowledged'));
 run(`bandit.dead=true;takeHit(2);const impact=aftSeatWarning();acknowledgeAftWarning();simTime+=1;takeHit(2);`);
 assert.ok(run("impact.hit!==null&&!impact.threat&&notices.at(-1).includes('Impact · shield')&&!aftSeatWarning().acknowledged"));
 run("simTime+=1.4;const expired=!aftSeatWarning().active;simTime+=.1;takeHit(1);flight.view='chase';const n=notices.length;acknowledgeAftWarning()");
 assert.ok(run('expired&&notices.length===n&&focusId===leader.id&&flight.auto===leader.id'));
});

test('banked warning glow and physical switch centers coincide across all hulls, stay reachable around controls and release the aft glass',()=>{
 const run=aftPilot();
 const stats=run(`(()=>{
  const pressed=[],made=[];document.createElement=()=>({
   type:'',className:'',style:{},dataset:{},attributes:{},handlers:{},isConnected:true,
   setAttribute(k,v){this.attributes[k]=v},addEventListener(k,fn){this.handlers[k]=fn},
   remove(){this.isConnected=false}
  });ui.appendChild=b=>made.push(b);Art.glow=()=>({});
  const bandit=add('enemy','Tail fighter',ahead(-300));let obstacles=[];
  ui.querySelectorAll=()=>obstacles.map(r=>({getBoundingClientRect:()=>({...r,width:r.right-r.left,height:r.bottom-r.top})}));
  let centers=[],x0=0,y0=0;
  const g={save(){},restore(){},translate(x,y){x0=x;y0=y},
   drawImage(image,x,y,w,h){centers.push([x0+x+w/2,y0+y+h/2])}};
  let checks=0,registered=0,bankChecks=0,moved=0;const frames=new Set();
  for(const [i,hull] of U.ships.entries()){
   p.ship=i;const fit=cockpitFit(hull),model=fit.frame;frames.add(model);
   Art.images.set('art/cockpit-aft-'+model+'.webp',{complete:true,naturalWidth:1672,naturalHeight:941});
   for(const [w,h] of [[390,844],[844,390],[874,338],[1440,900]])for(const bank of [-1,0,1]){
    flight.controlBank=bank;const f=pilotPlateFrame(w,h);const [u,v]={scout:[.008,.456],fighter:[.10,.11],hauler:[.105,.077],courier:[.053,.134]}[model];
    const r=Math.max(22,.55*f.height*(model==='scout'?.034:.08)),c=Math.cos(-bank*.023),s=Math.sin(-bank*.023);
    const sockets=[u,1-u].map((a,k)=>{
     const x=f.left+f.width*a,y=f.top+f.height*v;
     return [Math.max(k?22:r-w/2,Math.min(k?w/2-r:-22,x*c-y*s))+w/2,Math.max(r-h/2,Math.min(h/2-r,x*s+y*c))+h/2];
    });
    obstacles=[];centers=[];updateAftWarningLamps(g,w,h,f,aftSeatWarning());
    if(centers.some((p,k)=>Math.hypot(p[0]-sockets[k][0],p[1]-sockets[k][1])>1e-7))throw Error('Socket disagrees for '+model);
    const [u0,v0]=sockets[1];obstacles=[{left:u0-35,right:u0+35,top:v0-24,bottom:v0+24}];
    centers=[];updateAftWarningLamps(g,w,h,f,aftSeatWarning());
    if(centers.length!==2)throw Error('Missing warning switch');
    for(const [k,b] of ui.aftLamps.entries()){
     const x=parseFloat(b.style.left),y=parseFloat(b.style.top),box=obstacles[0],[gx,gy]=centers[k];
     if(b.hidden||x<22||y<22||x>w-22||y>h-22||Math.hypot(x-gx,y-gy)>1e-7)throw Error('Dropped switch '+model);
     if(x+22>box.left+1e-7&&x-22<box.right-1e-7&&y+22>box.top+1e-7&&y-22<box.bottom-1e-7)throw Error('Blocked switch');
     if(!b.attributes['aria-label'].includes('Tail fighter')||b.attributes['aria-pressed']!=='false')throw Error('Lost accessible warning');
     checks++;
    }
    if(Math.hypot(...centers[1].map((v,j)=>v-sockets[1][j]))>=44)moved++;
    if(bank)bankChecks++;
   }registered++;
  }
  obstacles=[];const frame=pilotPlateFrame(390,844);
  for(const b of ui.aftLamps){
   let stopped=false;b.handlers.keydown({code:'Space',stopPropagation(){stopped=true}});
   if(!stopped)throw Error('Space would toggle mouse flight');
   b.handlers.click();updateAftWarningLamps(g,390,844,frame,aftSeatWarning());
   pressed.push(b.attributes['aria-pressed']==='true'&&g.globalAlpha===.34&&notices.at(-1).includes('300 m'));
  }
  bandit.dead=true;updateAftWarningLamps(g,390,844,frame,aftSeatWarning());const hidden=ui.aftLamps.every(b=>b.hidden);
  ui.aftReturn=document.createElement('button');paintPilot(390,844,null);
  return {checks,registered,frames:frames.size,bankChecks,moved,pressed,hidden,removed:made.every(b=>!b.isConnected)&&!ui.aftLamps};
 })()`);
 assert.equal(stats.frames,4);
 assert.equal(stats.checks,stats.registered*24);
 assert.equal(stats.bankChecks,stats.registered*8);
 assert.equal(stats.moved,stats.registered*12);
 assert.deepEqual(Array.from(stats.pressed),[true,true]);
 assert.ok(stats.hidden&&stats.removed);
 const css=readFileSync(new URL('../src/interface-theme.css',import.meta.url),'utf8');
 assert.match(css,/:is\(\.aft-return,\.aft-warning-lamp\)\{[^}]*height:44px[^}]*pointer-events:auto/);
 assert.match(css,/\.aft-warning-lamp\{width:44px;transform:translate\(-50%,-50%\)/);
});

test('the rear cockpit mounts both warning switches and the forward sill still releases the rear look',()=>{
 const run=aftPilot();
 run(`const create=document.createElement,visible=[];
  document.createElement=tag=>{
   const e=create(tag);e.handlers={};e.addEventListener=(type,fn)=>e.handlers[type]=fn;e.remove=()=>e.isConnected=false;return e
  };ui.appendChild=e=>visible.push(e);Art.glow=()=>({});drawCockpitProjector=()=>{};
  const fit=cockpitFit(ship());Art.images.set('art/cockpit-aft-'+fit.frame+'.webp',{complete:true,naturalWidth:1672,naturalHeight:941});
  const intruder=add('enemy','Pursuer',ahead(-330));keys.add('KeyV');flight.controlBank=-1;
  paintPilot(844,390,pilotPlateFrame(844,390));const switches=ui.aftLamps.slice(),sill=ui.aftReturn;
  const ack=ui.aftAck;ack.handlers.click();const held=aftSeatWarning().acknowledged&&lookingBack();
  const separated=parseFloat(ack.style.left)<parseFloat(sill.style.left)&&parseFloat(sill.style.width)===44;
  sill.handlers.click();paintPilot(844,390,null);`);
 assert.ok(run("visible.length===4&&separated&&held&&!ack.isConnected&&!lookingBack()&&!keys.has('KeyV')&&switches.every(e=>!e.isConnected)&&!sill.isConnected"));
 assert.ok(run("focusId===leader.id&&flight.auto===leader.id&&!mouse.fire&&!mouse.firePressed&&!touchShot"));
});

test('the normal flight keyboard acknowledges a sensed rear warning while distant marked foes stay readouts and Tab remains thrust',()=>{
 const run=aftPilot();
 // The VM normally discards document listeners. Install the shipped pair on a
 // recording document so the test sends keydown/up through the flight bindings.
 const input=readFileSync(new URL('../src/input.js',import.meta.url),'utf8');
 const keyBindings=input.slice(input.indexOf("document.addEventListener('keydown'"),input.indexOf('let flightPointer='));
 run(`const listeners={},query=document.querySelector;
  document.addEventListener=(type,fn)=>listeners[type]=fn;
  document.querySelector=s=>s==='#aboutDialog[open]'?null:query(s);
  ${keyBindings}
  const press=code=>listeners.keydown({code,preventDefault(){}}),release=code=>listeners.keyup({code});
  const distant=add('enemy','Marked raider',ahead(-80000),{mission:true});focusId=distant.id;
  const farRead=aftSeatWarning();press('BracketLeft');release('BracketLeft');
  const quiet=notices.length===0;
  environment.sensorRange=700;distant.pos=ahead(-900);const jammed=aftSeatWarning();
  const patrol=add('enemy','Close raider',ahead(-600));press('BracketLeft');release('BracketLeft');
  const heard=aftSeatWarning().threat===patrol&&aftSeatWarning().acknowledged&&focusId===distant.id;
  const answer=notices.at(-1);patrol.dead=true;environment.sensorRange=2500;
  distant.pos=ahead(-2700);const boundary=aftSeatWarning();
  flight.auto=null;flight.autoMode='manual';world=[];press('Tab');updateFlight(.02);const boosted=flight.boost;release('Tab');`);
 assert.ok(run('farRead.contact===distant&&!farRead.threat&&!farRead.active&&quiet'));
 assert.ok(run('jammed.contact===distant&&!jammed.threat&&boundary.contact===distant&&!boundary.active'));
 assert.ok(run("heard&&answer.includes('Close raider astern · 600 m')&&boosted&&!keys.has('Tab')"));
});

test('a label and a bearing avoid the panel on banked aft glass and recover when it folds',()=>{
 const run=aftPilot();
 run(`const im={},w=390,h=844;
  windshieldMasks.set(im,new Uint16Array(161*91));
  const frame={im,width:1500,height:860,roll:.023,left:-750,top:-430,aft:true,
   panels:[{left:8,right:190,top:480,bottom:710}]};
  const glass=windshieldBox(w,h,frame),arrow=edgeBearing(w,h,-.6,.8,glass,true);
  const moved=flightCaptionSlot(glass,[],110,490,62,-1);
  const clear=glass(arrow.x,arrow.y,16,16);
  frame.panels=[];
  const free=flightCaptionSlot(glass,[],110,490,62,-1);`);
 assert.ok(run('moved.y+5<=480&&clear&&free.y===490'));
});

test('first aft scan restores the cards and measures the full station name before painting',()=>{
 const run=aftPilot();
 run(`const order=[],fit=cockpitFit(ship());
  Art.images.set('art/cockpit-aft-'+fit.frame+'.webp',{complete:true,naturalWidth:1672,naturalHeight:941});
  let caption='Padua Base';
  leaveDeck=()=>order.push('restore');
  DisplayNames.flush=()=>{order.push('names');caption=DisplayNames.text(caption)};
  ui.querySelectorAll=()=>[{getBoundingClientRect(){
   order.push(caption);
   const width=caption==='Sable Anchor Station'?170:155;
   return {left:1425-width,right:1425,top:79,bottom:210,width,height:131};
  }}];
  const frame=pilotPlateFrame(1440,900);
  const edge=aftWarningObstacles(1440,900)[0].left+720;`);
 assert.equal(run('frame.aft&&Number.isFinite(ui.aftSill)&&edge===1255'),true);
 assert.deepEqual(Array.from(run('order')),['restore','names','Sable Anchor Station']);
});

test('a steady warning reuses HUD bounds and switch state until content, visibility, size or the viewport changes',()=>{
 const run=aftPilot();
 run(`const counts={query:0,read:0,style:0,aria:0},watched=[],scrollHandlers={};
  class MutationObserver{constructor(f){this.fire=f;watched.push(this)}observe(){}disconnect(){this.done=true}}
  class ResizeObserver{constructor(f){this.fire=f;watched.push(this)}observe(){}unobserve(){}disconnect(){this.done=true}}
  const controls=Array.from({length:10},()=>({getBoundingClientRect(){counts.read++;return {left:200,right:250,top:260,bottom:290,width:50,height:30}}}));
  ui.querySelectorAll=()=>{counts.query++;return controls};ui.addEventListener=(k,f)=>scrollHandlers[k]=f;
  ui.removeEventListener=k=>delete scrollHandlers[k];
  const originalCreate=document.createElement;
  document.createElement=tag=>{const e=originalCreate(tag);
   e.style=new Proxy({},{set(t,k,v){counts.style++;t[k]=v;return true}});
   e.setAttribute=()=>{counts.aria++};return e};
  drawCockpitProjector=()=>{};Art.glow=()=>({});const fit=cockpitFit(ship());
  Art.images.set('art/cockpit-aft-'+fit.frame+'.webp',{complete:true,naturalWidth:1672,naturalHeight:941});
  add('enemy','Tail fighter',ahead(-900));const paint=(w=844,h=390)=>paintPilot(w,h,pilotPlateFrame(w,h));
  for(let i=0;i<120;i++)paint();const steady={...counts};
  const panel={closest:()=>true};watched[0].fire([{type:'childList',target:panel}]);paint();
  watched[0].fire([{type:'attributes',attributeName:'hidden',target:panel}]);paint();
  watched[1].fire();paint();scrollHandlers.scroll();paint();paint(390,844);const refreshed={...counts};
  paintPilot(390,844,null);`);
 assert.deepEqual(JSON.parse(run('JSON.stringify(steady)')),{query:1,read:10,style:12,aria:10});
 assert.equal(run('refreshed.query'),6);
 assert.equal(run('refreshed.read'),60);
 assert.ok(run("watched.every(observer=>observer.done)&&!scrollHandlers.scroll&&!ui.aftLayout"));
});

test('the reversing monitor follows only the final cockpit leg and yields to the forward switch',()=>{
 const run=aftPilot();
 run(`mode='approach';flight.rearLook=false;flight.vel=[0,0,-21];
 const leg=flight.sequence={kind:'dock',aftAt:4,t:3.9,berthRoute:{frame:{inside:[0,0,-52]}}};
 const before=lookingBack();leg.t=5;const reversing=lookingBack();
 flight.view='chase';const chase=lookingBack();flight.view='cockpit';
 const labels=[];deckText=(g,label)=>labels.push(label);
 const create=document.createElement;document.createElement=tag=>{
  const el=create(tag);el.addEventListener=(k,fn)=>{if(k==='click')el.press=fn};return el;
 };
 const frame=cockpitFit(ship()).frame;
 Art.images.set('art/cockpit-aft-'+frame+'.webp',{complete:true,naturalWidth:1672,naturalHeight:941});
 drawCockpitProjector=()=>{};Art.glow=()=>({});
 paintPilot(1440,900,pilotPlateFrame(1440,900));
 ui.aftReturn.press();const switched=!lookingBack()&&flight.sequence===leg;
 flight.sequence=null;const released=!lookingBack();`);
 assert.ok(run('!before&&reversing&&!chase&&switched&&released'));
 assert.ok(run("labels.some(x=>x.includes('PAD  52 m')&&x.includes('21 m/s'))"));
});

test('the first scan clears the banked sill, both warning switches and a new clearance message',()=>{
 const run=aftPilot();
 run(`const fit=cockpitFit(ship()),w=1440,h=900;
  Art.images.set('art/cockpit-aft-'+fit.frame+'.webp',{complete:true,naturalWidth:1672,naturalHeight:941});
  ui.querySelectorAll=()=>[];ui.addEventListener=()=>{};
  class MutationObserver{
   pending=[];
   observe(target){if(target===notice)notice.watch=this}
   takeRecords(){return this.pending.splice(0)}
  }
  class ResizeObserver{observe(){}unobserve(){}}
  let visible=false,fading=false,endFade;
  const transition={transitionProperty:'opacity',finished:{then(fn){endFade=fn}}};
  const notice={closest:()=>true,classList:{contains:()=>visible},getAnimations:()=>fading?[transition]:[],
   getBoundingClientRect:()=>({left:600,right:840,top:135,bottom:168,width:240,height:33})};
  document.getElementById=id=>id==='toast'?notice:null;
  const scan=()=>aftProjectorObstacles(w,h,pilotPlateFrame(w,h));
  const calm=scan(),steady=scan();flight.controlBank=.93;
  const bank=scan(),foe=add('enemy','Closing fighter',ahead(-260));
  const frame=pilotPlateFrame(w,h),lit=aftProjectorObstacles(w,h,frame);
  visible=true;notice.watch.pending.push({target:notice});const clearance=scan();
  visible=false;fading=true;notice.watch.pending.push({target:notice});const outgoing=scan();
  fading=false;endFade();const after=scan();
  foe.dead=true;const quiet=scan();`);
 assert.ok(run('calm.length===1&&calm===steady&&bank!==calm&&bank.length===1'));
 assert.ok(run('lit.length===3&&frame.lampPoints.every(([x,y])=>lit.some(b=>x-22>=b.left&&x+22<=b.right&&y-22>=b.top&&y+22<=b.bottom))'));
 assert.ok(run('clearance.length===4&&clearance[0].top===135-h/2&&outgoing.length===4&&after.length===3&&quiet.length===1'));
});
