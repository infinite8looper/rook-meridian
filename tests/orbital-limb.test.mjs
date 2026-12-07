import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

test('the software planetary limb projects the same tangent rays at every range and attitude',()=>{
 const {run}=game();
 const error=run(`(()=>{
  let worst=0;
  for(const [width,height] of [[1280,720],[390,844]]){
   const cam={eye:[-42500,270,35000],basis:V.basis(.43,-.31,.2)};
   const view={cam,canvas:{width,height},lens:[.62*width/height,.62],project:SpaceRenderer.prototype.project};
   for(const ratio of [1.4,2.99999,3.00001,4.99999,5.00001,50,1500]){
    for(const direction of [[0,0,1],[.57,.03,1],[-.36,.38,1]]){
     const radius=42000,pos=mountToWorld(V.mul(V.unit(direction),radius*ratio),cam.eye,cam.basis,1);
     const ellipse=orbitalLimbEllipse(view,{pos,scale:[radius,radius,radius]});
     const c=Math.cos(ellipse.angle),s=Math.sin(ellipse.angle);
     for(const p of orbitalLimb(cam.eye,pos,radius)){
      const point=view.project(p),x=point.x*width-ellipse.x,y=point.y*height-ellipse.y;
      const normalized=((x*c+y*s)/ellipse.major)**2+((y*c-x*s)/ellipse.minor)**2;
      worst=Math.max(worst,Math.abs(normalized-1));
     }
    }
   }
  }
  return worst;
 })()`);
 assert.ok(error<1e-8,'maximum tangent error '+error);
});
