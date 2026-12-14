// Check the actual canvas type against the HUD in CSS pixels as the
// reserve joins the gate. Measurements are separate from timed flights.
import assert from 'node:assert/strict';

export async function measureAftInk(play){
 const read=play.evaluate;
 await read(`(()=>{
  const log=window.aftInk={frames:0,glass:0,shell:0,blocked:0,examples:{},names:{}};
  const paint=projectedText,overlay=overlayFlight,scan=drawProjectorContacts;
  // Read before the browser presents the GL buffer. The glass, contact
  // boxes and grid are separate layers and cannot supply surface detail.
  function ice(){
   const r=renderer,body=world.find(e=>e.kind==='planet'&&e.name==='Toledo');
   if(!body)return;
   const q=r.project(body.pos),{width:w,height:h}=r.canvas;
   const radius=body.r*h/(2*r.lens[1]*q.z),half=Math.floor(radius*.54),side=2*half;
   const x=Math.round(q.x*w)-half,y=Math.round(q.y*h)-half;
   if(half<4||x<0||x+side>w||y<0||y+side>h)return;
   const gl=r.gl,rgba=gl?new Uint8Array(side*side*4):r.ctx.getImageData(x,y,side,side).data;
   if(gl)gl.readPixels(x,h-y-side,side,side,gl.RGBA,gl.UNSIGNED_BYTE,rgba);
   const brightness=[];
   for(let i=0;i<rgba.length;i+=4)brightness.push((rgba[i]+2*rgba[i+1]+rgba[i+2])*.25);
   brightness.sort((a,b)=>a-b);
   const level=t=>brightness[Math.floor(brightness.length*t)];
   return {radius,contrast:level(.9)-level(.1),column:r.fog.orbitalColumn,range:r.fog.sensorRange};
  }
  let glass=[],shell=[];
  drawProjectorContacts=function(...args){
   if(!args[8]?.only)shell=[];
   return scan(...args);
  };
  projectedText=function(g,text,x,y,outline){
   paint(g,text,x,y,outline);
   if(!lookingBack()||!text)return;
   const pane=g===canopyProjection?.ink;
   if(!pane&&g.canvas!==projectorReturns)return;
   const m=g.getTransform(),sx=innerWidth/g.canvas.width,sy=innerHeight/g.canvas.height;
   const a=g.measureText(text);
   const px=[x-a.actualBoundingBoxLeft,x+a.actualBoundingBoxRight];
   const py=[y-a.actualBoundingBoxAscent,y+a.actualBoundingBoxDescent];
   const corners=px.flatMap(u=>py.map(v=>[(m.a*u+m.c*v+m.e)*sx,(m.b*u+m.d*v+m.f)*sy]));
   const xs=corners.map(c=>c[0]),ys=corners.map(c=>c[1]);
   (pane?glass:shell).push({text,left:Math.min(...xs),right:Math.max(...xs),top:Math.min(...ys),bottom:Math.max(...ys)});
  };
  overlayFlight=function(){
   glass=[];overlay();
   if(!lookingBack()||!projectorSample?.aft)return;
   log.frames++;
   if(!log.ice&&transit?.age>.25)log.ice=ice();
   const nodes=document.querySelectorAll('#ui>.hudtop button,#ui>.hudtop .hudlocation,#ui>.external-instruments>*,#ui>.maneuvers,#ui>.gear,#ui>.tele,#ui>.comms:not(.hidden),#ui>.obj,#ui>#rell-link:not([hidden]),#ui>.police-demand:not([hidden]),#ui>.aft-return,#ui>.aft-warning-lamp:not([hidden]),#toast');
   if(document.querySelector('#ui>#rell-link:not([hidden]),#ui>.police-demand:not([hidden])'))log.calls=(log.calls||0)+1;
   const obstacles=[];
   for(const el of nodes){
    if(!el.checkVisibility({visibilityProperty:true}))continue;
    if(el.id==='toast'&&getComputedStyle(el).opacity==='0'&&!el.classList.contains('show'))continue;
    const box=el.getBoundingClientRect();
    if(box.width&&box.height)obstacles.push([el.id||el.classList[0]||el.tagName,box]);
   }
   for(const [layer,labels] of [['glass',glass],['shell',shell]])for(const a of labels){
    log[layer]++;
    log.names[a.text.split('  ')[0]]=1;
    for(const [panel,b] of obstacles){
     const gap=Math.max(a.left-b.right,b.left-a.right,a.top-b.bottom,b.top-a.bottom);
     if(gap>=5)continue;
     log.blocked++;
     const key=layer+' / '+panel;
     if(!log.examples[key]||log.examples[key].gap>gap)log.examples[key]={text:a.text,gap:+gap.toFixed(2),frame:log.frames};
    }
   }
  };
  return true;
 })()`);
}
export default async function aftInk(play){
 await play.loadSave(process.env.AMBER_PILOT);
 const read=play.evaluate;
 await measureAftInk(play);
 await play.tap('KeyN');await play.tap('F3');await play.keyDown('KeyV');
 try{
  await play.waitFor('!!transit',25000);
  await play.wait(500);await play.shot('approach');
  await play.waitFor("p.system==='Omicron Major'",17000);
  await play.wait(550);await play.shot('release');
  const result=await read('aftInk');
  play.note(JSON.stringify({...result,names:Object.keys(result.names).length}));
  assert.ok(result.frames>50&&result.glass>20&&result.shell>20);
  if(play.width>=1200)assert.ok(result.ice?.contrast>10,'The ice planet has lost its shading');
  assert.equal(result.blocked,0);
 }finally{await play.keyUp('KeyV')}
 play.assertNoErrors();
}
