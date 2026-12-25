import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

test('Parting Saw beams leave both mounted barrels through recoil and a banked turn',()=>{
 const {run}=game();
 const {fire,V,mountToWorld}=run(`
  world=[];focusId=null;renderer.cam=null;
  const saw=U.guns.findIndex(g=>g.name==='Parting Saw');
  const inspect=Items.weapon(U.guns[saw]);
  function fire(hull,second){
   p.ship=U.ships.findIndex(h=>h.name===hull);
   p.gun=saw;p.mounts=[saw];p.turretMounts=[];
   if(!second){
    Object.assign(flight,{view:'chase',pos:[81,-42,66],direction:V.basis(.74,-.34,.53),
     gunTimers:[],mountShots:{},mountFired:{},mountAim:{},energy:100});
   }else simTime+=1/U.guns[saw].rate+.0001;
   beamShots=[];updatePlayerEquipment(.25);
   const pose=playerMountPose(0,false,U.guns[saw]),traces=[];
   let gun;
   visitPlayerEquipment(flight,{cam:{eye:flight.pos},glow(){},mesh(key,make,pos,scale,basis){
    if(key.startsWith('mounted-gun-'))gun={key,p:make().p,pos,scale,basis};
   }});
   const fired=firePrimary('0');
   renderBeams({cam:{eye:V.add(flight.pos,[0,0,-30])},glow(){},beam(a,b){traces.push([a,b])}});
   return {gun,fired,traces,origin:beamShots[0]?.from,recoil:dist(pose.anchor,pose.center)};
  }
  ({fire,V,mountToWorld})`);
 for(const hull of ['Waylark','Lintel','Breakwater'])for(const second of [false,true]){
  const {gun,fired,traces,origin,recoil}=fire(hull,second);
  assert.equal(fired,true,hull);
  assert.equal(recoil>0,second,hull);
  assert.equal(traces.length,4);
  // Average distinct rim vertices directly from the independently drawn gun.
  const {p,pos,scale,basis}=gun;
  let tip=-Infinity;
  for(let i=2;i<p.length;i+=3)tip=Math.max(tip,p[i]);
  for(const side of [-1,1]){
   const ring=new Map();
   for(let i=0;i<p.length;i+=3)if(p[i]*side>0&&p[i+2]===tip){
    const xyz=p.slice(i,i+3);
    ring.set(xyz.join(','),xyz);
   }
   assert.ok(ring.size>=8);
   const center=V.mul([...ring.values()].reduce(V.add,[0,0,0]),1/ring.size);
   const expected=mountToWorld(center,pos,basis,scale);
   assert.ok(V.len(V.sub(traces[side+1][0],expected))<1e-6,gun.key);
  }
  assert.ok(V.len(V.sub(origin,V.mix(traces[0][0],traces[2][0],.5)))<1e-6);
  assert.deepEqual(traces[1][1],traces[3][1]);
 }
 assert.ok(run('inspect===Items.weapon(U.guns[saw])&&inspect!==Items.mountedWeapon(U.guns[saw])'));
});
