// Record actual camera and mesh submissions in the game VM. The rectangle
// bounds the projected vertices before checking for occluding surfaces.
import {game} from './seed-chapter.mjs';
const {run}=game({startFree:false});
const width=Number(process.argv[2]??1600),height=Number(process.argv[3]??1000);
if(![width,height].every(n=>Number.isInteger(n)&&n>=1&&n<=4096))throw Error('Provide width and height in pixels from 1 to 4096.');
console.log('Hearth mesh bounds at '+width+' × '+height+' before occlusion');
run(`globalThis.devicePixelRatio=1;p=newPilot('classic');p.recruitment={};renderer.canvas={clientWidth:${width},clientHeight:${height},width:${width},height:${height}};
const submissions=[];
renderer.mesh=(id,source,pos,scale=1,basis=V.basis())=>{
 if(!/^(Hearth relief boat|Hearth rescue boarding stair|arrival supply [0-9]+|Hearth counter cloth|Hearth ambulance trolley)$/.test(id))return;
 const mesh=typeof source==='function'?source():source;
 submissions.push({id,mesh,pos,scale,basis});
};
function capture(place,age,watchingWard){
 submissions.length=0;
 p.recruitment.watchingWard=watchingWard;
 hearthBarVisit={place,age,clock:age,speaker:'',line:'',lineAge:0};
 renderHearthBar(0);
 SpaceRenderer.prototype.resize.call(renderer,'native');
 return {cam:renderer.cam,lens:renderer.lens,submissions};
}`);

const {mount,project}=run('({mount:mountToWorld,project:SpaceRenderer.prototype.project})');
function extent({mesh,pos,scale,basis},frame){
 const p=mesh.p;
 let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity,depth=Infinity;
 for(let i=0;i<p.length;i+=3){
  const v=mount([p[i],p[i+1],p[i+2]],pos,basis,scale);
  const {x,y,z}=project.call(frame,v);
  if(z<=0)continue;
  depth=Math.min(depth,z);
  left=Math.min(left,x);right=Math.max(right,x);
  top=Math.min(top,y);bottom=Math.max(bottom,y);
 }
 if(left>=1||top>=1||bottom<=0||right<=0)return;
 const w=Math.round(width*(Math.min(1,right)-Math.max(0,left)));
 const h=Math.round(height*(Math.min(1,bottom)-Math.max(0,top)));
 return {triangles:p.length/9,width:w,height:h,nearestDepthMetres:Number(depth.toFixed(2))};
}
for(const [place,age,ward] of [['counter',6,false],['booth',3,false],['booth',3,true]]){
 const {cam,lens,submissions}=run('capture('+JSON.stringify(place)+','+age+','+ward+')');
 if(!submissions.some(s=>s.id==='Hearth relief boat')||!submissions.some(s=>s.id==='arrival supply 2'))throw Error('Check the Hearth camera and mesh names');
 const frame={cam,lens};
 console.log(ward?'Admissions':place);
 for(const s of submissions){
  const result=extent(s,frame);
  if(result)console.log(s.id,JSON.stringify(result));
 }
}
