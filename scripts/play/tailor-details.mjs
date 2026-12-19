// Stitch into the triangles of the cut garment. A section is measured
// in column units around a loft, with height running from 0 to 1.
import {cord,grid} from './tailor-coat.mjs';
import {seatSleeve,pleatSleeve} from './tailor-sleeve.mjs';

function wrap(mesh,split=false){
 const {vertices:v,segments:n}=mesh,count=v.length/n;
 if(!Number.isInteger(count)||n!==(split?33:32))throw Error('Check sections on '+mesh.name);
 return (col,t,rise=0)=>{
  if(t<0||t>1||split&&(col<0||col>=n-1))throw Error('Outside '+mesh.name);
  const u=(col+n)%n,h=t*(count-1),i=Math.floor(u),j=Math.min(count-2,Math.floor(h));
  const a=u-i,b=h-j,k=j*n+i,l=j*n+(i+1)%n;
  const mid=a>b?l:k+n;
  const p=v[k].map((s,c)=>s*(1-Math.max(a,b))+v[l+n][c]*Math.min(a,b)+v[mid][c]*Math.abs(a-b));
  const theta=Math.PI*(col+(split?8:0))/16;
  p[0]+=rise*Math.cos(theta);p[2]+=rise*Math.sin(theta);
  return p;
 };
}

// Use the same gathered fabric for the fold and the piping. A ring
// of cord alone would look like a rigid wire on top of the cloth.
function turnBack(m){
 for(const [i,p] of m.vertices.entries()){
  const u=i%m.segments/m.segments,a=u*2*Math.PI;
  const t=Math.floor(i/m.segments)/(m.vertices.length/m.segments-1);
  const crease=t+.14*Math.cos(a+1.1)+.072*Math.sin(2*a+t*3);
  const lift=3.1*Math.cos(10*crease)+1.2*Math.sin(19*crease+3*a)-1.6;
  p[0]+=lift*Math.cos(a);
  p[1]+=12*t+3*Math.sin(2*a+2*t)+.8*Math.cos(5*a-t);
  p[2]+=lift*Math.sin(a);
 }
}

export function finishSleeves(meshes){
 const piece=name=>meshes.find(m=>m.name===name);
 turnBack(piece('Turned cuff'));
 seatSleeve(piece('Right sleeve'),piece('Turned cuff'));
 seatSleeve(piece('Left sleeve'),piece('Left cuff'));
 for(const side of ['Right','Left'])pleatSleeve(piece(side+' sleeve'));
}

