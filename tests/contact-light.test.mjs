import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

test('field and plating impacts light the contact point and follow the moving hull',()=>{
 const {run}=game();
 run(`world=[];eventsFX=[];debris=[];
 const body=makeEnemy([0,0,480],false,0,{targetType:'platform'});
 Object.assign(body,{shield:12,health:125,vel:[7,0,0]});
 const point=[0,0,454],hit={entity:body,point};
 const strike=()=>resolveVesselProjectile({damage:4,shieldDamage:5,weaponKind:'laser'},hit,true,'player');
 strike();`);
 assert.ok(run("body.shield===7&&body.health===125&&eventsFX.length===1&&!debris.length"));
 assert.ok(run("eventsFX[0].type==='shield'&&dist(eventsFX[0].pos,point)===0"));
 run('body.shield=0;strike()');
 assert.ok(run('body.health===121&&eventsFX.length===1&&debris.length===4'));
 assert.ok(run('debris.every(q=>dist(q.pos,point)===0&&q.vel[2]<0&&q.streak&&q.size<1.01&&q.ttl<.35)'));
 run('body.shield=2;strike();point[2]=0');
 assert.ok(run("body.health<121&&eventsFX.length===2&&debris.length===8&&debris.every(q=>q.pos[2]===454)"));
});
