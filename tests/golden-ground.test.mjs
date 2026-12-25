import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {game} from '../scripts/game-vm.mjs';
import {anchoredCastTrace} from '../scripts/play/cast-bone-audit.mjs';

const roles=['senet','kade','rook','nell','fitter','clerk'];
function ground(){
 const run=game(),cast=run('motorCast');
 run(`p=newPilot('classic');spawnLocal();p.mission={goldenVisit:{room:'trench'}}`);
 for(const role of roles)cast.install(role,readFileSync(cast.path(role)));
 return {run,cast};
}

test('every spoken line in the trench and loading cut has a camera and a recorded jaw track',()=>{
 const {run}=ground();
 for(const room of ['trench','pad'])for(const cue of run(`goldenRooms.${room}.lines`).flatMap(k=>k==='evidence'?['ticket','ladder']:k)){
  const [eye,forward]=run(`(()=>{const c=goldenGroundCamera('${room}',goldenSetups['${cue}'],3,false,1.6);return [c.eye,c.basis[2]]})()`);
  assert.ok([...eye,...forward].every(Number.isFinite),cue);
  const [actor,line]=run(`quillTalk['${cue}']`);
  assert.ok(run(`hearthSpeech[VoiceBank.key(${JSON.stringify(line)},${JSON.stringify(actor)})]?.seconds>.5`),'No jaw track for '+cue);
 }
});

test('the six people keep their limb lengths and planted feet through both rooms',t=>{
 const {run,cast}=ground(),renderer={castRig:true,mesh(){}},rigs={},lift={};
 for(const role of roles)rigs[role]=[anchoredCastTrace(cast.standing(role),role,60),0];
 let clock=0,worst=0;const wrists={};
 for(const room of ['trench','pad']){
  let shot=0,entry=clock,last='';
  for(const cue of run(`goldenRooms.${room}.lines`).map(k=>k==='evidence'?'ladder':k)){
   const setup=run(`goldenSetups['${cue}']`);
   if(setup!==last){shot=clock;last=setup;for(const k in wrists)delete wrists[k]}
   // Skip each line while its gesture is still under way.
   for(let i=0;i<156;i++){
    clock+=1/60;
    const people=run(`(()=>{goldenPace('${room}/${setup}',${clock},${clock-shot});
     return ${room==='trench'?`goldenTrenchParty('${cue}',${i/60},${clock-entry},${clock-shot})`:`goldenPadParty('${cue}',${i/60},${clock-entry})`}.people})()`);
    for(const a of people){
     a.fitted=cast.standing(a.role);a.jaw=0;
     assert.ok(cast.draw(a,clock,renderer),a.role);
     const rig=rigs[a.role];rig[0].sample(rig[1]++);
     for(const {side,w,a:ankle} of a.fitted.bones){
      const j=side<0?2:8,f=a.fitted.frames[j+5],m=a.fitted.frames[j+2];
      const height=f[4]*ankle[0]+f[5]*ankle[1]+f[6]*ankle[2]+f[7]-ankle[1];
      if(!a.along)lift[a.role]=Math.max(lift[a.role]||0,Math.abs(height));
      const at=[0,4,8].map(k=>m[k]*w[0]+m[k+1]*w[1]+m[k+2]*w[2]+m[k+3]),key=a.role+side;
      if(wrists[key]){
       const speed=60*Math.hypot(...at.map((v,k)=>v-wrists[key][k]));
       worst=Math.max(worst,speed);assert.ok(speed<3.2,`${cue}: ${a.role} wrist jumps at ${speed} m/s`);
      }
      wrists[key]=at;
     }
    }
   }
  }
 }
 for(const [role,[rig]] of Object.entries(rigs)){
  const report=rig.result();
  assert.equal(report.segments.length,10);assert.ok(report.maxError<1e-5&&report.maxSocketGap<1e-5,role+JSON.stringify([report.maxError,report.maxSocketGap]));
 }
 for(const [role,height] of Object.entries(lift))assert.ok(height<.001,role+' floats '+height+' m');
 t.diagnostic('fastest wrist '+worst.toFixed(2)+' m/s');
});

test('the blast drops all three people, turns them to the hit and gets them moving',()=>{
 const {run,cast}=ground(),renderer={castRig:true,mesh(){}},seen={};
 for(let i=0;i<=360;i++){
  const t=i/60,people=run(`(()=>{goldenPace('pad/blast',${t},${t});return goldenPadParty('shock',${t},${t}).people})()`);
  for(const a of people.filter(a=>['kade','senet','nell'].includes(a.role))){
   a.fitted=cast.standing(a.role);a.jaw=0;cast.draw(a,t,renderer);
   const {h,k,a:ankle}=a.fitted.bones[0],put=(j,p)=>{const f=a.fitted.frames[j];return [0,4,8].map(r=>f[r]*p[0]+f[r+1]*p[1]+f[r+2]*p[2]+f[r+3])};
   const j=a.fitted.bones[0].side<0?2:8,hip=put(j+3,h),knee=put(j+4,k),foot=put(j+5,ankle);
   const u=hip.map((v,n)=>v-knee[n]),w=foot.map((v,n)=>v-knee[n]);
   const angle=Math.acos((u[0]*w[0]+u[1]*w[1]+u[2]*w[2])/Math.hypot(...u)/Math.hypot(...w))*180/Math.PI;
   (seen[a.role]??=[]).push({t,hip:hip[1],angle,look:a.look,x:a.pos[0],z:a.pos[2]});
  }
 }
 for(const [role,frames] of Object.entries(seen)){
  const at=t=>frames[Math.round(t*60)];
  assert.ok(at(0).angle>145,role+' starts on bent knees '+at(0).angle);
  assert.ok(at(1.5).angle<112&&at(0).hip-at(1.5).hip>.28,role+' does not crouch '+JSON.stringify([at(0),at(1.5)]));
  assert.ok(at(2).look[2]>25,role+' does not look for the hit');
  assert.ok(at(6).hip-at(1.5).hip>.18,role+' stays down');
 }
 assert.ok(seen.kade.at(-1).z-seen.kade[0].z>2,'Kade does not run for the hatch');
});

test('the painting holds the frame only until the people and materials arrive',()=>{
 const {run}=ground();
 run(`p.mission={goldenVisit:{room:'pad',time:0}};let drawn=0;renderer.mesh=renderer.card=()=>{drawn++};
  const image=Art.image;Art.image=()=>null;
  renderGoldenGround(p.mission.goldenVisit,'shock')`);
 assert.equal(run('storyBackdrop'),'golden-anchor-loading-cut');assert.equal(run('drawn'),0);
 run(`Art.image=()=>({width:2048,height:2048});renderGoldenGround(p.mission.goldenVisit,'shock')`);
 assert.equal(run('storyBackdrop'),null);assert.ok(run('drawn')>20);
});

test('raising an arm never uses the bench pose of the shared Rook and Kade models',()=>{
 const {cast}=ground();
 for(const role of ['rook','kade']){
  const upright=cast.standing(role);
  assert.equal(upright.support,null);assert.equal(upright.press,null);
  assert.equal(cast.standing(role),upright);assert.notEqual(upright.mesh.p.buffer,cast.install(role,readFileSync(cast.path(role))).mesh.p.buffer);
 }
});
