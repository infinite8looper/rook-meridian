// Keep the frozen 06–08 pigment functions in one browser-local scope.
// Only the file readers change. Every chart is cut from Kez 01 pixels.
import {readFileSync} from 'node:fs';
import {project} from './reference-tailor.mjs';
import {kezCanvas,dyeCanvas} from './kez-shirt-pigment.mjs';
import {lowerCharts,lowerDye} from './kez-lower-pigment.mjs';
import {patches,skinCharts} from './kez-hands-pigment.mjs';
import {cuff} from './kez-shirt.mjs';

function section(source,at,end){
 const i=source.indexOf(at),j=end?source.indexOf(end,i):source.length;
 if(i<0||j<i)throw Error('Changed material helper '+at);
 return source.slice(i,j);
}
const file=name=>readFileSync(new URL('./kez-'+name+'.mjs',import.meta.url),'utf8');
export function standingMaterials(){
 const hands=file('hands').replace(/^export /gm,'');
 const light=section(file('hands-render'),'function occlusion','export function renderHands');
 const jacket=section(String(kezCanvas),'const patch=');
 const lower=section(String(lowerCharts),'const shifts=');
 const exposed=section(String(skinCharts),'for(const [name,[key');
 return `function kezMaterials(sheets,views,skin){
 ${hands}
 const gaussian=bell,range=8000;
 ${project}
 ${cuff}
 ${light}
 function canvas(){
  const sheet=sheets.body,source='',rearSource='',grain=new Uint8Array(112*90*4);
  for(let j=0;j<90;j++){
   const start=4*(sheets.rear.w*(356+j)+150);
   grain.set(sheets.rear.pixels.subarray(start,start+448),448*j);
  }
  ${jacket}
 function legwear(){
  const {body,rear}=sheets,hashes={};
  ${lower}
 function skinMaps(){
  const maps={},mean={},source={},patches=${JSON.stringify(patches)};
  ${exposed}
 const mirror=(x,n)=>Math.floor(Math.abs(Math.abs(x)%(2*n)-n));
 ${lowerDye}
 ${dyeCanvas}
 const charts=skinMaps();
 return {jacket:dyeCanvas(canvas()),lower:lowerDye(legwear()),charts,
  hand:finishHand(charts,handFrames(skin)),chest,occlusion,cuff};
}`;
}

// Select the exact 08 hand triangles without cutting either wrist on
// the underlying body. Only the renderer needs separate material IDs.
export function kezDisplay([body,...parts]){
 const hands=new Set(body.handFaces),palm=[],rest=[];
 body.triangles.forEach((t,i)=>(hands.has(i)?palm:rest).push(t));
 const inside=parts.filter(m=>m.layer==='shirt'&&(m.kind==='canvas'||m.name.startsWith('Cuff ')))
  .map(m=>({...m,inside:true,triangles:m.triangles.map(([a,b,c])=>[c,b,a])}));
 const all=[{...body,triangles:rest},{...body,triangles:palm,kind:'palm'},...parts,...inside];
 const prepared=all.map(m=>{
  const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
  for(const p of m.vertices)for(let i=0;i<3;i++){
   lo[i]=Math.min(lo[i],p[i]);hi[i]=Math.max(hi[i],p[i]);
  }
  const bounds=Array.from({length:8},(_,n)=>lo.map((x,j)=>n&(1<<j)?hi[j]:x));
  return {m,bounds};
 });
 return (enabled,show,w,h,drag=false)=>{
  const meshes=[];
  for(const [i,{m,bounds}] of prepared.entries()){
   if(!enabled(m.control||m.layer))continue;
   if(m.layer==='shirt'&&(m.kind==='brass'||m.kind==='thread')&&!enabled('stitch'))continue;
   if(m.layer==='boots'&&m.kind==='lace'&&!enabled('laces'))continue;
   if(drag&&m.control==='curls'&&i%5)continue;
   const screen=bounds.map(show);
   if(screen.every(p=>p[0]<0)||screen.every(p=>p[0]>w)||
      screen.every(p=>p[1]<0)||screen.every(p=>p[1]>h))continue;
   meshes.push(m);
  }
  return meshes;
 };
}

