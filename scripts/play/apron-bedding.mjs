// The patient stays under a rescue blanket throughout this shot. Form the
// upper surface over shoulders, hips and separated boots, then gather the
// cloth at the restraint. All distances are relative to the trolley in m.
const sections=[
 [-.693,.080,.068],[-.645,.214,.158],[-.54,.267,.243],[-.405,.26,.241],
 [-.25,.237,.215],[-.08,.227,.191],[.10,.215,.202],[.32,.197,.175],
 [.53,.18,.15],[.69,.176,.136],[.813,.18,.197],[.88,.167,.212],
 [.936,.135,.169],[.956,.121,.023]
];
const bell=x=>Math.exp(-x*x);
function section(z,k){
 if(z>=sections.at(-1)[0])return sections.at(-1)[k];
 const i=Math.max(1,sections.findIndex(s=>s[0]>=z));
 const a=sections[i-1],b=sections[i],t=(z-a[0])/(b[0]-a[0]);
 const f=sections[Math.max(0,i-2)][k],h=sections[Math.min(sections.length-1,i+1)][k];
 return a[k]+t*((1-t)*((1-t)*(b[k]-f)/2-t*(h-a[k])/2)+t*(3-2*t)*(b[k]-a[k]));
}
function surface(angle,z){
 const x=Math.sin(angle),y=Math.max(0,Math.cos(angle)),splint=bell((z-.44)/.24);
 const legs=Math.min(1,Math.max(0,(z-.04)/.42));
 const phase=angle*7+z*9+2.2*Math.sin(z*7+angle*2);
 const fold=.010*Math.sin(phase)+.005*Math.sin(phase*2.3+z*9)+
  .004*Math.sin(angle*20+z*26+Math.sin(angle*9+z*3))+.002*Math.sin(phase*4.6-z*32);
 const channel=.042*bell(x/.22)*legs;
 const tension=bell((z-.51)/.037);
 const dy=section(z,2)+.028*splint*bell((x+.48)/.28)-channel-.014*tension;
 return [x*(section(z,1)+fold-.011*tension),.86+Math.pow(y,.82)*(dy+fold*(1-.85*tension)),z];
}
export function apronBedding(bed){
 const p=[],n=[],c=[],idx=[];
 function vertex(q,normal,color,shade=1){
  const i=p.length/3;p.push(...q);n.push(...normal);
  c.push(...color.map(x=>x*shade));return i;
 }
 // Retain the original mattress and pillow as separate supporting solids.
 // The mattress ends before the first blanket section above deck. The
 // pillow is the final four 24-sided rings plus caps.
 const ends=9*Math.floor(bed.p.findIndex((v,i)=>i%3===1&&v>.865)/9);
 const pillow=bed.p.length-9*(24*6+22*2);
 if(ends<=0||pillow<=ends||Math.abs(bed.p[pillow+1]-.872)>1e-6)
  throw Error('Check mattress and pillow boundaries against the new stretcher');
 for(let i=0;i<bed.p.length;i+=3){
  if(i>=ends&&i<pillow)continue;
  const [x,y,z]=bed.p.slice(i,i+3);
  const shadow=i>=pillow?bell(x/.115)*bell((z+.78)/.1):bell(x/.23)*bell(z/.9);
  idx.push(vertex([x,y,z],bed.n.slice(i,i+3),bed.c.slice(i,i+3),1-.40*shadow));
 }
 function grid(w,h,shape,colour){
  const lo=p.length/3;
  for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){
   const x=i/w,y=j/h;
   const pos=shape(x,y);
   const grain=.096*((Math.sin(8641*x+99271*y)*30612.87)%1);
   const k=vertex(pos,[0,0,0],colour(x,y,pos),1+grain);
   if(i&&j)idx.push(k-w-2,k-1,k,k-w-2,k,k-w-1);
  }
  for(let k=lo;k<p.length/3;k++){
   const v=k-lo,j=Math.floor(v/(w+1)),i=v%(w+1);
   const a=3*(i?k-1:k),b=3*(i<w?k+1:k),d=3*(j?k-w-1:k),e=3*(j<h?k+w+1:k);
   const u=p[b]-p[a],v1=p[b+1]-p[a+1],w1=p[b+2]-p[a+2];
   const x=p[e]-p[d],y=p[e+1]-p[d+1],z=p[e+2]-p[d+2];
   const nx=y*w1-z*v1,ny=z*u-x*w1,nz=x*v1-y*u,l=Math.hypot(nx,ny,nz)||1;
   n[3*k]=nx/l;n[3*k+1]=ny/l;n[3*k+2]=nz/l;
  }
 }
 grid(144,420,(x,y)=>surface(Math.PI*(x-.5),-.693+1.649*y),
   (x,y,[,h,z])=>{
    const hem=x<.017||x>.983||y<.012||y>.993;
    const lum=(.77+.23*Math.min(1,(h-.86)/.13))*(1-.28*bell((z-.51)/.06));
    return (hem?[.42,.205,.121]:[.58,.321,.20]).map(v=>v*lum);
   });
 // The belt sits above the blanket. Keep the buckle on the same curved
 // surface rather than attaching a flat object through the knee.
 const atop=(x,y,r)=>{
  const a=Math.PI*(x-.5),q=surface(a,.51+(y-.5)*.057);
  return [q[0]+r*Math.sin(a),q[1]+r*Math.cos(a),q[2]];
 };
 grid(80,20,(x,y)=>atop(x,y,.004),(_,y)=>y<.08||y>.92?[.52,.357,.23]:[.211,.145,.091]);
 grid(12,16,(x,y)=>atop(.65+.096*x,y,.008),(x,y)=>x<.125||x>.875||y<.125||y>.875||Math.abs(x-.5)<.06?[.82,.659,.417]:[.225,.162,.104]);
 return {p:Float32Array.from(p),n:Float32Array.from(n),c:Float32Array.from(c),
  castIndex:Uint32Array.from(idx),e:new Float32Array(p.length/3),castRevision:1,pillow:bed.p.slice(pillow)};
}
