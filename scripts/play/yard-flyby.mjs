// Seed a stopped inspection approach at Silver Harbor. Use the normal
// save reader and helm, so fog, lighting, other traffic and collisions run.
import {readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import assert from 'node:assert/strict';

// Sample each glazed bay at the glass, away from the crossbars. Long
// plates on the far side can cover whole rows when sorted by centre.
function visiblePanes(){
 if(renderer.gl)return null;
 const lab=world.find(e=>e.name==='Frostline test laboratory 1');
 const {width:w,height:h}=renderer.canvas,pixels=renderer.ctx.getImageData(0,0,w,h).data;
 const basis=V.basis(lab.yaw,lab.pitch,lab.roll);
 return [-11.9,0,11.9].map(center=>{
  let visible=0;
  for(let j=-3;j<=3;j++){
   const warm=j===(center===0?-2:2);
   let lit=0;
   for(const dy of [-.18,.11,.5])for(const dz of [-.28,.28]){
    const pt=mountToWorld([5.105,dy,center+1.31*j+dz],lab.pos,basis,lab.scale);
    const {x,y,z}=renderer.project(pt);
    if(z<=0||x<0||x>=1||y<0||y>=1)continue;
    const i=4*(Math.floor(x*w)+w*Math.floor(y*h));
    const r=pixels[i],g=pixels[i+1],b=pixels[i+2];
    if(warm?r>b+28&&g>b+10:b>r+18&&b>g+5)lit++;
   }
   if(lit>=5)visible++;
  }
  return visible;
 });
}

export default async function yardFlyby(play){
 const {pilot}=JSON.parse(await readFile(process.env.AMBER_PILOT,'utf8'));
 assert.equal(pilot.system,'Alaska');
 for(const [shot,center,offset] of [
  ['lab',[61411,0,31581],[-105,18,-55]],
  ['broadside',[61411,0,31581],[-105,8,0]],
  ['works',[61931,0,29550],[90,48,-186]]
 ]){
  const [x,y,z]=offset;
  const loc={pos:center.map((v,i)=>v+offset[i]),yaw:Math.atan2(-x,-z),pitch:Math.asin(-y/Math.hypot(...offset)),
   manualDrive:{vel:[0,0,0],throttle:0,charge:0,thruster:100}};
  const approach={format:'rook-meridian-pilot-3',pilot:{...pilot,port:null,loc}};
  await writeFile(join(play.output,shot+'-seed.json'),JSON.stringify(approach));
  await play.loadSave(approach);
  await play.wait(800);
  assert.ok(await play.evaluate('mode==="flight"&&dist(flight.pos,'+JSON.stringify(loc.pos)+')<2'));
  await play.shot(shot);
  if(shot!=='works'){
   const counts=await play.evaluate('('+visiblePanes.toString()+')()');
   if(counts){
    play.note('Visible panes by chamber '+counts);
    assert.ok(counts.every(n=>n>=6),'glazing hidden in '+shot+' '+counts);
   }
  }
  await play.measureRate(1100,shot);
  await play.hold('KeyW',460);await play.wait(780);await play.shot(shot+'-near');
  assert.ok(await play.evaluate('flight.speed>10&&dist(flight.pos,'+JSON.stringify(center)+')<'+(Math.hypot(...offset)-10)));
 }
 play.assertNoErrors();
}
