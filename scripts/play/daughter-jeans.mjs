import {skinSurface} from './tailor-surface.mjs';
import {patternRow,trimPanel} from './cast-pattern.mjs';
import {bell,ramp} from './daughter-knit.mjs';

// Tangents read in the 04 frame from the two frontal and two side
// silhouettes. Columns are height, inseam, outer seam, back and front.
const leg=[
 [116,65,192,-105,62],[142,65,191,-103,62],[172,65,189,-101,54],
 [206,62,188,-101,48],[259,59,188,-104,46],[340,53,182,-106,49],
 [410,46,178,-102,50],[442,42,177,-98,53],[471,39,173,-94,76],
 [501,34,169,-86,85],[540,29,167,-81,91],[600,22,170,-79,98],
 [665,16,171,-77,107],[716,9,173,-76,114],[755,5,174,-79,119],
 [786,0,174,-86,122],[814,0,175,-93,124],[850,0,177,-109,123],[964,0,172,-94,132]
];
export const cuff=(x,z)=>140-3*bell((Math.abs(x)-130)/45)-.014*(z+18);
export const waist=(x,z)=>940-4*ramp(z/70)+2*bell(x/30);
export const legRow=y=>patternRow(leg,y);
export const kneeLine=(a,y,s)=>y-461+(.50+.045*s)*(a-105)+s*3+3*Math.cos(.041*a+s);
const normals=Array.from({length:48},(_,i)=>[Math.cos(i*Math.PI/24),Math.sin(i*Math.PI/24)]);
function bodyCuts(skin){
 const rows=new Map();
 for(const t of skin.triangles)for(let j=0;j<3;j++){
  const i=t[j];
  if(skin.areas[i].endsWith('arm'))continue;
  const p=skin.vertices[i],q=skin.vertices[t[(j+1)%3]];
  if(q[1]<=p[1])continue;
  for(let y=Math.max(112,Math.ceil(p[1]/4)*4);y<=Math.min(q[1],964);y+=4){
   const f=(y-p[1])/(q[1]-p[1]);
   if(!rows.has(y))rows.set(y,[]);
   rows.get(y).push([p[0]+f*(q[0]-p[0]),p[2]+f*(q[2]-p[2])]);
  }
 }
 return rows;
}
function fitRow(y,points){
 const [inside,outside,back,front]=legRow(y),c=(inside+outside)*.5,h=(back+front)*.5;
 const fork=ramp((y-760)/58),belt=ramp((y-800)/92);
 function fit(hip){
  const cx=hip?0:c;
  const planes=normals.map(([u,v])=>{
   const design=Math.hypot((outside-cx)*u,(front-h)*v);
   let min=-Infinity;
   for(const [x,z] of points)min=Math.max(min,(hip?x-cx:Math.abs(x)-cx)*u+(z-h)*v);
   const reserve=1.54+(1-belt)*(5.7-3.9*ramp((y-608)/109));
   return min+reserve+(1-belt)*Math.max(0,design-min-reserve);
  });
  return (x,z)=>{
   let d=-Infinity;
   for(const [i,[u,v]] of normals.entries())d=Math.max(d,u*(x-cx)+v*(z-h)-planes[i]);
   return d;
  };
 }
 const single=fork<1?fit(false):null,pair=fork>0?fit(true):null;
 return (x,z)=>{
  const a=Math.abs(x),sign=Math.sign(x);
  const d=(1-fork)*(single?single(a,z):0)+fork*(pair?pair(x,z):0);
  if(d>24||y>872)return d;
  const front=ramp((z+18)/56),q=kneeLine(a,y,sign);
  const ridge=(9*bell((q+3)/13)-4*bell((q-12)/10)+3*bell((q-29)/16))*front;
  const pull=4.8*front*bell((y-420-.52*(a-112)+sign*6)/17)*bell((a-125)/41);
  const inner=4.5*bell((y-495-.64*(a-65))/14)*bell((a-68)/28);
  const stack=5*front*bell((y-225-.35*(a-120))/16)*bell((a-150)/38);
  const back=(5*Math.cos(.107*(y-480)-.042*a+sign)+3*Math.sin(.068*y+.051*a))*bell((y-462)/59)*(1-front);
  const bunch=6*bell((y-177-.14*(a-125))/15)-3*bell((y-195+.11*(a-130))/14);
  const scrunch=3.5*bell((y-190)/44)*Math.sin(.079*y+.063*a+z*.028+sign);
  const crease=(1.8*Math.sin(.042*y-.079*a+.052*z)+1.2*Math.sin(.066*y+.047*a-.061*z))*bell((y-440)/200);
  const tuck=2.8*bell((y-753)/29)*Math.cos(.113*y-.036*a+.025*z);
  return d-(ridge+pull+inner+stack+back+bunch+scrunch+crease+tuck)*ramp((y-161)/14)*ramp((800-y)/34);
 };
}
export function daughterJeans(skin){
 const rows=new Map();
 for(const [y,p] of bodyCuts(skin))rows.set(y,fitRow(y,p));
 let cloth=skinSurface([[-216,216],[108,968],[-156,160]],4,(x,y,z)=>{
  const row=rows.get(y);
  return row?Math.max(115-y,y-961,row(x,z)):40;
 });
 const links=cloth.vertices.map(()=>[]);
 for(const [a,b,c] of cloth.triangles){links[a].push(b);links[b].push(c);links[c].push(a)}
 for(let pass=0;pass<5;pass++){
  const v=cloth.vertices;
  cloth.vertices=v.map((p,i)=>p.map((x,k)=>x+.35*(links[i].reduce((n,j)=>n+v[j][k],0)/links[i].length-x)));
 }
 cloth=trimPanel(cloth,(x,y,z)=>Math.min(y-cuff(x,z),waist(x,z)-y));
 return {...cloth,kind:'denim',name:'Straight jeans',layer:'jeans'};
}
