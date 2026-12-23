import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

test('the portrait projector follows the switch castings on every deck without changing the aft or desktop mask',()=>{
 const {run}=game();
 assert.ok(run(`Object.keys(flightDecks).every(frame=>{
  const im={},plate={fit:{frame},im,width:1180,height:880};
  const built=projectorOccluder(plate,'portrait');
  return built!==im&&built.width===700&&built.height===394&&
   projectorOccluder({...plate,width:1180.2},'portrait')===built&&
   projectorOccluder({...plate,aft:true},'portrait')===im&&
   projectorOccluder(plate,false)===im&&
   projectorOccluder({...plate,im:{}},'portrait')!==built&&
   projectorOccluder(plate,'portrait')!==projectorOccluder({...plate,width:890},'portrait');
 })`));
});

test('inboard dials receive wire returns and cannot reuse a different tray layout',()=>{
 const {run}=game();
 assert.ok(run(`(()=>{
  const im={},plate={fit:{frame:'fighter'},im,width:1080,height:612};
  const wide=projectorOccluder(plate,'landscape');
  return wide!==im&&wide===projectorOccluder(plate,'landscape')&&
    wide!==projectorOccluder(plate,'square')&&projectorOccluder({...plate,aft:true},'landscape')===im;
 })()`));
});

test('the split brass caps clear the throttle and all six firing switches, with four full-size directions on upright and short screens',()=>{
 const {run}=game();
 const geometry=run(`(()=>{const fit=cockpitFit(U.ships.find(s=>s.name==='Breakwater'));
  return [[1366,850],[390,844],[844,390],[800,800]].map(([w,h])=>{
   const compact=fighterRotorLayout(w,h,fit),width=Math.max(w,h*clamp(w/h,1.48,2.05))*fit.zoom;
   return {compact,boxes:[0,1].map(i=>fighterRotorBox(i,compact,width,h)),width,h};
  });
 })()`);
 const [desktop,portrait,,cropped]=geometry;
 assert.equal(desktop.compact,false);
 const [left,right]=desktop.boxes;
 assert.ok(left[0]>97.3+10.5&&left[0]+left[2]<144-8.75);
 assert.ok(right[0]>555+8.75);
 assert.equal(portrait.compact,'portrait');assert.equal(cropped.compact,'square');
 for(const sample of [portrait,cropped]){
  const [[x,y,w,h],[x2]]=sample.boxes;
  assert.ok(x+w<x2&&y+h<=234);
  assert.ok(w/2*sample.width/700>=44&&h*sample.h/394>=44);
 }
});

test('landscape flight keeps the reticle clear between the two instrument shoulders',()=>{
 const {run}=game();
 for(const [width,height] of [[568,320],[667,375],[844,390],[1024,768]]){
  const [port,starboard]=run(`[0,1].map(i=>fighterRotorBox(i,'landscape',${width},${height}))`);
  assert.ok(port[0]>0&&port[0]+port[2]<235&&starboard[0]>465&&starboard[0]+starboard[2]<700);
  assert.ok(port[1]+port[3]<259&&port[2]*width/1400>=44&&starboard[3]*height/394>=44);
 }
});

test('the live fighter dials share contact and fitting selection with the keyboard and update from the actual target',()=>{
 const {run}=game();
 run(`p.ship=U.ships.findIndex(s=>s.name==='Breakwater');spawnLocal();
  const e=world.find(q=>q.kind==='traffic'&&hasShipManifest(q)&&npcWeaponMounts(q).length>1);
  flight.pos=V.add(e.pos,[0,0,-100]);focusId=e.id;flight.throttle=.43;
  const deck={stage:document.createElement('div')};
  const draw=()=>updateFighterRotors(deck,cockpitFit(ship()),false,1366,850,fighterRotorReadings());
  draw();const turn=n=>doAction(deck.rotors.keys[n].dataset.action);`);
 assert.ok(run("deck.rotors.keys.length===4&&deck.rotors.keys[0].title.includes(e.name)"));
 run("turn(1);const next=focusId;turn(0);if(focusId!==e.id)throw Error('Reverse missed the contact');keyFlight('KeyT',{});");
 assert.ok(run("next!==e.id&&next===focusId"));
 run("keyFlight('KeyT',{shiftKey:true});turn(3);const first=e.trackedGun;turn(3);draw();const second=e.trackedGun,detent=fighterRotorReadings().steps[1];keyFlight('Semicolon',{});");
 assert.ok(run("first!=null&&first!==second&&e.trackedGun===first&&detent>0&&!e.scanReport&&flight.throttle===.43&&mode==='flight'"));
 run("turn(2);keyFlight('Quote',{});draw();");
 assert.ok(run("e.trackedGun===first&&deck.rotors.keys[2].title.includes(fighterRotorReadings().readings[1])"));
 run("updateFighterRotors(deck,{frame:'courier'},false,1366,850,null);");
 assert.ok(run('deck.rotors.hidden'));
});

test('each portrait tray leaves the centered sight open and has a foot on the lower instrument frame',()=>{
 const {run}=game();
 const results=run(`(()=>{
  const rows=[];
  for(const frame of Object.keys(flightDecks)){
   for(const [width,height] of [[845,580],[1180,879],[1530,1050]]){
    const seats=sillSeats(frame,width,height);
    const lamps=cockpitControls(flightDecks[frame],true).lamps[0][1];
    const plate={fit:{frame},width,height};
    const boxes=projectorControls(plate,'portrait');
    const covered=(u,v)=>boxes.some(([x,y,w,h])=>x<=u&&u<=x+w&&y<=v&&v<=y+h);
    for(const [x,y] of cockpitControls(flightDecks[frame],true).lamps)
     if(!covered(x,y+10))throw Error('unprotected indicator caption on '+frame);
    for(const [x,y,w,h] of sillInserts(plate.fit,width,height))
     if(!covered(x+w/2,y+h/2))throw Error('unprotected switch on '+frame);
    if(projectorControls({...plate,aft:true},'portrait').length)throw Error('forward switches blocked aft contacts');
    for(const [x,y,w,h] of seats)rows.push({frame,gap:Math.max(x-350,350-x-w)*width/700,edge:y+h,lamps});
    if(frame==='fighter')for(let i=0;i<2;i++){
     const [x,y,w,h]=fighterRotorBox(i,'portrait',width,height);
     if(y+h>=seats[i][1]||x<seats[i][0]||x+w>seats[i][0]+seats[i][2])throw Error("misaligned dial");
    }
   }
  }
  return rows;
 })()`);
 for(const r of results){
  assert.ok(r.gap>=17.99,r.frame+' left '+r.gap+' pixels beside the sight');
  assert.ok(r.edge<=r.lamps-10&&r.edge>=r.lamps-23,r.frame+' plate is over the lamp or detached');
 }
});
