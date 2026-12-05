/* Draw-order audit for the Canvas painter. Use with
     node scripts/canvas-frame-times.mjs --scene <name> --inspect scripts/canvas-order-probe.js --advance 8
   On one frame it records every mesh triangle the renderer fills on the main canvas, in the
   order it fills them, and finds the camera depth of each from the queued meshes. A coarse
   grid of sample points then compares the triangle painted last at each point (what the pilot
   sees) with the triangle that is really nearest there. A point is wrong when the visible
   triangle lies behind the nearest one by more than the stated margin.
   Not covered: triangles clipped by the near plane or a cloak plane, hulls drawn through the
   cached distant-hull tiles, planets, cards, exhaust and fields. */
(()=>{
 const r=renderer,finish=r.finish,ctx=r.ctx,spacing=2,target=rookMeasure.orderFrame||6,near=.21;
 let calls=0,result=null,capture=null,points=null,fresh=false;
 const own={beginPath:ctx.beginPath,moveTo:ctx.moveTo,lineTo:ctx.lineTo,fill:ctx.fill};
 ctx.beginPath=function(){if(capture){points=[];fresh=true}return own.beginPath.call(this)};
 ctx.moveTo=function(x,y){if(capture&&points)points.push(x,y);return own.moveTo.call(this,x,y)};
 ctx.lineTo=function(x,y){if(capture&&points)points.push(x,y);return own.lineTo.call(this,x,y)};
 ctx.fill=function(...a){
  if(capture&&fresh&&points){
   fresh=false;
   const hit=points.length===6?capture.lookup.get(points.join()):null;
   if(hit){capture.xy.push(...points);capture.z.push(hit[0],hit[1],hit[2]);capture.face.push(hit[3])}
   else if(points.length>=6)capture.unmatched++;
  }
  return own.fill.apply(this,a);
 };
 function describe(o){return (o.owner?(o.owner.kind||'pilot')+' '+String(o.owner.name||'').slice(0,24):'unowned')+' ('+o.obj.m.p.length/9+' triangles)'}
 // The same projection as SpaceRenderer.drawCanvasMesh, for triangles wholly ahead of the near plane.
 function index(faces,lookup){
  const w=r.canvas.width,h=r.canvas.height,sx=w/(2*r.lens[0]),sy=h/(2*r.lens[1]);
  faces.forEach((o,face)=>{
   if(!o.obj||o.mode===1||o.jet||o.field||o.card)return;
   const {obj,pos,scale,basis}=o,p=obj.m.p,n=obj.m.n;
   const relative=V.sub(pos,r.cam.eye),eye=basis.map((axis,i)=>-V.dot(relative,axis)/scale[i]);
   const offset=r.cam.basis.map(axis=>V.dot(relative,axis)),matrix=r.cam.basis.map(axis=>basis.map((b,i)=>V.dot(axis,b)*scale[i]));
   for(let i=0;i<p.length;i+=9){
    if(o.mode!==15&&n[i]*(eye[0]-p[i])+n[i+1]*(eye[1]-p[i+1])+n[i+2]*(eye[2]-p[i+2])<0)continue;
    const xy=[],z=[];
    for(let j=i;j<i+9;j+=3){
     const x=p[j],y=p[j+1],q=p[j+2];
     const cx=offset[0]+matrix[0][0]*x+matrix[0][1]*y+matrix[0][2]*q,cy=offset[1]+matrix[1][0]*x+matrix[1][1]*y+matrix[1][2]*q,cz=offset[2]+matrix[2][0]*x+matrix[2][1]*y+matrix[2][2]*q;
     xy.push(w*.5+cx*sx/cz,h*.5-cy*sy/cz);z.push(cz);
    }
    if(z[0]>=near&&z[1]>=near&&z[2]>=near)lookup.set(xy.join(),[z[0],z[1],z[2],face]);
   }
  });
 }
 function audit(faces){
  const w=r.canvas.width,h=r.canvas.height,cols=Math.ceil(w/spacing),rows=Math.ceil(h/spacing),{xy,z,face}=capture;
  const topInv=new Float32Array(cols*rows),top=new Int32Array(cols*rows).fill(-1),bestInv=new Float32Array(cols*rows),best=new Int32Array(cols*rows).fill(-1);
  for(let k=0;k<face.length;k++){
   const x0=xy[6*k],y0=xy[6*k+1],x1=xy[6*k+2],y1=xy[6*k+3],x2=xy[6*k+4],y2=xy[6*k+5];
   const area=(x1-x0)*(y2-y0)-(x2-x0)*(y1-y0);if(Math.abs(area)<1e-9)continue;
   const i0=1/z[3*k],i1=1/z[3*k+1],i2=1/z[3*k+2];
   const left=Math.max(0,Math.ceil((Math.min(x0,x1,x2)-.5)/spacing)),right=Math.min(cols-1,Math.floor((Math.max(x0,x1,x2)-.5)/spacing));
   const upper=Math.max(0,Math.ceil((Math.min(y0,y1,y2)-.5)/spacing)),lower=Math.min(rows-1,Math.floor((Math.max(y0,y1,y2)-.5)/spacing));
   for(let row=upper;row<=lower;row++)for(let col=left;col<=right;col++){
    const x=col*spacing+.5,y=row*spacing+.5;
    const a=((x1-x)*(y2-y)-(x2-x)*(y1-y))/area,b=((x2-x)*(y0-y)-(x0-x)*(y2-y))/area,c=1-a-b;
    if(a<0||b<0||c<0)continue;
    const inv=a*i0+b*i1+c*i2,at=row*cols+col;
    topInv[at]=inv;top[at]=k;
    if(inv>bestInv[at]){bestInv[at]=inv;best[at]=k}
   }
  }
  const margins=[.0025,.02],wrong=[0,0],kinds={},pairs=new Map();let covered=0;
  for(let at=0;at<top.length;at++){
   if(top[at]<0)continue;covered++;
   const seen=1/topInv[at],nearest=1/bestInv[at],gap=seen-nearest;
   margins.forEach((m,i)=>{if(gap>m*nearest+.02)wrong[i]++});
   if(gap<=margins[1]*nearest+.02)continue;
   const a=faces[face[top[at]]],b=faces[face[best[at]]];
   const kind=a===b?'inside one mesh':a.owner&&a.owner===b.owner?'between meshes of one body':'between bodies';
   kinds[kind]=(kinds[kind]||0)+1;
   const name=describe(a)+' over '+describe(b),col=at%cols,row=(at-col)/cols,x=col*spacing,y=row*spacing;
   const pair=pairs.get(name)||{kind,points:0,box:[x,y,x,y],gap:0};
   pair.points++;pair.gap=Math.max(pair.gap,Math.round(gap*100)/100);
   pair.box=[Math.min(pair.box[0],x),Math.min(pair.box[1],y),Math.max(pair.box[2],x),Math.max(pair.box[3],y)];pairs.set(name,pair);
  }
  const share=v=>Math.round(1e4*v/Math.max(1,covered))/100;
  return {frame:calls,sampleSpacing:spacing,trianglesFilled:face.length,unmatchedFills:capture.unmatched,samplePointsOnMeshes:covered,
   wrongBeyondQuarterPercent:wrong[0],wrongBeyondQuarterPercentShare:share(wrong[0]),wrongBeyondTwoPercent:wrong[1],wrongBeyondTwoPercentShare:share(wrong[1]),
   wrongBeyondTwoPercentByKind:kinds,
   worst:[...pairs].sort((a,b)=>b[1].points-a[1].points).slice(0,10).map(([name,v])=>({where:name,...v}))};
 }
 r.finish=function(...a){
  if(result||this.gl||a[0]||++calls<target||!this.faces?.length)return finish.apply(this,a);
  const faces=[...this.faces];
  capture={lookup:new Map(),xy:[],z:[],face:[],unmatched:0};index(faces,capture.lookup);
  try{return finish.apply(this,a)}finally{capture.lookup=null;result=audit(faces);capture=null}
 };
 rookMeasure.report=()=>result||{error:'No Canvas flight frame was audited'};
})()
