import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

test('Laniakea’s public rooms and the surveyed Hiryu ellipsoid set the liner route music',()=>{
 const {run}=game({startFree:false});
 run(`mountViewer=()=>{};p=newPilot('free');p.system='Sigma-19';p.port='Luxury Liner Laniakea';spawnLocal();
 let heard;AudioDeck.tick=(dt,state)=>{heard=state};const cue=()=>{tickSoundtrack(.1);return heard.veil19Music};
 stationPage('concourse');const deck=cue();doAction('dock:bar');const bar=cue();
 const services=['dispatch','ships','outfit','market','news'].map(tab=>{doAction('dock:'+tab);return cue()});
 const normal=()=>{p.port=null;enterFlight();world=world.filter(e=>!isHostile(e))};
 const center=nativeWreckPoint('Sigma-19',[-23162,0,-1942]);normal();
 flight.pos=V.add(center,[15000,0,0]);const edge=cue();flight.pos=V.add(center,[14999,0,0]);const inside=cue();
 flight.pos=V.add(center,[0,0,31000]);const outside=cue();
 const raider=add('enemy','Scanned raider',V.add(flight.pos,[0,0,2300]),{faction:'Liberty Rogues',r:7,health:100,maxHealth:100});
 const warning=cue(),earlyCombat=heard.combat;raider.pos=V.add(flight.pos,[0,0,1200]);cue();const battle=heard.combat;
 raider.dead=true;const clear=cue();p.system='Sigma-17';flight.pos=center;const other=cue();`);
 assert.deepEqual(JSON.parse(run('JSON.stringify(services)')),Array(5).fill('linerDeck'));
 assert.deepEqual(JSON.parse(run('JSON.stringify([deck,bar,edge,inside,outside,warning,earlyCombat,battle,clear,other])')),
  ['linerDeck','linerLounge',null,'hiryuCloud',null,'sigmaDanger',false,true,null,null]);
});
