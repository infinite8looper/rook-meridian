// Compare an actual reused layer to a fresh paint from the identical
// camera. Run separately from gate-wing so readback cannot bias timings.
import assert from 'node:assert/strict';

export default async function wallPass(play){
 await play.loadSave(process.env.AMBER_PILOT);
 await play.waitFor('!!renderer.wallView',9000);
 await play.evaluate(`(()=>{
  const draw=renderer.drawCanvasMesh,report=window.wallCheck={paints:0,reuses:0};
  renderer.drawCanvasMesh=function(o,body){
   const before=this.wallView;
   const result=draw.call(this,o,body);
   if(o.obj.m.canvasSummit==null)return result;
   if(before!==this.wallView){report.paints++;return result}
   const view=this.lastWallPose,target=canvasWallView(before,view);
   if(!target||target[0]===0)return result;
   report.reuses++;
   if(!report.paints||report.reuses<2)return result;
   this.drawCanvasMesh=draw;
   const {w,h}=view;
   function pixels(reuse){
    const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#061122';ctx.fillRect(0,0,w,h);
    const copy=Object.create(renderer);
    Object.assign(copy,{ctx,canvas,lastWallPose:null,wallView:reuse?before:null});
    draw.call(copy,o,body);
    return ctx.getImageData(0,0,w,h).data;
   }
   const a=pixels(true),b=pixels(false);
   let total=0,changed=0,large=0,visible=0;
   for(let i=0;i<a.length;i+=4){
    if(b[i]===6&&b[i+1]===17&&b[i+2]===34)continue;
    const d=Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]));
    visible++;total+=d;if(d>0)changed++;if(d>24)large++;
   }
   Object.assign(report,{target,visible,changed,mean:total/visible,large:large/visible});
   return result;
  };
  return true;
 })()`);
 await play.waitFor('!!wallCheck.target',9000);
 const check=await play.evaluate('wallCheck');
 play.note(JSON.stringify(check));
 await play.shot('wall');
 assert.ok(check.visible>100000&&check.changed>1000);
 assert.ok(check.mean<3&&check.large<.01);
 play.assertNoErrors();
}
