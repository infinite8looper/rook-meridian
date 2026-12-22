'use strict';
/* Sunward patrol kit. The numbered cheek plates, launch collars and lamps all
   use Defender coordinates, with the pressure hull's nose along local +Z. */
function shearSide(role){return role==='navy1'?-1:1}
function shearMuzzle(e){
 const side=shearSide(e.witnessRole);
 return mountToWorld([side*.58,.035,.92],e.pos,V.basis(e.yaw,e.pitch,e.roll||0),e.scale);
}

// Use the recorded radio clock, not a fresh timer when a camera cuts or a save
// resumes. The ports must already be clear when Milo reports the open doors.
function shearStatus(s){
 if(!s)return {open:0,warning:false,live:false};
 if(s.ending)return {open:1-smoothStep(clamp((s.endAge||0)/1.25,0,1)),warning:false,live:false};
 const key=s.surveyed?s.lastCall:s.age>=49?'order':s.age>=40?'plea':s.age>=30?'arrest':null;
 const left=s.surveyed?s.voiceUntil-s.age:40-s.age;
 const live=key==='order',warning=live||key==='plea'||key==='arrest';
 return {live,warning,open:live||key==='plea'?1:key==='arrest'?smoothStep(clamp((2.2-left)/1.7,0,1)):0};
}
function drawShearFlight(r,e,pos,scale,basis,clock){
 const range=dist(r.cam.eye,pos)/scale;
 if(range>220)return;
 const role=e.witnessRole||e.witnessDeparture;
 const status=shearStatus(e.witnessRole?witnessAssignment()?.witness:null);
 const local=q=>mountToWorld(q,pos,basis,scale);
 const compact=!r.gl||range>32;
 const draw=(part,where=pos)=>r.mesh('shear-'+part+'-'+compact,()=>Models.shearPart(part,compact),where,scale,basis,0);
 if(range<96){
  draw('fittings');
  draw(role);
  for(const sign of [-1,1])draw(sign<0?'lower':'upper',local([0,sign*.046*status.open,0]));
  if(status.warning)draw(status.live?'red':'amber');
 }
 if(status.warning){
  // In Canvas glows have no depth buffer. A far-side lamp must not shine
  // through the fuselage, even when its red lens is just behind the canopy.
  const eye=V.sub(r.cam.eye,pos),x=V.dot(eye,basis[0])/scale,z=V.dot(eye,basis[2])/scale;
  const seesTube=side=>z>.9&&(side*x-.58)>-.18*(z-.9);
  const pulse=(clock+Number(role.slice(-1))*.09)%(status.live?.55:1.2);
  const intensity=(pulse<.12||pulse>.21&&pulse<.30)?.16:.048;
  for(const side of [-1,1]){
   if(side*x+.56*z>1.1)for(const t of [.625,.82])r.glow(local(shearLamp(side,t)),status.live?'#ff4334':'#ffb35b',scale*intensity);
   if(status.open>.7&&seesTube(side))r.glow(local([side*.58,.035,.899]),status.live?'#ff5828':'#fca94f',scale*intensity*.77);
  }
  // Only a live missile produces light at its own tube, never the volley timer.
  if(status.live&&seesTube(shearSide(role))){
   const missile=bolts.find(b=>b.witnessVolley&&b.patrolRole===role&&b.age<.31);
   if(missile)r.glow(local([shearSide(role)*.58,.035,.912]),'#ffeac1',scale*.55*(1-missile.age/.31)**2);
  }
 }
}
function shearLamp(side,t){
 return [side*(.34+1.31*t),-.01+.03*t,.825-1.75*t+.014*(1.92-1.69*t)];
}
function buildShearPart(part,compact,{mesh,quad,cap,box,tube,cylinderZ}){
 const m=mesh(),n=compact?12:28;
 m.canvasDepth=m.canvasAssembly=true;
 for(const s of [-1,1]){
  const x=s*.58,y=.035;
  const arc=(a,r,z)=>[x+Math.cos(a)*r,y+Math.sin(a)*r,z];
  // Recessed split blast gates slide under a fixed annular bezel. Their full
  // swept radius (.094) stays inside the .098 pocket behind the silver lip.
  if(part==='upper'||part==='lower'){
   const sign=part==='upper'?1:-1;
   const blade=Array.from({length:n/2+1},(_,i)=>arc(sign*i*Math.PI*2/n,.048,.863));
   cap(m,blade,sign>0?'steel':'gun',0,[x,y,.84]);
   box(m,[x,y+sign*.006,.864],[.085,.008,.003],'seam');
   box(m,[x,y+sign*.014,.864],[.048,.006,.003],'#c0995a');
   continue;
  }
  if(part.startsWith('navy')){
   // Follow the sloping bevel between the .18 and 1.07 hull stations. Read
   // left-to-right on both cheeks, with a steel foot under each enamel digit.
   const cheek=(a,b,h)=>{
    const z=.917+s*(a-.5)*.248,t=(z-.18)/.89,w=.506*(1-.3*t);
    const v=.115+b*.77;
    return [s*(w*(1-.37*v)+h),.038-.003*t+.294*(1.05-.33*t)*(.36+.64*v)+h,z];
   };
   const inset=(a,b,c,d,h,col)=>quad(m,cheek(a,b,h),cheek(c,b,h),cheek(c,d,h),cheek(a,d,h),col,0,cheek(.5,.5,-.10));
   inset(-.055,-.09,1.024,1.09,.002,'gun');
   inset(-.044,-.075,1.013,1.075,.003,'#838c91');
   for(const u of [-.019,.99])for(const v of [-.04,1.04])
    inset(u-.013,v-.019,u+.013,v+.019,.004,'dark');
   const digit=(base,number)=>{
    const stroke=(a,b,c,d)=>{
     const map=h=>[[a,b],[a,d],[c,d],[c,b]].map(([u,v])=>cheek(base+.405*u,v,h));
     const top=map(.009),foot=map(-.003),inside=cheek(base+.405*(a+c)*.5,(b+d)*.5,.005);
     quad(m,...top,'#f0ead6',.1,inside);
     for(let i=0;i<4;i++){
      const j=(i+1)%4;
      quad(m,foot[i],foot[j],top[j],top[i],'gun',0,inside);
     }
    };
    if(number===0){
     const ring=(a,b,c,h)=>[[a+c,b],[1-a-c,b],[1-a,b+c],[1-a,1-b-c],[1-a-c,1-b],[a+c,1-b],[a,1-b-c],[a,b+c]]
      .map(([u,v])=>cheek(base+.405*u,v,h));
     const outer=ring(0,0,.14,.009),inner=ring(.23,.16,.07,.009);
     const back=ring(0,0,.14,-.003),hole=ring(.23,.16,.07,-.003);
     for(let i=0;i<8;i++){
      const j=(i+1)%8,inside=V.mix(V.mix(outer[i],inner[i],.5),V.mix(back[j],hole[j],.5),.5);
      quad(m,outer[i],outer[j],inner[j],inner[i],'#f0ead6',.1,inside);
      quad(m,back[i],back[j],outer[j],outer[i],'gun',0,inside);
      quad(m,inner[i],inner[j],hole[j],hole[i],'gun',0,inside);
     }
    }else if(number===1){
     stroke(.41,0,.67,1);stroke(.16,.79,.41,.95);
    }else{
     stroke(.12,.84,.94,1);stroke(.77,.58,1,.84);stroke(.10,.42,1,.58);
     if(number===2)stroke(0,.16,.23,.42);else stroke(.77,.16,1,.42);
     stroke(.1,0,.96,.16);
    }
   };
   digit(0,0);digit(.55,Number(part.at(-1))+1);
   continue;
  }
  // Narrow lamps lie across each swept leading edge. The metal backs bite
  // into the rolled lip, the two lenses stand proud of it.
  const lit=part==='red'||part==='amber';
  for(const t of [.625,.82]){
   const point=(u,v,h)=>V.add(shearLamp(s,t+u),[s*h,v,h*.74]);
   const strip=(a,b,w,h,col,em=0)=>{
    const corners=d=>[point(a,-w,d),point(b,-w,d),point(b,w,d),point(a,w,d)];
    const top=corners(h),back=corners(-.013),inside=point((a+b)/2,0,-.003);
    quad(m,...top,col,em,inside);
    if(!lit)for(let i=0;i<4;i++){
     const j=(i+1)%4;
     quad(m,top[i],top[j],back[j],back[i],'steel',0,inside);
    }
   };
   if(lit){
    strip(-.024,-.002,.008,.012,part,1);strip(.002,.024,.008,.012,part,1);
   }else{
    strip(-.034,.034,.02,.008,'seam');
    strip(-.024,.024,.009,.009,'#9c6b45',.23);
   }
  }
  if(lit){
   cylinderZ(m,x,y,.861,.862,.028,.028,part,12,.89);
   continue;
  }
  // Each steel launch tube fits around the black circular cap on the native
  // nacelle. A dark bore and the retracted plates sit behind the front collar.
  cylinderZ(m,x,y,.704,.861,.116,.098,'steel',n);
  cylinderZ(m,x,y,.779,.804,.113,.11,'gun',n);
  cylinderZ(m,x,y,.86,.8615,.055,.055,'black',n);
  const rows=[[.098,.86],[.099,.883],[.087,.894],[.052,.894],[.045,.886],[.045,.868]];
  for(let j=1;j<rows.length;j++)for(let i=0;i<n;i++){
   const a=2*Math.PI*i/n,b=2*Math.PI*(i+1)/n;
   const col=['','gun','edge',i%7===0?'#b39462':'steel','#b9bbaf','seam'][j];
   quad(m,arc(a,...rows[j-1]),arc(b,...rows[j-1]),arc(b,...rows[j]),arc(a,...rows[j]),col);
  }
  if(compact)continue;
  for(let i=0;i<6;i++){
   const [u,v]=arc(i*Math.PI/3,.073,.894);
   cylinderZ(m,u,v,.892,.897,.006,.005,'seam',6);
  }
  // The top hatch continues the three narrowing forebody stations. Scribe
  // latch slots along its perimeter and bolt the hinges to the flat shoulders.
  const deck=(u,z,h)=>{
   const t=(z-1.07)/.58;
   return [s*.506*.63*(.7-.3*t)*u,.035-.02*t+.294*(.72-.32*t)+h,z];
  };
  const plate=(a,b,c,d,h,col)=>quad(m,deck(a,c,h),deck(b,c,h),deck(b,d,h),deck(a,d,h),col,0,[0,0,c]);
  plate(.014,.88,1.29,1.587,.002,'steel');
  plate(.018,.842,1.298,1.579,.003,'#989d9d');
  plate(.94,.965,1.092,1.625,.002,'gun');
  for(const z of [1.335,1.4,1.508]){
   plate(.56,.76,z,z+.016,.004,'gun');
   plate(.59,.72,z+.005,z+.009,.005,'edge');
  }
  for(const z of [1.132,1.177,1.222]){
   plate(.68,.816,z,z+.014,.003,'gun');
  }
  // Blade-shaped caps follow each splayed tail fin's actual two triangle
  // planes. Two rows of countersunk hinges tie the trim to the rudder.
  const fin=(u,v,h)=>{
   const b=Math.max(0,v-u),c=Math.min(u,v),d=Math.max(0,u-v);
   return [s*(.58+.1064*b+.14*c+h),.13+.61*b+.67*c,-.64-.44*b-1.05*c-.81*d];
  };
  for(const face of [-1,1]){
   const patch=(a,b,c,d,h,color)=>{
    const p=(u,v)=>fin(u,v,h*face);
    quad(m,p(a,c),p(b,c),p(b,d),p(a,d),color,0,fin((a+b)/2,(c+d)/2,0));
   };
   for(const u of [.05,.88]){
    patch(u,u+.07,.21,.97,.030,'gun');
    for(const v of [.23,.39,.55,.71,.87]){
     patch(u+.004,u+.064,v,v+.088,.032,'edge');
     patch(u+.024,u+.044,v+.022,v+.046,.033,'dark');
    }
   }
   for(const u of [.18,.46,.74])patch(u,u+.018,.69,.96,.031,'steel');
   patch(.12,.88,.96,.985,.032,'steel');
   patch(.16,.43,.32,.398,.032,'gun');
   for(let j=0;j<4;j++)patch(.19+j*.056,.219+j*.056,.34,.38,.033,j?'edge':'#ce9c49');
  }
  // Retaining bands around the service break in the round engine housing.
  for(const [z,r,h,cy] of [[-1.48,.276,.243,.035],[-.51,.314,.267,.036],[.05,.271,.224,.04]]){
   const p=(i,d,o)=>[x+(r+o)*Math.cos(i*Math.PI/12),cy+(h+o)*Math.sin(i*Math.PI/12),z+d];
   for(let i=0;i<24;i++){
    quad(m,p(i,-.018,0),p(i+1,-.018,0),p(i+1,-.012,.008),p(i,-.012,.008),'gun');
    quad(m,p(i,-.012,.008),p(i+1,-.012,.008),p(i+1,.012,.008),p(i,.012,.008),i%4?'edge':'steel');
    quad(m,p(i,.012,.008),p(i+1,.012,.008),p(i+1,.018,0),p(i,.018,0),'gun');
    if(i%3===0){
     // Polished steel buckle in a dark recess, with paired fasteners.
     const latch=(a,b,t,o,col)=>quad(m,p(i+a,-t,o),p(i+b,-t,o),p(i+b,t,o),p(i+a,t,o),col);
     latch(.02,.98,.015,.009,'gun');
     latch(.10,.9,.012,.010,'#a8987f');
     for(const u of [.19,.71])latch(u,u+.10,.004,.011,'dark');
    }
   }
  }
  // Twin load rails and latching dogs along the sides of the vented spine.
  const rail=s*.209;
  box(m,[rail,.348,-1.12],[.06,.052,.716],'gun');
  box(m,[rail,.377,-1.12],[.05,.016,.696],'edge');
  for(let j=0;j<5;j++){
   const z=-1.401+j*.143;
   box(m,[rail,.386,z],[.057,.013,.036],'steel');
   tube(m,[rail,.389,z],[rail,.396,z],.01,.008,'gun',6);
  }
 }
 return m;
}
