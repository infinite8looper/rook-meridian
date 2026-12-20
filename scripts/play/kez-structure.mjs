import {readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {join,resolve} from 'node:path';
import {deflateSync,crc32} from 'node:zlib';
import {digest} from './reference-set.mjs';
import {prepareKez,kezArt} from './kez-measure.mjs';
import {kezSkin} from './kez-skin.mjs';
import {project} from './reference-tailor.mjs';
import {shadeConstruction} from './tailor-render.mjs';
import {intervals} from './cast-wardrobe.mjs';
import {crossings} from './cast-crossings.mjs';

const colors={body:'#91b7d6',eye:'#d2c8bd',iris:'#654531',irisCore:'#56372b',limbus:'#34201b',pupil:'#170d0a'};
const anchors=[[294,1],[291,4],[164,5],[135,6],[136,168],[237,151],
 [455,0],[468,13],[496,17],[732,152],[5211,175],[5162,199]];
// Manual lobe, posterior edge and front attachment. The upper helix
// is partly obscured by curls, especially in the front view.
const ears={
 1:[[5428,175,272],[12027,386,271]],
 3:[[5428,221,264],[5419,175,212],[5421,234,251]],
 5:[[12027,289,266],[12018,332,212],[12020,279,251]]
};
const round=x=>+x.toFixed(3);
function summary(values){
 const peak=Math.max(...values);
 return {n:values.length,mean:round(values.reduce((a,b)=>a+b,0)/values.length),max:round(peak)};
}
export function png(rgba,w,h){
 const size=n=>{const b=Buffer.alloc(4);b.writeUInt32BE(n);return b};
 function chunk(type,data){
  const body=Buffer.concat([Buffer.from(type),data]);
  return Buffer.concat([size(data.length),body,size(crc32(body))]);
 }
 const lines=Buffer.alloc(h*(4*w+1));
 for(let i=0;i<h;i++)lines.set(rgba.subarray(4*w*i,4*w*(i+1)),i*(4*w+1)+1);
 return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),
  chunk('IHDR',Buffer.concat([size(w),size(h),Buffer.from([8,6,0,0,0])])),
  chunk('IDAT',deflateSync(lines)),chunk('IEND',Buffer.alloc(0))]);
}

export function galleryKez(path){
 const html=readFileSync(join(path,'index.html'),'utf8');
 const {page}=JSON.parse(readFileSync(new URL('../../docs/art-reference/hearth/neutral-cast-02.json',import.meta.url))).kez;
 if(digest(html)!==page)throw Error('Expected Kez gallery 02');
 return {...JSON.parse(html.match(/joints\}=(.+);\n/)[1]),page};
}
export function checkKez(parts,views,observations,record){
 const [skin,right,left]=parts,result={};
 for(const i of [1,3,5,2,6,4]){
  const key='face-'+i,v=views[key],obs=observations[key];
  const row=result[key]={globePixels:[0,0]};
  const show=p=>[...project(v,p),p[0]*v.sin+p[2]*v.cos];
  const frame=shadeConstruction(parts,show,colors,512,512,v.sin,v.cos,(_,pixels,ids)=>{
   for(const id of ids)if(id)row.globePixels[id-1]++;
  });
  record?.(i,frame);
  function error([x,y],[a,b]){return Math.hypot(x-a,y-b)}
  if(ears[i])row.ear=summary(ears[i].map(([id,u,w])=>error(show(skin.vertices[id]),[u,w])));
  if([1,2,6].includes(i)){
   const marks=anchors.map(([j,k])=>[skin.vertices[j],k]);
   marks.push([right.vertices[0],468],[left.vertices[0],473]);
   const errors=marks.map(([p,id])=>error(show(p),obs.face[id]));
   row.face={...summary(errors),worst:marks[errors.indexOf(Math.max(...errors))][1]};
   row.chin=summary(errors.slice(9,12));
  }
  if(i===3||i===5){
   const all=[],exposed=[],jaw=[];
   for(let y=145;y<=350;y++){
    const spans=intervals([obs.contours.at(-1)],y+.5);
    const edge=i===3?spans.at(-1)[1]:spans[0][0];
    let x=i===3?511:0;
    while(x>=0&&x<512&&!frame[4*(512*y+x)+3])x+=i===3?-1:1;
    if(x<0||x>=512)throw Error('Missing profile row '+y);
    const e=Math.abs((i===3?x+1:x)-edge);
    all.push(e);
    if(y<255||y>287)exposed.push(e);
    if(y>=310)jaw.push(e);
   }
   row.profile=summary(all);
   row.withoutMoustache=summary(exposed);
   row.jaw=summary(jaw);
  }
 }
 const {count,hits}=crossings(skin,({hi})=>hi[1]>1410);
 return {views:result,headTriangles:count,strictCrossings:hits.length};
}

export function kezStructure(donor,path,preview){
 const old=galleryKez(path),base=old.model.filter(m=>m.layer==='base');
 const data=prepareKez(donor),parts=kezSkin(data),images={};
 const save=name=>(i,pixels)=>(images[i]??={})[name]=pixels;
 const report={actor:'Kez',baseline:old.page,units:'native pixels',
  gallery:checkKez(base,old.views,data.detections,save('old')),
  registered:checkKez(base,data.views,data.detections),
  measured:checkKez(parts,data.views,data.detections,save('new'))};
 if(preview){
  const art=execFileSync('ffmpeg',['-v','error','-i',join(kezArt,'face.png'),'-pix_fmt','rgba','-f','rawvideo','-'],{maxBuffer:7e6});
  const ids=[1,3,5,2,6,4],w=3*414,h=ids.length*380;
  const dst=Buffer.alloc(w*h*4,108);
  for(const [row,id] of ids.entries()){
   const [l,t]=data.views['face-'+id].cell;
   for(let y=0;y<380;y++)for(let x=0;x<414;x++){
    const j=4*((row*380+y)*w+x),p=4*((y+t)*1536+x+49+l);
    art.copy(dst,j,p,p+4);
    for(const [k,source] of [images[id].old,images[id].new].entries()){
     const u=4*(y*512+x+49),r=j+(k+1)*414*4;
     if(source[u+3])dst.set(source.subarray(u,u+3),r);
     dst[r+3]=255;
    }
   }
  }
  writeFileSync(preview,png(dst,w,h),{flag:'wx'});
 }
 return report;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [donor,path,out,preview]=process.argv.slice(2);
 if(!out)throw Error('Expected DONOR KEZ_BASELINE NEW_JSON [NEW_PNG]');
 writeFileSync(out,JSON.stringify(kezStructure(donor,path,preview),null,2)+'\n',{flag:'wx'});
}
