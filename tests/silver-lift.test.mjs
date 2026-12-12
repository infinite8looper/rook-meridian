import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

test('Silver Spire has a clear shaft for the full swept car, including roof and guide shoes',()=>{
 const {run}=game();
 run(`const cage=contactTree(Landmarks.silverLiftCar()),low=V.add(cage.lo,[-59,-73,20]),high=V.add(cage.hi,[-59,89,20]);
 const fixed=[Landmarks.silverLiftWorks(),Landmarks.silverOutcrop()];`);
 // Reject even a triangle's bounding box inside the swept prism. This is
 // intentionally stricter than testing the car only at each landing.
 const blocked=run(`fixed.map(m=>{
   for(let i=0;i<m.p.length;i+=9){
    if(low.every((v,k)=>{
      const a=m.p[i+k],b=m.p[i+k+3],c=m.p[i+k+6];
      return Math.max(a,b,c)>=v&&Math.min(a,b,c)<=high[k];
    }))return m.p.slice(i,i+9);
   }
   return null;
 })`);
 for(const face of blocked)assert.equal(face,null);
});

test('dispatch can see both corners and the centre of the gate through a full lift cycle',()=>{
 const {run}=game();
 assert.ok(run(`[Landmarks.silverOutcrop(),Landmarks.silverLiftWorks()].every(mesh=>{
   for(let y=-73;y<=89;y++)for(const x of [-66,-59,-52]){
     const d=V.sub([x,y,26.8],silverDeskEye);
     if(meshContact(mesh,silverDeskEye,V.unit(d),V.len(d)))return false;
   }
   return true;
 })`));
 run("p=newPilot('free')");
 assert.ok(run('[60,63,66].every(t=>silverLiftHeight(t)===-73)&&[18,21,24].every(t=>silverLiftHeight(t)===89)'));
 assert.ok(run('Array.from({length:840},(_,i)=>i/10).every(t=>Math.abs(silverLiftHeight(t+.1)-silverLiftHeight(t))<.68)'));
});