// Worn work cloth in the lower left of face-1, below the shoulder
// seam and clear of the outer leaf. Break up the broad repeated weave
// on the upper jacket without changing any underlying panel or stitch.
export function kezWear(face,m,x,y,z,light,pixels,i){
 const {abs,min,max,sin,exp,floor}=Math;
 const t=min(1,max(0,(y-1300)/90));
 if(t===0)return;
 const sample=(u,v)=>{
  const a=floor(abs(abs(u)%120-60)),b=floor(abs(abs(v)%82-41));
  return face.pixels[4*(39+a+face.w*(465+b))];
 };
 const micro=sample(1.4*x+.73*z+4*sin(.13*y),1.39*y-.76*z+3*sin(.11*x));
 const cross=sample(1.25*z-.64*y+3*sin(.17*x),.94*x+.8*y+2*sin(.14*z));
 const grain=(micro-79.49)*.65+(cross-79.49)*.58;
 const roll=abs(x)-15-.40*(y-1400)-.5*max(0,y-1440);
 const lip=exp(-(((roll-7)/5.8)**2));
 const turn=m.name.startsWith('Neck turn')||m.name.startsWith('Lining fold');
 const edge=abs(x+3)-(y-1326)*73/139;
 const ridge=exp(-(((edge-6)/6)**2));
 const inner=m.kind==='lining'||m.kind==='facing';
 const seam=m.kind==='welt'||m.kind==='thread';
 const wear=seam?24:turn?34*lip+5:inner?18*ridge-1:3;
 const rim=inner?.69:seam?.83:1;
 for(let k=0;k<3;k++){
  const base=pixels[i+k],dye=inner?42-4*k:69-10*k;
  const relief=grain*rim+wear+(light-.8)*(turn?12:26);
  pixels[i+k]+=t*((dye-base)*(seam?.05:.39)+relief);
 }
}

export function finishKez(meshes,rgba,ids,xyz,depth,w,h,sheets,views,on,S,C,ppm,skin,stats){
 if(!on||!sheets.face||!sheets.body||!sheets.rear)return;
 const {jacket,lower,hand,chest,occlusion,cuff,charts}=sheets.work??=kezMaterials(sheets,views,skin);
 const head=new Float32Array(depth.length);
 const dressed=meshes.some(m=>m.layer==='shirt');
 for(let i=0;i<depth.length;i++){
  if(!depth[i])continue;
  const m=meshes[ids[i]],p=i*4,x=xyz[3*i],y=xyz[3*i+1],z=xyz[3*i+2];
  if(m.layer==='shirt'){
   const light=rgba[p]/150;
   jacket(m.kind,x,y,z,light,rgba,p);
   if(y>1300)kezWear(sheets.face,m,x,y,z,light,rgba,p);
   if(m.inside)for(let k=0;k<3;k++)rgba[p+k]*=.53;
  }else if(m.layer==='trousers'||m.layer==='boots')lower(m,x,y,z,rgba[p]/150,rgba,p);
  else if(m.kind==='palm'&&(dressed||y<cuff(x,z))){
   const shadow=dressed?1-.37*Math.exp(-(((y-cuff(x,z)+1.6)/12)**2)):1;
   const nail=hand(x,y,z,rgba[p]/146,occlusion(depth,i,w,ppm)*shadow,rgba,p);
   if(stats){
    stats.hand++;
    if(nail)stats.nails.add((x>0?'right-':'left-')+nail);
   }
  }else if(m.layer==='hair'||y>=1464||m.kind==='body'&&dressed&&y>1320&&
    (Math.abs(x)<105||y>1445&&Math.abs(x)<116)){
   // The top of each trapezius is just visible inside the collar at
   // 45 degrees. Use the same throat blend as the 08 neck crop.
   head[i]=depth[i];
   if(stats&&m.kind==='body'&&y<1464){
    stats.throat++;
    if(Math.abs(x)>=105)stats.collar++;
   }
  }else if(stats)stats.blue++;
 }
 kezPolish(meshes,rgba,ids,xyz,head,w,h,sheets,views,true,S,C);
 for(let i=0;i<head.length;i++){
  if(!head[i]||meshes[ids[i]].kind!=='body'||xyz[3*i+1]>=1464)continue;
  chest(charts,xyz[i*3],xyz[i*3+1],xyz[i*3+2],rgba,i*4,occlusion(depth,i,w,ppm));
 }
}
