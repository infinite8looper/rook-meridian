import {depthField} from './cast-strands.mjs';

const diff=(p,q)=>p.map((x,i)=>x-q[i]);
const dot=(p,q)=>p.reduce((a,x,i)=>a+x*q[i],0);
const unit=p=>p.map(x=>x/Math.hypot(...p));
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];

// The 04 form retains the donor landmark order. Measure each fold in
// that form. The workshop hands show short uneven edges and a larger
// pale area at the thumb tips, most clearly in body-1 and body-6.
// [right and left bed index, side-specific width and length fractions,
// rounded corner exponent, leading edge inclination]
const landmarks={
 thumb:[2766,9434,.89,.83,.94,.89,.82,.09],
 index:[2068,8736,.86,.88,.87,.84,.74,-.045],
 middle:[2260,8928,.92,.87,.91,.91,.7,.04],
 ring:[2452,9120,.87,.83,.88,.825,.74,.065],
 pinky:[2644,9312,.81,.84,.84,.83,.8,-.05]
};

export function mairNails(skin){
 const links=skin.vertices.map(()=>[]);
 for(const t of skin.triangles)for(const i of t)links[i].push(t);
 const plates=[];
 for(const [digit,row] of Object.entries(landmarks))for(const left of [0,1]){
  const side=left?'left':'right',id=side+'-'+digit;
  const seed=row[left],ids=[0,1,5,6,10].map(k=>k+seed);
  const [root,tip,a,b,origin]=ids.map(i=>skin.vertices[i]);
  const axis=diff(tip,root),v=unit(axis),rail=diff(b,a);
  const [p,q]=skin.digits[id].slice(-2),bone=unit(diff(q,p));
  const offset=diff(origin,p),out=offset.map((x,i)=>x-dot(offset,bone)*bone[i]);
  const normal=unit(cross(rail,v)),n=dot(normal,out)<0?normal.map(x=>-x):normal;
  if(dot(bone,v)<.68||dot(n,out)<1)throw Error('Check Mair nail landmarks '+id);
  const u=cross(v,n),w=.5*row[2+left]*Math.abs(dot(rail,u)),h=.5*row[4+left]*Math.hypot(...axis);
  const local=new Set(ids),faces=new Set();
  for(let j=0;j<6;j++)for(const k of [...local])for(const t of links[k]){
   faces.add(t);
   for(const i of t)local.add(i);
  }
  const index=new Map([...local].map((i,k)=>[i,k]));
  const bed=depthField({vertices:[...local].map(i=>[u,v,n].map(e=>dot(diff(skin.vertices[i],origin),e))),
   triangles:[...faces].map(t=>t.map(i=>index.get(i)))});
  const vertices=[],triangles=[],rings=11,steps=44;
  function sample(r,angle){
   const pow=t=>Math.sign(t)*Math.abs(t)**row[6];
   const x=r*pow(Math.cos(angle)),y=r*pow(Math.sin(angle));
   const dx=w*x*(1-.052*y),dy=h*(y+.04*(1-x*x)+row[7]*(left?-1:1)*x);
   const surface=bed(dx,dy);
   if(!Number.isFinite(surface))throw Error('Outside Mair nail bed '+id);
   const lift=.132+.205*(1-r*r)+.054*Math.max(0,y)**3;
   vertices.push(origin.map((t,i)=>+(t+dx*u[i]+dy*v[i]+(surface+lift)*n[i]).toFixed(3)));
  }
  sample(0,0);
  for(let ring=1;ring<=rings;ring++)for(let j=0;j<steps;j++){
   const l=vertices.length,r=j===steps-1?l+1-steps:l+1;
   sample(ring/rings,2*Math.PI*j/steps);
   if(ring===1)triangles.push([0,l,r]);
   else triangles.push([l-steps,l,r],[l-steps,r,r-steps]);
  }
  plates.push({kind:'mairNail',layer:'nails',name:'Mair · '+id,vertices,triangles,
   bed:{id,origin,u,v,n,w,h,side,digit}});
 }
 return plates;
}