export function jacketDetails(meshes){
 const out=[];
 const get=name=>wrap(meshes.find(m=>m.name===name),name==='Jacket');
 const body=get('Jacket'),hem=get('Jacket hem');
 const thread=(name,kind,w,n,fn,layer='jacket')=>{
  out.push(cord(name,kind,layer,Array.from({length:n+1},(_,i)=>fn(i/n)),w));
 };
 const patch=(name,kind,w,h,fn,flip=false,layer='jacket')=>out.push(grid(name,kind,layer,w,h,fn,flip));
 const snap=(name,surface,c,t,rx,ry,d,layer='jacket')=>{
  for(const [part,kind,start,end] of [['rim','oldBrass',.58,1],['button','brass',.03,.58]]){
   patch(name+' '+part,kind,16,4,(u,v)=>{
    const angle=2*Math.PI*u,r=start+(end-start)*v;
    return surface(c+rx*r*Math.sin(angle),t+ry*r*Math.cos(angle),d+1.6*(1-r*r));
   },false,layer);
  }
 };
 // Two rows of topstitching below the shoulder yoke, plus the
 // centre-back join and interrupted side lines around the waist.
 // Both rows follow the same finished panel as the centre join.
 // The yoke dips towards the arms and curves over the shoulder blades.
 const yoke=c=>.196+.024*Math.sin((c-16)*Math.PI/16)**2;
 const join=(t,d,r)=>body(16+d,yoke(16)+.004+t*(.893-yoke(16)),r);
 for(const [name,kind,shift,radius] of [['Back yoke','binding',0,2.1],['Back seam','waxed',.009,.78]]){
  thread(name,kind,radius,96,t=>{
   const c=8+16*t;
   return body(c,yoke(c)+shift,1.32);
  });
 }
 for(const sign of [-1,1]){
  const side=sign===1?'Right ':'Left ';
  thread(side+'back stitch','waxed',.68,50,t=>join(t,sign*.12,1.22));
  thread(side+'yoke stitch','waxed',.66,46,t=>{
   const c=16+sign*6.4*t;
   return body(c,yoke(c)-.012,1.66);
  });
  thread(side+'back panel','binding',1.32,48,t=>body(16+sign*(3.7+.4*Math.cos(4*t)),.211+t*.657,1));
  thread(side+'back panel stitch','waxed',.68,48,t=>body(16+sign*(3.85+.4*Math.cos(4*t)),.211+t*.657,1.43));
  // A pointed waist tab wraps across the side seam with two snaps.
  const tab=(u,v,r=0)=>hem(24+sign*(2.41+u*4.99+.45*Math.abs(2*v-1)*(1-u)),.14+.72*v,
    3.8+1.6*Math.sin(Math.PI*v)+r);
  patch(side+'waist adjustment','facing',30,10,tab,sign<0);
  for(const v of [0,1])thread(side+'tab edge '+v,'binding',1.45,40,t=>tab(t,v,.52));
  thread(side+'point edge','binding',1.48,18,t=>tab(0,t,.54));
  for(const v of [.1,.9])thread(side+'belt stitch '+v,'waxed',.76,28,t=>tab(.044+.93*t,v,.78));
  thread(side+'point stitch','waxed',.76,12,t=>tab(.044,.1+.8*t,.76));
  for(const c of [3.19,4.38])snap(side+'belt stud '+c,hem,24+sign*c,.5,.26,.161,6.3);
  // An open reinforced eyelet sits inboard of each pair of snaps.
  for(const [kind,a,b] of [['espresso',.34,.62],['brass',.62,1]]){
   patch(side+'eyelet '+kind,kind,22,3,(u,v)=>{
    const r=a+(b-a)*v;
    return hem(24+sign*2.08+.16*r*Math.sin(2*Math.PI*u),.5+.099*r*Math.cos(2*Math.PI*u),2.2-.72*r);
   });
  }
  const outer=get(side+'sleeve'),arm=sign>0?0:16;
  // The sleeve head runs across the shoulder between the front
  // and back armholes. Keep both rows of thread on that same arc.
  for(const [shift,kind,r] of [[0,'binding',2.15],[.012,'waxed',.68],[.023,'waxed',.57]]){
   thread(side+'armhole '+shift,kind,r,88,t=>{
    const a=2*t-1;
    const col=arm+sign*(8.5*a-.5*Math.cos(4*a));
    const h=.091+.011*Math.sin(a*4)+a*a*(sign>0?.51:.31);
    return outer(col,h+shift*(sign>0?1:.63),1.48);
   });
  }
  for(const [delta,kind,w] of [[0,'binding',1.52],[.33,'waxed',.7],[-.33,'waxed',.7]]){
   thread(side+'sleeve seam '+delta,kind,w,70,t=>{
    const h=.113+(sign>0?.71:.782)*t;
    return outer(arm-sign*(2.24-1.53*t+.27*Math.sin(4*t))+delta,h,1.36);
   });
  }
 }
 thread('Centre back join','binding',1.24,48,t=>join(t,0,1.18));
 const cuff=get('Left cuff'),fold=get('Turned cuff'),band=get('Admission band');
 for(const [c,kind,r] of [[-2,'buttonhole',1.42],[-1.72,'thread',.61],[-2.29,'thread',.61]]){
  thread('Turned seam '+c,kind,r,36,t=>fold(c+.29*Math.sin(6*t)+t*.45,.11+.78*t,1.3));
 }
 for(const v of [.13,.87]){
  thread('Cuff welt '+v,'binding',1.48,72,t=>cuff(32*t,v,.97));
  thread('Cuff stitch '+v,'waxed',.62,72,t=>cuff(32*t,v+(v>.5?-.045:.045),.87));
  thread('Wristband edge '+v,'topThread',.44,72,t=>band(32*t,v,1),'band');
  const rim=(u,t)=>fold(u*32,v+(v>.5?-1:1)*(.19*t+.052*Math.sin(u*4*Math.PI+t)),
   1.14+2.55*Math.sin(Math.PI*t)+.82*Math.cos(6*Math.PI*u+2*t));
  patch('Turned lining '+v,'lining',96,6,rim,v>.5);
  thread('Lining fold '+v,'buttonhole',1.13,96,t=>rim(t,.07));
 }
 const strap=(u,v)=>cuff(13+7*u+.45*(1-u)*Math.abs(v*2-1),.21+.58*v,3.5);
 patch('Cuff tongue','facing',24,7,strap);
 for(const t of [.1,.9])thread('Cuff tongue stitch '+t,'waxed',.68,27,u=>cuff(13.6+6.25*u,.21+.58*t,4.34));
 for(const t of [14.4,18.15])snap('Cuff snap '+t,cuff,t,.5,.69,.139,4.9);
 snap('Band clip',band,1,.5,.7,.17,1.35,'band');
 for(let j=0;j<16;j++){
  const width=.11+.09*(j%3);
  patch('Printed band mark '+j,'ink',2,4,(u,v)=>band(2.7+j*.366+width*u,.3+(.33+.13*(j%2))*v,.48),false,'band');
 }
 // Finishings move with the shoulders but never define the body fit.
 return out.map(m=>({...m,trim:true}));
}
