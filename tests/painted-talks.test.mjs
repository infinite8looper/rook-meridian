import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {game} from '../scripts/game-vm.mjs';

// Every conversation with painted close-ups, as [scene, the painted lines].
const talks=run=>[
 ['windowBooth',{},run('[...hearthMeetings.bar,...Object.values(hearthConcerns).flatMap(({ask,answer,callback})=>[ask,answer,callback].map(line=>["",line]))]')],
 ['windowBooth',{company:true},run('ashbyRooms.bar')],
 ['windowBooth',{company:true,reunion:true},run("['toast','change','window','neither','wardBar','medal','glance'].map(key=>sphereTalk[key])")],
 ['captainTalk',{},run('[...Object.values(captainLines),...Object.values(eyeletLines)]')],
 ['copperTalk',{},run("Object.keys(copperTalk.cues).map(line=>['',line])")],
 ['lastBooth',{},run("['coat','recovery','terms','keep','later','replyKeep','replyLater'].map(key=>sphereTalk[key])")],
 ['barDelegation',{},run("['envoy','introduction','free'].map(key=>sphereTalk[key])")],
 ['pubTable',{},run("Object.entries(quillTalk).map(([key,[speaker,line]])=>[speaker,line,key])")]
];

test('each painted line shows its pictures in order and leaves the rest to the live room',()=>{
 const run=game(),assets=readFileSync(new URL('../src/assets.js',import.meta.url),'utf8');
 run('Art').image=()=>({naturalWidth:1672});
 const shown=new Set();
 for(const [name,view,lines] of talks(run)){
  const scene=run(name);let painted=0;
  for(const [,line,key] of lines){
   const at=lineAge=>scene.plate({...view,line,key,lineAge});
   if(![0,1,2,3,4,5,6,7,8,9].some(at))continue;
   painted++;let last=-1;
   for(let t=0;t<14;t+=.05){
    const plate=at(t);if(!plate)continue;
    assert.ok(plate.at>=last&&plate.at<=t+1e-9,line);last=plate.at;
    for(const move of plate.drift)for(const value of move)assert.ok(value>=0&&value<=1,line+' drifts off the picture');
    shown.add(plate.file);
   }
  }
  assert.ok(painted>=3,name+' '+JSON.stringify(view)+' has '+painted+' painted lines');
 }
 for(const file of shown){
  assert.ok(existsSync(new URL('../assets/'+file,import.meta.url)),file);
  assert.ok(assets.includes(`"${file}"`),file+' is not in the asset list');
 }
 // Nothing painted for a close-up is left unused.
 for(const [,file] of assets.matchAll(/"(art\/(?:booth|captain|copper|pub|last|delegation)-(?:kade|rook|strider|voss|ward|petra|orrel|three|pair|all|handshake)[a-z-]*\.webp)":/g))
  assert.ok(shown.has(file),file+' is never shown');
});

test('a picture that has not arrived leaves its whole line to the live room',()=>{
 const run=game(),scene=run('captainTalk'),line=run('captainLines.intro[1]'),view={line,lineAge:.1};
 run('Art').image=file=>/kade/.test(file)?{}:null;
 assert.equal(scene.plate(view),null);
 // Arriving a moment later it may still open the line. After that it waits.
 run('Art').image=()=>({});assert.ok(scene.plate(view));
 const late={line,lineAge:.1};run('Art').image=()=>null;scene.plate(late);late.lineAge=2;scene.plate(late);
 run('Art').image=()=>({});assert.equal(scene.plate(late),null);
});
