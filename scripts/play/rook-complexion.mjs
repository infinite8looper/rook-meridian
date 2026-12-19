// One rest-space material shared by all views. Bake coordinates in mm
// before posing. The camera used for display never enters this function.
export function complexion({w,pixels},views,body){
 const f=[1,2,3,5,6].map(i=>views['face-'+i]);
 if(w!==1536||pixels.length!==4*w*1024||
    f.some((v,i)=>v?.camera[0]!==[0,35,90,-90,-35][i]||v.rollSin||v.width!==512)||
    body.kind!=='body'||body.eyes?.length!==2)throw Error('Expected neutral Rook and registered portraits');
 const [right,left]=body.eyes,axis=(right[0]+left[0])/2;
 const mix=(a,b,t)=>a+(b-a)*t;
 const clamp=t=>Math.min(1,Math.max(0,t));
 const ramp=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
 const bell=t=>Math.exp(-t*t);
 function line(rows,x){
  let i=1;
  while(i<rows.length-1&&rows[i][0]<x)i++;
  const a=rows[i-1],b=rows[i];
  return mix(a[1],b[1],clamp((x-a[0])/(b[0]-a[0])));
 }
 // Inside edges of clean skin in portrait pixels. The forehead is
 // asymmetric. Keep the curls, shirt fronts and backdrop off the head.
 const front=[[191,193],[205,159],[232,143],[250,118],[266,94],[300,88],[341,94],[357,115],[373,187]];
 const near=[[221,212],[236,178],[257,165],[286,150],[312,136],[335,102],[356,90],[392,103]];
 const far=[[128,112],[181,99],[235,101],[267,108],[286,125],[304,156],[315,178],[325,216]];
 const sample=(cam,u,v,out,t)=>{
  const a=cam.cell[0]+u-.5,b=cam.cell[1]+v-.5;
  const i=Math.floor(a),j=Math.floor(b),k=4*(i+j*w),l=k+4*w;
  for(let c=0;c<3;c++){
   const p=mix(pixels[k+c],pixels[k+4+c],a-i),q=mix(pixels[l+c],pixels[l+4+c],a-i);
   out[c]=mix(out[c],mix(p,q,b-j),t);
  }
 };
 function eye(x,y,z,out,gain){
  const side=x>axis?1:-1;
  const [a,b,c]=side>0?right:left;
  const u=x-a,v=y-b,d=Math.hypot(u,v),lateral=u*side;
  const r=Math.atan2(v,u),light=bell((u-2.45)/.83)*bell((v-1.08)/.59);
  const fibre=5*Math.sin(38*r+.46*d)+3*Math.cos(61*r-d)+4*Math.cos(18*r+.28*d);
  // The outer corners recede under the lids. Treat the exposed edge
  // as warm tissue. The iris is confined to the front of the globe.
  const t=(lateral-1.2)/12,top=2.52-4*t*t+.46*t;
  const bottom=-4.82+2.26*t*t+.54*t;
  const shade=.49+.5*ramp(.5,4.8,top-v);
  const wet=bell((v-bottom-.12)/.46);
  const corner=ramp(7.3,12,Math.abs(lateral-.6));
  const rim=Math.max(ramp(2.4,.35,v-bottom),ramp(1.15,0,top-v));
  const blue=[95,103,109],white=[153,130,117],tissue=[134,83,64];
  const irisMask=ramp(6.23,5.15,d)*ramp(10,13,z-c);
  for(let i=0;i<3;i++){
   const iris=mix(20+i*2,blue[i]+fibre,ramp(2.24,3.18,d))*(1-.53*ramp(4.3,5.66,d));
   const base=mix(white[i],iris,irisMask);
   const line=mix(base,tissue[i],Math.max(.86*corner,.49*rim));
   out[i]=line*shade*gain+light*99*irisMask+wet*(17+11*bell((u+4)/3));
  }
 }
 // Four corners on each nail bed of the pinned hm08 mesh, ordered
 // from the cuticle to the free edge. Rebuild the frames after fitting.
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
 const unit=v=>v.map(t=>t/Math.hypot(...v));
 const fingers=Object.entries(body.digits||{}).map(([key,chain])=>{
  const [side,name]=key.split('-');
  const i={index:2072,middle:2264,ring:2456,pinky:2648,thumb:2770}[name]+(side==='left'?6668:0);
  const [a,b,c,d]=[0,3,4,5].map(j=>body.vertices[i+j]);
  const base=a.map((v,k)=>(v+b[k])/2),forward=c.map((v,k)=>(v+d[k])/2-base[k]);
  const axis=unit(forward),edge=a.map((v,k)=>(v+d[k]-b[k]-c[k])/2);
  const across=unit(edge.map((v,k)=>v-axis[k]*dot(axis,edge)));
  const bends=chain.slice(0,3).map((p,k)=>[p,unit(p.map((v,j)=>chain[k+1][j]-v))]);
  return {base,axis,across,bends,length:Math.hypot(...forward),width:Math.hypot(...edge)/2+1.1};
 });
 function hand(x,y,z,out){
  for(const {base,axis,across,bends,length,width} of fingers){
   if(x*base[0]<0)continue;
   // Add fine transverse folds at the actual bends of each digit.
   for(const [p,d] of bends){
    const q=[x-p[0],y-p[1],z-p[2]],r=dot(q,q);
    if(r>340)continue;
    const t=dot(q,d)+.012*r-1.3+.37*Math.sin(z*.6+x*.25);
    const warm=bell(r/162),crease=(bell(t/.68)+.42*bell((t+2.2)/.51))*warm*
     (.46+.22*Math.sin(x*.18+z*.33+y*.57))*ramp(310,134,r);
    out[0]+=8*warm-31*crease;out[1]-=4*warm+24*crease;out[2]-=4*warm+19*crease;
   }
   const v=[x-base[0],y-base[1],z-base[2]];
   const u=dot(v,across),t=dot(v,axis);
   if(t< -2||t>length+2||Math.abs(u)>width+2)continue;
   const depth=dot(v,v)-u*u-t*t;
   if(depth>12)continue;
   const r=Math.pow((u/width)**4+((t-length*.5)/(length*.5+.9))**4,.25);
   const plate=ramp(1.06,.91,r)*ramp(12,5,depth);
   const rim=bell((r-1.09)/.09)*14,tip=ramp(length-.7,length+.4,t)*24;
   const sheen=bell((u+.9)/1.25)*12+bell(t/1.7)*7;
   for(let i=0;i<3;i++)out[i]=mix(out[i]-rim,[181,128,109][i]+tip+sheen,plate);
  }
 }
 function skin(x,y,z,out,gain,grain){
  const u=x-axis,a=Math.abs(u),side=u>=0;
  // Unobserved regions use a continuous base. Avoid copying facial
  // landmarks through to the back of the head or onto the hands.
  out[0]=158;out[1]=103;out[2]=78;
  if(y<875&&y>660&&Math.abs(x)>150)hand(x,y,z,out);
  let painted=0;
  function chart(cam,t){
   if(t<=0)return;
   const k=8000/(8000-x*cam.sin-z*cam.cos);
   let s=256+k*(cam.center-256+cam.scale*(z*cam.sin-x*cam.cos)),v=256+k*cam.scale*(cam.level-y);
   if(cam===f[0]){
    // Align the lip seam and nose tip. Close the tiny difference in
    // aperture between the painted eyelids and the actual eye sockets.
    v+=3.4*bell((v-272)/30)+1.7*bell((v-232)/17);
    s+=1.25*bell((s-285)/32)*bell((v-248)/48);
    const aperture=bell((a-33)/17)*bell((v-183)/9);
    v+=aperture*((v-183)*.40-.55);
    t*=ramp(0,11,v-line(front,s))*ramp(191,204,s)*ramp(374,365,s);
   }else if(cam===f[1]||cam===f[4]){
    t*=ramp(0,14,v-line(side?near:far,s));
    // End these charts before the far eye, ear and collar.
    t*=side?ramp(227,243,s)*ramp(298,282,s)*ramp(200,221,v)+
     ramp(263,293,s)*ramp(299,283,s)*ramp(221,200,v):
     ramp(250,267,s)*ramp(324,309,s);
   }else{
    // Transfer only the temple patch in front of the pinna.
    t*=ramp(192,214,v);
    t*=side?ramp(360,336,s)*ramp(300,319,s):ramp(176,198,s)*ramp(225,212,s);
   }
   t*=ramp(339,317,v);
   if(t<=0||s<1||s>511||v<1||v>511)return;
   sample(cam,s,v,out,t);
   painted=mix(painted,1,t);
  }
  if(y>1470&&y<1700&&a<115){
   const angle=Math.atan2(a,z-21);
   chart(side?f[2]:f[3],ramp(.61,.95,angle)*ramp(2.28,1.8,angle));
   chart(side?f[1]:f[4],ramp(.31,.59,angle)*ramp(1.4,1.09,angle));
   chart(f[0],ramp(.86,.61,angle));
   // Chart the ear along its own diagonal. A profile-only lookup
   // would paint both sides of the helix with the same vertical stripe.
   const lobe=ramp(66,80,a)*ramp(-8,6,z)*ramp(50,30,z)*ramp(1550,1562,y)*ramp(1613,1597,y);
   if(lobe>0){
    const earX=clamp((90-a+.77*(z-6))/44),earY=clamp((1602-y)/45);
    sample(side?f[2]:f[3],side?235+42*earX:292-46*earX,192+55*earY,out,.54*lobe);
    painted*=1-lobe*.60;
   }
  }
  if(y<1506&&y>1320&&a<98&&z>0){
   // Unwrap the front of the throat around its centreline. Keep the
   // sampling strip inside the narrowing V between the shirt edges.
   const k=8000/(8000-z),row=256+k*f[0].scale*(f[0].level-y);
   const half=line([[329,72],[360,78],[386,76],[411,63],[442,36],[466,22],[506,8]],row);
   const t=ramp(1,51,z)*ramp(1504,1476,y)*ramp(1360,1390,y)*ramp(96,62,a);
   const col=285-half*Math.tanh(1.36*u/half);
   sample(f[0],col,Math.max(342,Math.min(506,row)),out,.92*t);
   painted=mix(painted,.72,t);
  }
  // Preserve some of the reference's fine texture and local shading
  // while allowing the current mesh normals to respond to illumination.
  const light=mix(gain,.72+.32*gain,painted)+.054*ramp(1440,1510,y)*ramp(14,62,z)*ramp(22,70,a);
  for(let c=0;c<3;c++)out[c]=out[c]*light+(grain-.5)*(16-9*painted);
 }
 return {skin,eye};
}
