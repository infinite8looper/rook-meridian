// A height section from each shoulder, measured above the same sole.
// Only use views looking straight at the front or back, with no roll.
// Start in the torso and walk up, so the hair cannot supply an edge.
import {project} from './reference-tailor.mjs';
import {shadeConstruction} from './tailor-render.mjs';

function edge(v,x,pixel){
 const col=Math.floor(project(v,[x,1400,-20])[0]);
 if(col<3||col>=v.width-3)return;
 let last,run=0;
 for(let y=Math.floor(project(v,[x,1365,-20])[1]);y>=0;y--){
  if(pixel(y*v.width+col)){
   last=y;
   run=0;
  }else if(++run===3)break;
 }
 const height=v.level-(last-v.height/2)/v.scale;
 if(height>1370&&height<1495)return height;
}

export function shoulderSections(meshes,views){
 const layers=meshes.filter(m=>!m.trim&&!['hair','trousers','boots','band'].includes(m.layer));
 const colors=Object.fromEntries(layers.map(m=>[m.kind,'#ffffff']));
 const rows=[];
 for(const key of ['body-1','body-4','face-1','face-4']){
  const v=views[key];
  if(Math.abs(v.sin)>1e-6||v.rollSin)throw Error('Expected level front or rear view');
  const show=p=>[...project(v,p),p[0]*v.sin+p[2]*v.cos];
  const pixels=shadeConstruction(layers,show,colors,v.width,v.height,v.sin,v.cos);
  for(let a=125;a<=230;a+=5)for(const side of [-1,1]){
   const x=a*side;
   const ref=edge(v,x,i=>v.mask[i]),fit=edge(v,x,i=>pixels[4*i+3]);
   if(ref&&fit)rows.push({key,x,ref,fit});
  }
 }
 return rows;
}

function ease(a,b,x){
 const t=Math.max(0,Math.min(1,(x-a)/(b-a)));
 return t*t*(3-2*t);
}

// Keep the observed joint coordinates for review. Store the resting
// shoulder centres separately, after grading the body and each layer.
export function fitShoulders(meshes,views,joints,shoulderPattern){
 const rows=shoulderSections(shoulderPattern,views);
 const profile=[];
 for(let a=120;a<=230;a+=5){
  const values=[];
  for(const key of ['body-1','body-4','face-1','face-4']){
   let sum=0,total=0;
   for(const {key:k,x,fit,ref} of rows)if(k===key){
    const w=Math.exp(-(((Math.abs(x)-a)/17)**2));
    total+=w;sum+=w*(fit-ref);
   }
   if(total>.11)values.push(sum/total);
  }
  if(values.length<2)throw Error('Missing shoulder support at '+a);
  profile.push(Math.min(43,Math.max(-15,values.reduce((p,q)=>p+q)/values.length)));
 }
 function lower(p){
  const [x,y,z]=p,a=Math.abs(x);
  if(a<45||y<=1240||y>=1540)return p;
  const t=Math.max(0,Math.min(profile.length-1,(a-120)/5)),i=Math.floor(t);
  const d=profile[i]+(t-i)*((profile[i+1]??profile[i])-profile[i]);
  const amount=ease(45,141,a)*ease(1240,1460,y)*ease(1540,1470,y);
  return [x,+(y-d*amount).toFixed(3),z];
 }
 for(const m of meshes){
  if(m.layer==='hair'||m.kind==='eye')continue;
  m.vertices=m.vertices.map(lower);
 }
 const [r,l]=[joints['right-shoulder'],joints['left-shoulder']];
 const point=r.xyz.map((x,i)=>(x+(i===0?-1:1)*l.xyz[i])/2);
 r.rest=lower(point);
 l.rest=[-r.rest[0],r.rest[1],r.rest[2]];
 return {rows,profile};
}
