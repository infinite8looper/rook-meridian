'use strict';
// The neutral studies live off-site. Only the indexed, clothed actors are
// shipped. Work in the same right/up/forward frame as the fitting desk.
const motorCast=(()=>{
 const revisions={rook:17,kade:19,clerk:8,fitter:8},models=new Map(),pending=new Map();
 const path=role=>'assets/cast/'+role+'-'+revisions[role]+'.bin';
 const ease=(n,a,b)=>smoothStep(clamp((n-a)/(b-a),0,1));
 function install(role,bytes){
  const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  if(v.getUint32(0)!==0x524d4331)throw Error('Expected indexed cast');
  const start=8+v.getUint32(4,true);
  const meta=JSON.parse(String.fromCharCode(...bytes.subarray(8,start)));
  const {vertices:size,triangles,labels,joints}=meta;
  if(role!==meta.role||revisions[role]!==meta.revision||size>65535||start+size*10+triangles*6!==v.byteLength)
   throw Error('Cast file mismatch '+role);
  const xyz=new Float32Array(3*size),col=new Float32Array(3*size),index=new Uint16Array(3*triangles);
  const first=new Uint8Array(size),second=new Uint8Array(size),weight=new Float32Array(size);
  const mouth=new Float32Array(size),palm=new Uint8Array(size),blink=new Float32Array(size);
  for(const k in joints)joints[k]=joints[k].map(x=>x*.001);
  const eyes=meta.eyes?.map(vec=>vec.map(x=>x*.001))||[joints['face-468'],joints['face-473']];
  const lip=joints['face-13'];
  const bones=[];
  for(const side of [-1,1]){
   const get=name=>joints[(side>0?'right-':'left-')+name];
   const wrist=get('wrist').slice();
   if(role==='kade')wrist[0]=side*.229; // Midpoint of the measured cuff ring.
   bones.push({side,s:get('shoulder'),e:get('elbow'),w:wrist,h:get('hip'),k:get('knee'),a:get('ankle')});
  }
  const liner=new Uint8Array(size);
  for(let i=0;i<size;i++){
   const offset=start+10*i,j=3*i;
   for(let k=0;k<3;k++){
    xyz[j+k]=v.getInt16(offset+2*k,true)*.0001;
    col[j+k]=v.getUint8(offset+6+k)/255;
   }
   const x=xyz[j],y=xyz[j+1],z=xyz[j+2],u=Math.abs(x),name=labels[v.getUint8(offset+9)];
   if(name==='liner')liner[i]=1;
   const right=name==='right-leg'||(name!=='left-leg'&&x>0);
   const {s,e,w,k,a}=bones[+right],b=right?8:2;
   let from=0,to=0,t=0;
   if(/head|neck|eye|mouth|ear|stud|hair|cap|locks|wisps|brow|skin/.test(name)){
    to=1;t=ease(y,lip[1]-.128,lip[1]-.048);
    if(/head|mouth|skin/.test(name)){
     mouth[i]=ease(z,lip[2]-.08,lip[2]-.004)*(1-ease(y,lip[1]-.009,lip[1]+.001));
     const eye=eyes[+(x<0)];
     if(eye&&z>eye[2]-.002)blink[i]=Math.exp(-(((x-eye[0])/.017)**4+((y-eye[1]-.007)/.008)**2));
    }
   }else if(/hand|nail/.test(name)||name==='arm'&&y<w[1]+.03){
    from=b+1;to=b+2;t=1-ease(y,w[1]-.035,w[1]+.024);palm[i]=1;
   }else if(/sleeve|band|arm|pauldron/.test(name)||
     /hardware|trim/.test(name)&&u>.19&&y>.84&&y<1.45||name==='lining'&&u>.19&&y>.846&&y<1.02){
    if(y>e[1]+.067){
     to=b;t=1-ease(y,s[1]-.10,s[1]+.095);
     if(name==='pauldron')t*=.55;
     if(name==='trim'||name==='hardware')t*=ease(u,.19,.24);
    }else{
     from=b;to=b+1;t=1-ease(y,e[1]-.067,e[1]+.067);
    }
   }else if(y<1.03&&!/shirt|jacket|coat|equipment/.test(name)){
    if(y>k[1]+.081){to=b+3;t=1-ease(y,.79,1.02)}
    else if(y>a[1]+.046){from=b+3;to=b+4;t=1-ease(y,k[1]-.081,k[1]+.081)}
    else{from=b+4;to=b+5;t=1-ease(y,a[1]-.025,a[1]+.046)}
   }
   if(name==='lining'&&to===b+1&&u<.22){
    from=0;to=b+1;t=ease(u,.19,.22)*ease(y,.846,.898);
   }
   // The inseam follows the pelvis. Blend down either leg over the
   // width of the crotch gusset before the two legs move independently.
   if(to===b+3)t*=1-ease(y,.612,.701)*(1-ease(u,0,.083));
   first[i]=from;second[i]=to;weight[i]=t;
  }
  for(let i=0;i<index.length;i++){
   index[i]=v.getUint16(start+size*10+2*i,true);
   if(index[i]>=size)throw Error('Invalid actor index');
  }
  // The opaque backing runs down both sleeves and both trouser legs.
  // Follow its connected components below the armpit instead of cutting
  // across the adjacent thigh, which stretched the lining over the table.
  const parent=Int32Array.from({length:size},(_,i)=>i);
  function find(i){while(parent[i]!==i)i=parent[i]=parent[parent[i]];return i}
  for(let j=0;j<index.length;j+=3){
   for(let i=j;i<j+3;i++){
    const a=index[i],b=index[i===j+2?j:i+1];
    if(liner[a]&&liner[b]&&xyz[a*3+1]<1.29&&xyz[b*3+1]<1.29)parent[find(a)]=find(b);
   }
  }
  const sleeves=new Set();
  for(let i=0;i<size;i++)if(liner[i]&&Math.abs(xyz[i*3])>.212&&xyz[i*3+1]>.86&&xyz[i*3+1]<1.04)sleeves.add(find(i));
  for(let i=0;i<size;i++)if(liner[i]&&sleeves.has(find(i))){
   const y=xyz[i*3+1],right=xyz[i*3]>0,arm=right?8:2,b=bones[+right];
   if(y>1.19){first[i]=0;second[i]=arm;weight[i]=1-ease(y,1.19,1.29)}
   else{first[i]=arm;second[i]=arm+1;weight[i]=1-ease(y,b.e[1]-.067,b.e[1]+.067)}
  }
  const mesh={p:new Float32Array(size*3),n:new Float32Array(size*3),c:col,e:new Float32Array(size),
   castIndex:index,castRevision:0,study:meta.study,openCloth:true};
  const data={role,meta,mesh,xyz,bones,first,second,weight,mouth,blink,palm,eyes};
  data.handPoints=Uint32Array.from(palm.keys()).filter(i=>palm[i]).map(i=>3*i);
  if(role==='rook'||role==='kade')data.press=fitPress(data);
  models.set(role,data);return data;
 }
 function preload(){
  if(typeof fetch!=='function')return;
  for(const role of Object.keys(revisions)){
   if(models.has(role)||pending.has(role))continue;
   const job=fetch(path(role)).then(response=>{
    if(!response.ok)throw Error('HTTP '+response.status);
    return response.arrayBuffer();
   }).then(buffer=>install(role,new Uint8Array(buffer))).catch(e=>console.warn('Could not load '+role,e)).finally(()=>pending.delete(role));
   pending.set(role,job);
  }
  return Promise.all(pending.values());
 }
 function transform(origin,at,basis){
  const [a,b,c]=basis,p=V.sub(at,mountToWorld(origin,[0,0,0],basis,1));
  return [a[0],b[0],c[0],p[0],a[1],b[1],c[1],p[1],a[2],b[2],c[2],p[2]];
 }
 function segment(a,b,c,d,rest=V.basis()){
  const f=V.unit(worldWeaponAxis(V.sub(b,a),rest)),g=V.unit(V.sub(d,c)),axis=V.cross(f,g),cos=V.dot(f,g);
  const basis=rest.map(v=>{
   const q=V.cross(axis,v);
   return V.add(V.add(v,q),V.mul(V.cross(axis,q),1/Math.max(1e-5,1+cos)));
  });
  return transform(a,c,basis);
 }
 function bend(a,target,l1,l2,pole){
  const ray=V.sub(target,a),u=V.unit(ray),span=clamp(V.len(ray),Math.abs(l1-l2)+.01,l1+l2-.002);
  const v=V.unit(V.sub(pole,V.mul(u,V.dot(pole,u))));
  const t=(span*span+l1*l1-l2*l2)/(2*span);
  return [V.add(a,V.add(V.mul(u,t),V.mul(v,Math.sqrt(Math.max(0,l1*l1-t*t))))),V.add(a,V.mul(u,span))];
 }
 // Fit the pads in the neutral model's own coordinates. Blend adjacent
 // chains through the webbing, then unbend each phalanx around its joint.
 // The pose stays separate from the rest mesh and its measured landmarks.
 function fitPress(data){
  const rook=data.role==='rook',side=rook?-1:1;
  const digits=['thumb','index','middle','ring','pinky'].map(name=>
   data.meta.digits[(rook?'left-':'right-')+name].map(p=>p.map(v=>v*.001)));
  const angles=rook?[[.16,.07,0],[-.24,.34,.24],[-.01,-.62,-.43],[-.01,-.66,-.39],[-.03,-.53,-.39]]
                   :[[.07,.06,0],[.04,.31,.18],[.05,.22,.10],[0,.15,.08],[0,.11,0]];
  const {xyz}=data,end=xyz.slice(),pads=[];
  for(const j of data.handPoints){
   const x=xyz[j],y=xyz[j+1],z=xyz[j+2];
   if(x*side<0)continue;
   let total=0,X=0,Y=0;
   for(let d=0;d<digits.length;d++){
    const chain=digits[d];
    let near=Infinity;
    for(let i=0;i<3;i++){
     const [u,v,w]=chain[i],a=chain[i+1][0]-u,b=chain[i+1][1]-v,c=chain[i+1][2]-w;
     const t=clamp(((x-u)*a+(y-v)*b+(z-w)*c)/(a*a+b*b+c*c),0,1);
     near=Math.min(near,(x-u-a*t)**2+(y-v-b*t)**2+(z-w-c*t)**2);
    }
    if(near>.0016)continue;
    const weight=1/(near+.000035)**3;
    let px=x,py=y;
    for(let i=2;i>=0;i--){
     const [u,v]=chain[i],angle=side*angles[d][i]*(1-ease(y,v-.007,v+.009));
     const a=px-u,b=py-v,c=Math.cos(angle),s=Math.sin(angle);
     px=u+c*a-s*b;py=v+s*a+c*b;
    }
    X+=px*weight;Y+=py*weight;total+=weight;
   }
   if(total){end[j]=X/total;end[j+1]=Y/total}
   if(y<digits[1][0][1]+.03)pads.push(j);
  }
  return {side,end,pads};
 }
 function pose(data,actor,time){
  const {mesh,xyz,first,second,weight,bones,mouth,palm,blink,meta}=data;
  const {role,phase=0,along=0,distance=1,yaw,pos,grips,restHands}=actor;
  const root=V.basis(yaw),local=q=>root.map(axis=>V.dot(axis,V.sub(q,pos)));
  const gait=clamp(Math.min(along,distance-along)/.4,0,1),swing=gait*Math.sin((along+phase)*Math.PI*2/1.3);
  const breath=.0024*Math.sin(time*1.56+phase*4);
  const tilt=restHands?(role==='rook'?-.45:-.36-.18*(actor.reachAcross||0)):actor.seatLean||-.02;
  const torso=V.basis(.03*swing-.18*(actor.reachAcross||0),tilt,.015*swing);
  const pivot=[0,.93,0],belt=[.024*swing,.93+breath-.052*gait,restHands?-.043:0];
  const chest=p=>mountToWorld(V.sub(p,pivot),belt,torso,1);
  const lip=meta.joints['face-13'],neck=[lip[0],lip[1]-.052,.01],head=chest(neck);
  const delta=V.sub(local(actor.look),V.add(head,[0,.10,.09]));
  const glance=clamp(Math.atan2(delta[0],delta[2]),-1.08,1.08);
  const pitch=clamp(Math.atan2(delta[1],Math.hypot(delta[0],delta[2]))*.68,tilt-.42,.24);
  const gaze=V.basis(glance*.85,pitch,.016*Math.sin(1.3*time+phase));
  const matrices=[transform(pivot,belt,torso),transform(neck,head,gaze)];
  const press=restHands&&data.press,amount=actor.press||0;
  const points=press?press.end:xyz;
  for(const {side,s,e,w,h,k,a} of bones){
   const shoulder=chest(s);
   let wrist=chest(w),hand=torso;
   if(grips){
    const active=press&&side===press.side;
    const contact=local(active?actor.pad:grips(side));
    const toward=V.unit([contact[0]-shoulder[0],0,Math.max(.21,contact[2]-shoulder[2])]);
    const direction=Math.atan2(toward[0],toward[2]);
    // Keep the working fingers oriented to the plate as the shoulders
    // follow the slide. A rotating grip would drag across the clasp.
    const aim=active?direction+amount*((role==='rook'?1.34:2.57)-yaw-direction):direction;
    // These are wrist angles. The fallback actor has a rigid hand with
    // a different rest axis and keeps its own palmPitch in the room.
    const pitch=active?(role==='rook'?-.55:-.33)*amount:0;
    const roll=active?(role==='rook'?.32+.16*amount:-.13):0;
    const finger=V.basis(aim,pitch,roll);
    const along=finger[2],across=finger[0];
    wrist=V.add(V.sub(contact,V.mul(along,restHands?.080:.066)),[0,restHands?-.002:.016,0]);
    // The neutral thumb points forward and the fingers hang down.
    // Lay the fitted palm on the bench while keeping the thumb medial.
    hand=[V.mul(finger[1],side),V.mul(along,-1),V.mul(across,-side)];
    if(active){
     let low=Infinity;
     for(const j of press.pads){
      const x=xyz[j]+amount*(points[j]-xyz[j])-w[0],y=xyz[j+1]+amount*(points[j+1]-xyz[j+1])-w[1];
      low=Math.min(low,x*hand[0][1]+y*hand[1][1]+(xyz[j+2]-w[2])*hand[2][1]);
     }
     const pad=meta.digits[(side<0?'left':'right')+'-index'][3];
     wrist=V.sub(contact,mountToWorld([pad[0]*.001-w[0]+side*.018*amount,pad[1]*.001-w[1]-.013*amount,pad[2]*.001-w[2]],[0,0,0],hand,1));
     wrist[1]=contact[1]-low;
    }
   }
   const [elbow,reach]=bend(shoulder,wrist,dist(s,e),dist(e,w),[side*.42,-.65,-.77]);
   const hip=chest(h),foot=custodyFoot(along,phase+(side<0?.65:0),distance);
   const ankle=V.add(a,[0,foot.lift,foot.reach]);
   const [knee,end]=bend(hip,ankle,dist(h,k),dist(k,a),[side*.08,0,1]);
   matrices.push(segment(s,e,shoulder,elbow),segment(e,w,elbow,reach,hand),transform(w,reach,hand),
    segment(h,k,hip,knee),segment(k,a,knee,end),transform(a,ankle,V.basis()));
  }
  const blinkPhase=(time+phase*7)%4.8;
  const close=.011*Math.max(0,1-Math.abs(blinkPhase-.62)/.105);
  const {p,n,castIndex:idx}=mesh,{sqrt,exp}=Math;

  for(let i=0,j=0;i<first.length;i++,j+=3){
   const a=matrices[first[i]],b=matrices[second[i]],v=weight[i],u=1-v;
   const x=xyz[j]+amount*(points[j]-xyz[j]),z=xyz[j+2];
   const y=xyz[j+1]+amount*(points[j+1]-xyz[j+1])-(actor.jaw||0)*.013*mouth[i]-close*blink[i];
   p[j]=u*(a[0]*x+a[1]*y+a[2]*z+a[3])+v*(b[0]*x+b[1]*y+b[2]*z+b[3]);
   p[j+1]=u*(a[4]*x+a[5]*y+a[6]*z+a[7])+v*(b[4]*x+b[5]*y+b[6]*z+b[7]);
   p[j+2]=u*(a[8]*x+a[9]*y+a[10]*z+a[11])+v*(b[8]*x+b[9]*y+b[10]*z+b[11]);
   if(restHands&&palm[i]&&p[j+1]<1.001&&press.side*x<0){
    const floor=.979;
    p[j+1]=floor+(1.001-floor)*exp((p[j+1]-1.001)/.021);
   }
  }
  // Shared normals across adjacent triangles, without smoothing across
  // the independently sampled skin, hair or garment boundaries.
  n.fill(0);
  for(let i=0;i<idx.length;i+=3){
   const a=3*idx[i],b=3*idx[i+1],c=3*idx[i+2];
   const x=p[b]-p[a],y=p[b+1]-p[a+1],z=p[b+2]-p[a+2];
   const u=p[c]-p[a],v=p[c+1]-p[a+1],w=p[c+2]-p[a+2];
   const nx=y*w-z*v,ny=z*u-x*w,nz=x*v-y*u;
   n[a]+=nx;n[b]+=nx;n[c]+=nx;
   n[a+1]+=ny;n[b+1]+=ny;n[c+1]+=ny;
   n[a+2]+=nz;n[b+2]+=nz;n[c+2]+=nz;
  }
  for(let j=0;j<n.length;j+=3){
   const x=n[j],y=n[j+1],z=n[j+2],len=sqrt(x*x+y*y+z*z);
   if(len){n[j]=x/len;n[j+1]=y/len;n[j+2]=z/len}else n[j+1]=1;
  }
  mesh.castRevision++;
  return mesh;
 }
 // A single world-space light field spans the moving plate and the bench.
 // Splat the lowest point in each palm cell. Near the surface the occlusion
 // is sharp. Higher knuckles also interrupt each of the two caged lights.
 const {floor,ceil,min,max}=Math;
 const w=176,h=472,density=200,benchY=.9785;
 const contact={w,h,x0:93.68,z0:1.98,density,pixels:new Uint8Array(w*h),
  layer:'motor-hands',world:true,revision:0};
 const low=new Float32Array(w*h),cells=new Uint32Array(w*h);
 low.fill(Infinity);
 function penumbra(cx,cz,r,depth){
  const x0=max(0,ceil(cx-r)),x1=min(w-1,floor(cx+r));
  const z0=max(0,ceil(cz-r)),z1=min(h-1,floor(cz+r));
  const d=1/(r*r),pixels=contact.pixels;
  for(let z=z0;z<=z1;z++){
   const edge=1-(z-cz)*(z-cz)*d;
   for(let x=x0;x<=x1;x++){
    const t=edge-(x-cx)*(x-cx)*d;
    if(t>0){
     const i=z*w+x,value=255-depth*t*t;
     if(value<pixels[i])pixels[i]=value;
    }
   }
  }
 }
 function prepared(data,actor,time){
  if(data.actor!==actor||data.time!==time){
   pose(data,actor,time);data.actor=actor;data.time=time;
  }
  return data.mesh;
 }
 function handLight(room){
  let count=0;
  for(const actor of room.cast){
   const data=models.get(actor.role);
   if(!data||!actor.restHands)continue;
   const {p}=prepared(data,actor,room.age);
   const c=Math.cos(actor.yaw),s=Math.sin(actor.yaw);
   const samples=data.handPoints;
   for(let i=0;i<samples.length;i++){
    const j=samples[i],y=p[j+1]-benchY;
    if(y>.17)continue;
    const x=floor((actor.pos[0]-contact.x0+c*p[j]+s*p[j+2])*density);
    const z=floor((actor.pos[2]-contact.z0+c*p[j+2]-s*p[j])*density);
    if(x<0||z<0||x>=w||z>=h)continue;
    const k=z*w+x;
    if(low[k]===Infinity)cells[count++]=k;
    if(y<low[k])low[k]=y;
   }
  }
  if(!count)return null;
  contact.pixels.fill(255);
  for(let i=0;i<count;i++){
   const k=cells[i],x=k%w,z=(k/w)|0,y=max(0,low[k]);
   low[k]=Infinity;
   penumbra(x,z,2.5+100*y,184/(1+24*y));
   for(const [lx,ly,lz,power] of hearthBenchLamps){
    const f=y/(ly-benchY-y);
    penumbra(x+f*(x-(lx-contact.x0)*density),z+f*(z-(lz-contact.z0)*density),
     2.1+62*y,143*power/(1+11*y));
   }
  }
  contact.revision++;
  return contact;
 }
 function draw(actor,time,r){
  const data=models.get(actor.role);
  if(!data)return false;
  const mesh=prepared(data,actor,time);
  r.mesh('cast '+actor.role+' '+mesh.study,()=>mesh,actor.pos,1,V.basis(actor.yaw),24);
  return true;
 }
 return {draw,handLight,preload,install,path,revisions,loading:()=>pending.size>0};
})();
