// Run a single Second Register episode. This stages the ship, not objective
// completions. Combat aims at the projected lead as in register-escort.mjs.
import assert from 'node:assert/strict';
import {statSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {game} from './seed-chapter.mjs';

function pilot(chapter,previous){
 mountViewer=renderPortVista=()=>{};
 Math.random=seeded('Vale / '+chapter);
 renderer.project=SpaceRenderer.prototype.project;
 const index=chapter-1,story=Story[index],events=[],views=[];
 const tap=code=>keyFlight(code,{});
 let time=0,tick=0,last='',resets=0;
 p=newPilot('register');p.chapter=index;p.system=Story[index-(previous?1:0)].system;p.port=null;
 p.ship=U.ships.findIndex(s=>s.name==='Kingfisher');
 p.gun=U.guns.findIndex(g=>g.name==='Tuned Hooktooth');
 p.mounts=Array(4).fill(p.gun);p.gunStock={[p.gun]:4};
 p.up.armor=1;p.up.shield=1;p.credits=45000;
 p.shield=maxShield();p.hull=maxHull();p.bots=p.bats=ship().repairCapacity;
 p.visited.push(p.system);
 spawnLocal();enterFlight();startMission('story',index);
 function steer(){
  if(!flight.mouseFlight)tap('Space');
  const live=e=>e?.kind==='enemy'&&e.mission&&!e.dead&&isHostile(e)&&sensorVisible(e);
  if(!live(target()))tap('KeyR');
  const e=target();if(!live(e))return;
  const g=gun(),d=dist(e.pos,flight.pos);
  renderer.cam=flightCamera(1/30);const h=Math.tan(renderer.cam.fov/2);renderer.lens=[1.6*h,h];
  const point=aimSolution(e,g.projectileSpeed||600,flight.pos,!!g.beam)||e.pos;
  const q=renderer.project(point),[x,y,z]=flight.direction.map(a=>V.dot(a,V.sub(point,flight.pos)));
  const inside=q.z>0&&q.x>0&&q.y>0&&q.x<1&&q.y<1;
  const limit=n=>clamp(3*n,-.94,.94);
  Object.assign(mouse,{inside:true,x:inside?2*q.x-1:limit(Math.atan2(x,z)),y:inside?2*q.y-1:-limit(Math.atan2(y,Math.hypot(x,z)))});
  if(inside&&d<g.range*.97&&flight.energy>6)keys.add('KeyJ');
  if(inside&&tick%45===0&&p.missiles&&d<1400)tap('KeyQ');
  if(d>710)keys.add('KeyW');
  if(d>1500&&z>0)keys.add('Tab');
  if(d<480||z<0)keys.add('KeyS');
  if(d<950)keys.add(Math.floor(tick/48)%2?'KeyA':'KeyD');
 }
 function record(event){
  const e=obj();
  events.push({event,seconds:+time.toFixed(2),system:DisplayNames.text(p.system),kind:step()?.kind,port:DisplayNames.text(p.port),
   target:DisplayNames.text(e?.name),distance:e?Math.round(dist(e.pos,flight.pos)):undefined,
   hull:Math.floor(p.hull),kills:p.kills,step:p.mission?.step});
 }
 function fly(){
  tick++;keys.clear();
  if(mode==='cine'){
   const camera=cinemaCam(),f=cinema.frames[cinema.index];
   views.push({shot:f.shot,speaker:f.speaker,system:DisplayNames.text(p.system),location:DisplayNames.text(cinema.location),
    eye:camera.eye.map(Math.round)});
   advanceScene();return;
  }
  if(mode==='approach'){record('approach');finishApproach();return}
  if(mode!=='flight')throw Error('Unexpected '+mode+' '+JSON.stringify(events.slice(-3)));
  const st=step(),local=p.system===story.system,tag=[p.system,st.kind].join('/');
  if(tag!==last){
   record('enter');last=tag;
   if(local){save();exportStage(st.kind,localStorage.getItem(slotKey('register')))}
  }
  if(tick%15===0&&!transit&&!warp){
   if(p.bats&&p.shield<.45*maxShield())tap('KeyF');
   if(p.bots&&p.hull<.79*maxHull())tap('KeyG');
  }
  if(local&&st.kind==='kill')steer();
  else{
   if(flight.mouseFlight)tap('Space');
   if(tick%5===0&&!transit&&!warp){
    const next=valeHelmControl();
    if(next){record(next.label);doAction(next.action)}
   }
  }
  if(mode!=='flight')return;
  const lead=local&&st.kind==='escort'?obj():null;
  const dt=local?1/30:.1;
  updateFlight(dt);time+=dt;
  if(lead?.kind==='escort'&&(lead.dead||lead.health<=0)){resets++;record('lead lost')}
 }
 const done=()=>p.chapter>index&&mode!=='cine';
 function result(){
  record('end');
  return JSON.stringify({chapter,previous,done:done(),resets,events,views,
   cueLines:[...story.scenes,...story.outro,...story.steps.map(s=>{
    const [speaker,line]=s.radio.split(' — ');return {speaker,line};
   })].map(({speaker,line})=>({speaker,line,clip:VoiceBank.clips[VoiceBank.key(line,speaker)]}))});
 }
 return {fly,done,result};
}

export function flyMidcourse(chapter,previous=false,out){
 assert.ok([7,10].includes(chapter),'Use 7 or 10');
 const spoken=[],{run,context}=game({spoken});
 context.exportStage=(kind,json)=>{
  if(out)writeFileSync(join(out,chapter+'-'+kind+'.json'),json,{flag:'wx'});
 };
 run('const test=('+pilot.toString()+')('+chapter+','+!!previous+')');
 for(let i=0;i<15&&!run('test.done()');i++)
  run('for(let j=0;j<1800&&!test.done();j++)test.fly()',100000);
 const report=JSON.parse(run('test.result()'));
 const available=path=>!!path&&statSync(path,{throwIfNoEntry:false})?.size>0;
 const bank=run('VoiceBank');
 for(const cue of report.cueLines){
  cue.recorded=available(cue.clip);
  cue.reached=spoken.some(s=>s.speaker===cue.speaker&&s.line===cue.line);
 }
 report.missingCalls=[...new Set(spoken.filter(s=>!available(bank.clips[bank.key(s.line,s.speaker)])).map(s=>s.speaker+' / '+s.line))];
 if(!report.done)throw Error('Timed out '+JSON.stringify(report.events.slice(-3)));
 const end=report.events.at(-1);
 assert.equal(end.kills,chapter===7?3:4);
 assert.equal(report.views.length,6);
 assert.deepEqual(report.events.filter(e=>e.event==='enter'&&e.system===end.system).map(e=>e.kind),
  chapter===7?['kill','escort','dock']:['scan','kill','dock']);
 assert.equal(end.port,run('DisplayNames.text(Story['+(chapter-1)+'].steps.at(-1).targetName)'));
 assert.ok(report.events.some(e=>e.event===(chapter===7?'Join formation':'Scan target')));
 return report;
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const args=process.argv.slice(2);
 console.log(JSON.stringify(flyMidcourse(Number(args[0]),args.includes('--previous'),args.slice(1).find(s=>s!=='--previous')),null,2));
}
