import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function linerFlight(){
 const {run}=game({startFree:false});
 run(`mountViewer=()=>{};
 const cloudCards=new Set(),rejectCard=renderer.card;
 renderer.card=(path,...args)=>{
  const [bank,region,shape]=path.split('/');
  if(bank==='veil19-cloud'&&['hiryuCloud','donryuCloud'].includes(region)&&['core','0','1','2','3'].includes(shape)){
   cloudCards.add(region);return;
  }
  return rejectCard(path,...args);
 };
 p=newPilot('free');p.system='Sigma-19';p.port='Luxury Liner Laniakea';spawnLocal();`);
 return run;
}

test('Laniakea’s public rooms and the surveyed Hiryu ellipsoid set the liner route music',()=>{
 const run=linerFlight();
 run(`let heard;AudioDeck.tick=(dt,state)=>{heard=state};const cue=()=>{tickSoundtrack(.1);return heard.veil19Music};
 stationPage('concourse');const deck=cue();doAction('dock:bar');const bar=cue();
 const services=['dispatch','ships','outfit','market','news'].map(tab=>{doAction('dock:'+tab);return cue()});
 const normal=()=>{p.port=null;enterFlight();world=world.filter(e=>!isHostile(e))};
 const center=nativeWreckPoint('Sigma-19',[-23162,0,-1942]);normal();
 flight.pos=V.add(center,[15000,0,0]);const edge=cue();flight.pos=V.add(center,[14999,0,0]);const inside=cue();
 flight.pos=V.add(center,[0,0,31000]);const outside=cue();
 const raider=add('enemy','Scanned raider',V.add(flight.pos,[0,0,2300]),{faction:'Liberty Rogues',r:7,health:100,maxHealth:100});
 const warning=cue(),earlyCombat=heard.combat;raider.pos=V.add(flight.pos,[0,0,1200]);cue();const battle=heard.combat;
 raider.dead=true;const clear=cue();p.system='Sigma-17';flight.pos=center;const other=cue();`);
 assert.deepEqual(JSON.parse(run('JSON.stringify([...cloudCards].sort())')),['donryuCloud','hiryuCloud']);
 assert.deepEqual(JSON.parse(run('JSON.stringify(services)')),Array(5).fill('linerDeck'));
 assert.deepEqual(JSON.parse(run('JSON.stringify([deck,bar,edge,inside,outside,warning,earlyCombat,battle,clear,other])')),
  ['linerDeck','linerLounge',null,'hiryuCloud',null,'sigmaDanger',false,true,null,null]);
});

test('normal flight selects Donryu or Gikka at its boundary and gives a detectable hostile priority',()=>{
 const run=linerFlight();
 run(`enterFlight();
 world=world.filter(e=>!isHostile(e));
 let mixerState;AudioDeck.tick=(dt,state)=>{mixerState=state};
 const cueAt=pos=>{flight.pos=pos;tickSoundtrack(.1);return mixerState.veil19Music};
 const donryu=nativeWreckPoint(p.system,[5711,0,-26948]),gikka=nativeWreckPoint(p.system,[22742,0,22494]);
 const dOutside=cueAt(V.add(donryu,[0,10001,0])),dInside=cueAt(V.add(donryu,[0,9999,0]));
 const gOutside=cueAt(V.add(gikka,[0,2001,0])),gInside=cueAt(V.add(gikka,[0,1999,0]));
 const raider=add('enemy','Intercept scout',V.add(flight.pos,[0,0,2300]),{faction:'Liberty Rogues',r:7,health:100,maxHealth:100});
 const alerted=cueAt(flight.pos);raider.pos=V.add(flight.pos,[0,0,1000]);cueAt(flight.pos);const fighting=mixerState.combat;
 raider.dead=true;const resumed=cueAt(flight.pos);
 p.port='Luxury Liner Laniakea';stationPage('bar');const room=cueAt(gikka);`);
 assert.deepEqual(JSON.parse(run('JSON.stringify([dOutside,dInside,gOutside,gInside,alerted,fighting,resumed,room])')),
  [null,'donryuCloud',null,'gikkaDust','sigmaDanger',true,'gikkaDust','linerLounge']);
});
