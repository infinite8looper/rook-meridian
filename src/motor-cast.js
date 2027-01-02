'use strict';
// The neutral studies live off-site. Only the indexed, clothed actors are
// shipped. Work in the same right/up/forward frame as the fitting desk.
const motorCast=(()=>{
 const pointing={pitch:[-.24,-.41],roll:-.56};
 const revisions={rook:17,kade:19,clerk:8,fitter:8},models=new Map(),pending=new Map();
 const field={senet:8,nell:2,medic:8,guard:8,'port-watch':8,porter:8};
 const revision=role=>role==='lookout'?8:field[role]??revisions[role];
 const path=role=>'assets/cast/'+role+'-'+revision(role)+'.bin';
 const ease=(n,a,b)=>smoothStep(clamp((n-a)/(b-a),0,1));
 // Unwrap the fitted mesh before articulation. A sheet is a multiplier on
 // the actor's own sampled pigments. Keep the indexed topology unchanged.
 function mapPigment(data,labels){
  const {role,mesh,xyz}=data;
  if(role!=='rook'&&role!=='kade')return;
  const rook=role==='rook',uv=new Float32Array(labels.length*2).fill(-1);
  const {atan2,abs,PI}=Math;
  for(let i=0;i<labels.length;i++){
   const j=3*i,x=1000*xyz[j],y=1000*xyz[j+1],z=1000*xyz[j+2];
   const right=+(x>0),arm=clamp((y-880)/540,0,1);
   let u,v,l,t,w,h,gain=1;
   switch(data.meta.labels[labels[i]]){
    case 'head':
     l=0;t=0;w=1024;h=640;u=atan2(x+(rook?6:-1.7),z-13);v=(1750-y)/350;
     break;
    case 'hair':case 'locks':case 'wisps':
     gain=rook?.78:.66;
     l=1024;t=0;w=1024;h=640;u=atan2(x+(rook?6:0),z-9);v=(1760-y)/280;
     break;
    case 'hand':
     // Follow the dorsal surface across the knuckles. Each hand has
     // its own island. Project along X so curled fingertips stay put.
     l=right*512;t=640;w=512;h=560;u=((z+(rook?0:27))/146-.5)*2*PI;v=(930-y)/230;
     break;
    case 'jacket':
     gain=rook?.92:.70;
     l=0;t=1200;w=1024;h=848;u=atan2(x,z*.84);v=(1540-y)/620;
     break;
    case 'sleeve':
     gain=rook?.9:.45;
     l=1024+right*512;t=640;w=512;h=896;
     u=atan2(abs(x)-(232-59*arm),z-((rook?47:28)*(1-arm)-31*arm));v=(1470-y)/650;
     break;
    case 'shirt':
     l=1024;t=1536;w=512;h=512;u=atan2(x,z*.86);v=(1540-y)/610;
     break;
    case 'pauldron':
     l=1536+right*256;t=1536;w=256;h=512;
     u=((z+120)/200-.5)*2*PI;v=(1475-y)/150;
     break;
    case 'arm':
     if(!rook)continue; // Kade's chart here is reserved for the ceramic plates.
     l=1536+right*256;t=1536;w=256;h=512;
     u=atan2(abs(x)-229,z-50*(1-arm));v=(1120-y)/280;
     gain=1-ease(y,1070,1120);
     break;
    default:continue;
   }
   uv[2*i]=(l+6+(w-12)*clamp(.5+u/(2*PI),0,1))/2048;
   uv[2*i+1]=(t+6+(h-12)*clamp(v,0,1))/2048;
   mesh.e[i]=-gain*(1-ease(abs(u),2.69,3.08));
  }
  // Fade out triangles spanning the rear meridian. Never interpolate
  // across the front of the chart when handling a back-facing seam.
  const index=mesh.castIndex;
  for(let k=0;k<index.length;k+=3){
   const a=index[k],b=index[k+1],c=index[k+2];
   const u=uv[2*a],v=uv[2*b],w=uv[2*c];
   if(Math.max(u,v,w)-Math.min(u,v,w)>.085)mesh.e[a]=mesh.e[b]=mesh.e[c]=0;
  }
  mesh.uv=uv;mesh.surfaceAtlas='art/motor-'+role+'-'+revisions[role]+'.webp';
 }
 // Three local controls share the panel attribute in this draw. The
 // face is attached to the skull. Jaw and lip movement precede skinning.
 function expressions(data,materials){
  const {role,meta,xyz,mouth}=data;
  if(!meta.lips)return;
  const field=data.expression=new Float32Array(xyz.length);
  const margin=new Int8Array(materials.length),rook=role==='rook';
  for(const i of meta.lips.upper)margin[i]=1;
  for(const i of meta.lips.lower)margin[i]=-1;
  const [cx,cy,cz]=meta.joints['face-13'];
  const bell=x=>Math.exp(-x*x);
  for(let i=0;i<materials.length;i++){
   const label=meta.labels[materials[i]];
   if(label!=='head'&&label!=='skin')continue;
   const j=3*i,u=(xyz[j]-cx)*1000,y=(xyz[j+1]-cy)*1000,z=(xyz[j+2]-cz)*1000;
   const a=Math.abs(u),corner=role==='kade'?20:25,side=Math.sign(u);
   const front=ease(z,-58,-19),lateral=1-ease(a,corner-13,corner+3);
   // Follow the curved lip seam through the corners. On the cheeks,
   // spread the same hinge motion over the whole side of the jaw.
   const chin=(1-ease(y,-20,9))*(1-ease(a,39,70))*ease(z,-79,-10);
   const lower=margin[i]?+(margin[i]<0):1-ease(y,-5,0);
   const pull=bell((a-corner+1)/13)*bell((y+2)/16)*front;
   const cheek=bell((a-35)/20)*bell((y-24)/25)*front;
   const smile=(.81+.19*ease(u,-17,15));
   const lips=bell((y+2)/10)*front*lateral;
   mouth[i]=(chin+(lower-chin)*lateral*front*(1-ease(Math.abs(y+2),9,18)))*ease(y,-81,-43);
   // X pulls the corner toward the cheek. Y lifts the cheek or brow.
   // The signed Z field distinguishes the upper and lower lip.
   field[j]=side*(.0062*pull+.0016*cheek)*smile;
   field[j+1]=(.011*pull+.006*cheek)*smile;
   field[j+2]=lips*(lower? -1:1);
   const h=y-(rook?69:62);
   if(h>0){
    const brow=ease(h,1,13)*(1-ease(h,24,46))*ease(z,-53,-22);
    field[j]=-side*.0025*bell((a-14)/16)*brow;
    field[j+1]=.0056*brow*bell((a-23)/26)*(1+.25*side);
    field[j+2]=0;
   }
  }
 }
 function install(role,bytes){
  const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  if(v.getUint32(0)!==0x524d4331)throw Error('Expected indexed cast');
  const start=8+v.getUint32(4,true);
  const meta=JSON.parse(String.fromCharCode(...bytes.subarray(8,start)));
  const {vertices:size,triangles,labels,joints}=meta;
  const support=meta.support,offset=start+size*10+triangles*6;
  if(role!==meta.role||revision(role)!==meta.revision||size>500000||offset+8*(support?.count||0)+16*(support?.working||0)!==v.byteLength)
   throw Error('Cast file mismatch '+role);
  const xyz=new Float32Array(3*size),col=new Float32Array(3*size),index=meta.batches?new Uint32Array(3*triangles):new Uint16Array(3*triangles);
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
  const liner=new Uint8Array(size),materials=new Uint8Array(size),finish=new Uint8Array(size);
  const globes=role==='rook'||role==='kade'?[[],[]]:null;
  const workwear=role==='clerk'||role==='fitter';
  const response=labels.map(name=>/hair|locks|wisps/.test(name)?1:/head|ear|neck|hand|arm|skin/.test(name)?2:
    /band|stud|rivet|eye/.test(name)?3:/jacket|equipment|leather|boots/.test(name)?4:0);
  for(let i=0;i<size;i++){
   const offset=start+10*i,j=3*i,material=v.getUint8(offset+9),fine=meta.fine?.[material];
   for(let k=0;k<3;k++){
    const q=v.getInt16(offset+2*k,true);
    xyz[j+k]=fine?q*.000005+(k===1?1.6:0):q*.0001;
    col[j+k]=v.getUint8(offset+6+k)/255;
   }
   const x=xyz[j],y=xyz[j+1],z=xyz[j+2],u=Math.abs(x),name=labels[material];
   materials[i]=material;finish[i]=response[materials[i]];
   // The crop is a low shell. Some of its corners were baked with the scalp
   // beneath and came out as brown triangles. Bring those down to the hair.
   if(workwear&&/^(cap|hair)$/.test(name)){
    const light=(col[j]+col[j+1]+col[j+2])/3,tone=.105+.35*Math.min(light,.30),warm=[1.08,.98,.94];
    for(let k=0;k<3;k++)col[j+k]=tone*warm[k];
   }
   // A few corners of the stand collar picked up the pale shirt behind it.
   if(role==='clerk'&&name==='trim'&&y>1.45)for(let k=0;k<3;k++)col[j+k]=Math.min(col[j+k],[.20,.19,.215][k]);
   // Some of Kade's locks were baked over her forehead and temples and kept
   // the skin's color, as pale tiles along the hairline.
   if(role==='kade'&&/hair|locks|wisps/.test(name)){
    const light=(col[j]+col[j+1]+col[j+2])/3,over=ease(light,.20,.30);
    if(over)for(let k=0;k<3;k++)col[j+k]+=((.20+.30*Math.max(0,light-.20))*[1.26,.96,.78][k]-col[j+k])*over;
   }
   if(name==='liner')liner[i]=1;
   if(globes&&name==='eye')globes[+(x<0)].push(i);
   const right=name==='right-leg'||(name!=='left-leg'&&x>0);
   const {s,e,w,k,a}=bones[+right],b=right?8:2;
   let from=0,to=0,t=0;
   if(/head|neck|eye|mouth|ear|stud|hair|cap|locks|wisps|brow|skin/.test(name)){
    to=1;t=ease(y,lip[1]-.128,lip[1]-.048);
    // A work coat's stiff collar stands at the nape. Keep the neck under it.
    if((role==='clerk'||role==='fitter')&&z<lip[2]-.10)t=ease(y,lip[1]-.07,lip[1]+.005);
    // The neck island extends onto Rook's trapezius. Its outer edge
    // stays under the collar as the jaw rotates across the body.
    if((role==='rook'||role==='kade')&&(name==='head'||name==='neck')){
     // Spread the turn from the collar to the base of the skull.
     // Keep the facial features together as the head turns.
     t=ease(y,lip[1]-.13,lip[1]-.044);
    }
    if(/head|mouth|skin|neck/.test(name)){
     // Fade the jaw out under the chin, before the neck and collar.
     mouth[i]=ease(y,lip[1]-.085,lip[1]-.038)*(1-ease(u,.038,.071))*ease(z,lip[2]-.08,lip[2]-.004)*(1-ease(y,lip[1]-.009,lip[1]+.001));
     // Teeth travel with the skull or the jaw. The tongue tip rides
     // on the jaw while its deeper root stays near the throat.
     if(name.startsWith('mouth'))mouth[i]=name==='mouth-lower'?1:
      name==='mouth-tongue'?.18+.56*ease(z,lip[2]-.076,lip[2]-.018):0;
     const eye=eyes[+(x<0)];
     if(eye&&z>eye[2]-.002)blink[i]=Math.exp(-(((x-eye[0])/.017)**4+((y-eye[1]-.007)/.008)**2));
    }
   }else if(/hand|nail/.test(name)||name==='arm'&&y<w[1]+(role==='kade'?.036:.03)){
    from=b+1;to=b+2;t=1-ease(y,w[1]-.035,w[1]+.024);palm[i]=1;
   }else if(/sleeve|band|arm|pauldron/.test(name)||
     /hardware|trim/.test(name)&&u>.19&&y>.84&&y<1.45||name==='lining'&&u>.19&&y>.846&&y<1.02){
    // Spread compression on the inside of Rook's elbow. Leave the
    // outside narrow so the bearing surface stays against the counter.
    const width=role==='rook'?.067+.08*ease(z-e[2],-.02,.057):.067;
    if(y>e[1]+width){
     to=b;t=1-ease(y,s[1]-.10,s[1]+.095);
     if(name.startsWith('pauldron')){from=to=right?15:14;t=0}
     if(name==='trim'||name==='hardware')t*=ease(u,.19,.24);
    }else{
     from=b;to=b+1;t=1-ease(y,e[1]-width,e[1]+width);
    }
   }else if(y<1.03&&!/shirt|jacket|coat|equipment/.test(name)){
    if(y>k[1]+.081){to=b+3;t=1-ease(y,.79,1.02)}
    else if(y>a[1]+.046){from=b+3;to=b+4;t=1-ease(y,k[1]-.081,k[1]+.081)}
    else{from=b+4;to=b+5;t=1-ease(y,a[1]-.025,a[1]+.046)}
   }
   if(name==='lining'&&to===b+1&&u<.22){
    from=0;to=b+1;t=ease(u,.19,.22)*ease(y,.846,.898);
   }
   // Where the torso narrows into the shoulder, a material switch
   // must not move one side with the spine and the other with the arm.
   if(role==='rook'&&(name==='body'||name==='arm'&&y>1.255)&&y>1.18){
    // The ribs below the armhole stay under the breast pocket. Only
    // carry the outer shoulder and clavicle forward with the upper arm.
    const clavicle=ease(y,1.329,1.425);
    const lateral=ease(u,.141-.058*clavicle,.19-.035*clavicle),blend=ease(y,1.19,1.34);
    from=0;to=b;t=((name==='arm'?1:0)*(1-blend)+blend*lateral)*(1-ease(y,s[1]-.10,s[1]+.095));
   }
   // A work coat and its set-in sleeve are separate shells. Turn both edges
   // of the armhole by the same share, or a raised arm pulls it open.
   if(workwear&&/coat|sleeve|lining/.test(name)&&y>1.0&&y<1.5){
    const own=name==='sleeve'?1:0,blend=ease(y,1.03,1.22),lateral=ease(u,Math.abs(s[0])-.062,Math.abs(s[0])+.018);
    from=0;to=b;t=(own*(1-blend)+blend*lateral)*(1-ease(y,s[1]-.10,s[1]+.095));
   }
   // The inseam follows the pelvis. Blend down either leg over the
   // width of the crotch gusset before the two legs move independently.
   if(to===b+3)t*=1-ease(y,.612,.701)*(1-ease(u,0,.083));
   first[i]=from;second[i]=to;weight[i]=t;
  }
  // Scalp that shows between the corners of that shell takes the same tone.
  if(workwear){
   const cell=.007,near=new Map(),at=(j,d=[0,0,0])=>[0,1,2].map(k=>Math.round(xyz[j+k]/cell)+d[k]).join();
   for(let i=0;i<size;i++)if(/^(cap|hair)$/.test(labels[materials[i]]))near.set(at(3*i),3*i);
   for(let i=0;i<size;i++)if(labels[materials[i]]==='skin'&&xyz[3*i+1]>1.55){
    let q=near.get(at(3*i));
    // Above and behind the ears the shell has gaps wider than a cell.
    if(q==null&&xyz[3*i+1]>1.645&&xyz[3*i+2]<.045)for(let d=0;d<125&&q==null;d++)q=near.get(at(3*i,[d%5-2,(d/5|0)%5-2,(d/25|0)-2]));
    if(q!=null)for(let k=0;k<3;k++)col[3*i+k]=col[3*i+k]*.15+col[q+k]*.85;
   }
  }
  const shorts=meta.batches?new Uint16Array(index.length):index;
  let next=0;
  for(const [base,count] of meta.batches||[[0,index.length]]){
   if(!Number.isInteger(base)||base<0||!Number.isInteger(count)||count<=0||count%3||next+count>index.length)
    throw Error('Invalid actor batch');
   const stop=next+count;
   for(;next<stop;next++){
    const k=v.getUint16(start+size*10+2*next,true);
    if(base+k>=size)throw Error('Invalid actor index');
    shorts[next]=k;index[next]=base+k;
   }
  }
  if(next!==index.length)throw Error('Incomplete actor batches');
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
  for(let i=0;i<size;i++)if(liner[i]&&Math.abs(xyz[i*3])>.212&&xyz[i*3+1]>.86&&xyz[i*3+1]<1.145)sleeves.add(find(i));
  for(let i=0;i<size;i++)if(liner[i]){
   const y=xyz[i*3+1],right=xyz[i*3]>0,arm=right?8:2,b=bones[+right];
   const sleeve=sleeves.has(find(i));
   if(y<1.29&&!sleeve&&!(role==='kade'&&y>1.19))continue;
   // Follow the sleeve above the underarm too. Fade inward where the
   // armhole meets the torso instead of pulling the lining out with it.
   if(y>1.19){
    const blend=ease(y,1.19,1.29);
    const socket=(sleeve?1-blend:0)+blend*ease(Math.abs(xyz[i*3]),.079,.206);
    first[i]=0;second[i]=arm;
    weight[i]=role==='kade'?socket*(1-ease(y,b.s[1]-.10,b.s[1]+.095)):1-ease(y,1.19,1.29);
   }
   else{first[i]=arm;second[i]=arm+1;weight[i]=1-ease(y,b.e[1]-.067,b.e[1]+.067)}
  }
  // Carry the turn down both sides of the neckline. The edge of
  // the exposed skin and the covered throat are one anatomical surface.
  for(let i=0;i<size;i++){
   const name=labels[materials[i]],y=xyz[3*i+1],u=Math.abs(xyz[3*i]);
   if((role==='kade'&&name==='liner'||role==='rook'&&name==='body')&&y>lip[1]-.165&&u<.126){
    const neck=ease(y,lip[1]-.13,lip[1]-.044)*(1-ease(u,.053,.126));
    if(neck>0){first[i]=0;second[i]=1;weight[i]=neck}
   }
   if(role==='rook'&&(name==='neck'||name==='head'))weight[i]*=1-ease(u,.053,.126)*(1-ease(y,1.475,1.525));
  }
  // UV islands can share a physical edge. Smooth the continuous skin
  // across that edge while keeping each side's own pigment coordinates.
  const seam=[],skin=new Map(),underlayer=new Map(),joins=[];
  for(let i=0;i<size;i++){
   const j=i*3,y=xyz[j+1],name=labels[materials[i]];
   // The turned cuff removes the lower part of the lining. Pair
   // the original boundary vertices with the exposed forearm and
   // throat, without merging vertices across an air gap.
   if(role==='kade'&&(name==='liner'||name==='head'&&y<1.51||name==='arm')){
    const key=xyz[j]+','+y+','+xyz[j+2],other=underlayer.get(key);
    if(other===undefined)underlayer.set(key,i);
    else if(name==='liner')joins.push(other,i);
    else if(liner[other])joins.push(i,other);
   }
   // Smooth the paired skin edges without welding pigment charts.
   const wrist=role==='kade'&&xyz[j]>.18&&y>.914&&y<.917&&(name==='arm'||name==='hand');
   if(wrist||role==='rook'&&y>1.3&&y<1.49&&/^(neck|body|head|arm)$/.test(name)){
    const key=xyz[j]+','+y+','+xyz[j+2];
    if(skin.has(key))seam.push(skin.get(key),j);
    else skin.set(key,j);
   }
   if((role==='rook'||role==='kade')&&second[i]===1&&weight[i]>0&&weight[i]<1){
    const step=weight[i]*32;
    first[i]=16+Math.floor(step);second[i]=first[i]+1;weight[i]=step%1;
   }
   // Register each torso weight once in rest space, including seams.
   // Interpolate the jacket and its stitched trim continuously. Snapping
   // rows to the closest joint left steps across the waist on a lean.
   const segment=16*ease(y,.89,1.26),spine=49+Math.round(segment);
   if(!first[i]&&(!second[i]||weight[i]===0)){
    first[i]=49+Math.floor(segment);second[i]=49+Math.ceil(segment);weight[i]=segment%1;
   }
   if(!first[i])first[i]=spine;
   if(!second[i])second[i]=spine;
  }
  if(globes)for(let i=0;i<size;i++){
   if(first[i]===3||first[i]===9)first[i]=first[i]===3?100:133;
   // Two banks of 33 cross sections. The first section shares the
   // elbow axis. Only the last section follows the full wrist turn.
   const b=second[i]===3?2:second[i]===9?8:0;
   if(!b)continue;
   const {e,w}=bones[+(b===8)],start=b===2?68:101;
   const t=ease((e[1]-xyz[3*i+1])/(e[1]-w[1]),.08,.87)*32;
   if(first[i]===b&&weight[i]===1){
    first[i]=start+Math.floor(t);second[i]=start+Math.ceil(t);weight[i]=t%1;
   }else second[i]=start+Math.round(t);
  }
  // A skin edge can have separate paint islands. At the shoulder
  // the arm determines the socket motion, at the collar the neck
  // determines it. Keep the two UVs and share the transform.
  if(role==='rook')for(let k=0;k<seam.length;k+=2){
   let a=seam[k]/3,b=seam[k+1]/3;
   if(labels[materials[a]]==='body')[a,b]=[b,a];
   if(labels[materials[b]]!=='body')continue;
   joins.push(a,b);
  }
  for(let j=0;j<joins.length;j+=2){
   const a=joins[j],b=joins[j+1];
   first[b]=first[a];second[b]=second[a];weight[b]=weight[a];
   mouth[b]=mouth[a];blink[b]=blink[a];
  }
  const mesh={p:new Float32Array(size*3),n:new Float32Array(size*3),c:col,e:new Float32Array(size),
   castIndex:index,castShorts:shorts,castBatches:meta.batches,castRevision:0,study:meta.study,openCloth:true};
  const tongue=new Float32Array(size);
  for(let i=0;i<size;i++)if(labels[materials[i]]==='mouth-tongue')
   tongue[i]=ease(xyz[i*3+2],lip[2]-.049,lip[2]-.009);
  const data={role,meta,mesh,xyz,seam,joins,finish,tongue,albedo:col.slice(),bones,first,second,weight,mouth,blink,palm,eyes};
  if(globes)data.orbits=globes.map((vertices,side)=>{
   // Measure the exported globes. Kade's original joint sidecar
   // predates her socket fit. The eyes are not perfect spheres.
   const center=[],radius=[];
   for(let k=0;k<3;k++){
    const values=vertices.map(i=>xyz[3*i+k]);
    const lo=Math.min(...values),hi=Math.max(...values);
    center.push((lo+hi)/2);radius.push((hi-lo)/2);
   }
   // The fitted lids differ in height and Kade's study landmarks
   // predate the socket fit. Follow the actual opening in the mesh.
   // Measured aperture every 2 mm, from inner corner to temple.
   // Weight by the local opening so the corners stay pinned.
   const rook=role==='rook',mid=rook?-.002:-.0005;
   const opening=rook?[0,0,0,1.5,3.7,5.2,5.9,7.3,7.5,8,8,7.7,7.4,6.8,5.3,3.7,0]:
    [0,0,.7,3.7,5.3,7.8,8.6,9.2,9.7,9.9,9.8,9.1,8.2,7,4,0,0];
   for(let i=0;i<size;i++){
    const j=i*3,x=xyz[j]-center[0],y=xyz[j+1]-center[1]-mid;
    if(Math.abs(x)>.023||Math.abs(y)>.028||xyz[j+2]<center[2]||finish[i]!==2)continue;
    const t=clamp(8+(side?-500:500)*x,0,15.999),k=Math.floor(t);
    const span=opening[k]+(opening[k+1]-opening[k])*(t-k);
    const upper=ease(y,-.0015,.0015)*(1-ease(y,.006,.022));
    const lower=ease(-y,0,.004)*(1-ease(-y,.004,.012));
    blink[i]=(upper-.06*lower)*span/(rook?8:10);
   }
   for(const i of vertices){first[i]=second[i]=66+side;weight[i]=0}
   // His paintings give Rook gray-blue eyes. The export left them hazel.
   if(rook)for(const i of vertices){
    const j=3*i,d=Math.hypot(xyz[j]-center[0],xyz[j+1]-center[1]),light=(col[j]+col[j+1]+col[j+2])/3;
    if(d<.0054&&xyz[j+2]>center[2]&&light>.08)for(let k=0;k<3;k++)data.albedo[j+k]=col[j+k]=light*[.84,1.06,1.16][k];
   }
   return {center,radius};
  });
  // The lining of Marr's collar was exported cream, and showed as bright
  // slivers between his neck and the gray shirt.
  if(role==='marr')for(let i=0;i<finish.length;i++){
   const j=3*i,y=xyz[j+1],light=(col[j]+col[j+1]+col[j+2])/3;
   if(finish[i]===0&&y>1.40&&y<1.56&&light>.33&&col[j]>1.12*col[j+2])for(let k=0;k<3;k++)data.albedo[j+k]=col[j+k]=[.27,.265,.26][k];
  }
  if(role!=='lookout'){expressions(data,materials);castFace.fit(data,role)}
  data.handPoints=Uint32Array.from(palm.keys()).filter(i=>palm[i]).map(i=>3*i);
  if(role==='rook'||role==='kade'){
   data.press=fitPress(data);
   // Keep the finger samples dense. Pick one point per 6 mm cell
   // on the sleeves, before posing, so nearby folds cast stable shadows.
   const unique=new Set(),samples=Array.from(data.handPoints);
   for(let i=0;i<size;i++){
    const j=3*i,y=xyz[j+1];
    if(palm[i]||y<.79||y>1.235||!/sleeve|arm|band|lining|trim/.test(labels[materials[i]])||Math.abs(xyz[j])<.145)continue;
    const cell=Math.floor(xyz[j]/.006)+256*Math.floor(y/.006)+65536*Math.floor(xyz[j+2]/.006);
    if(!unique.has(cell)){unique.add(cell);samples.push(j)}
   }
   data.shadowPoints=Uint32Array.from(samples);
  }
  mapPigment(data,materials);
  if(support&&data.press){
   // This hand is fixed to the worktop throughout the exchange.
   // The fingertips were fitted offline against the actual surface.
   const rest=data.press.rest;
   const boundary=offset+support.count*8;
   for(let at=offset;at<boundary;at+=8){
    const j=3*v.getUint16(at,true);
    if(j>=rest.length||!palm[j/3]||xyz[j]*data.press.side>=0)throw Error('Invalid support hand');
    for(let k=0;k<3;k++)data.press.end[j+k]=rest[j+k]=v.getInt16(at+2+2*k,true)*.0001;
   }
   if(role==='rook'&&(!support.working||support.side!==-1))throw Error('Missing right-hand poses');
   if(support.working){
    const span=support.working*8;
    for(let at=boundary;at<boundary+span;at+=8){
     const i=v.getUint16(at,true),j=3*i;
     if(!palm[i]||xyz[j]<=0||i!==v.getUint16(at+span,true))throw Error('Invalid working hand');
     for(let k=0;k<3;k++){
      rest[j+k]=v.getInt16(at+2+2*k,true)*.0001;
      data.press.end[j+k]=v.getInt16(at+span+2+2*k,true)*.0001;
     }
    }
   }
   if(role==='rook'){
    // Track two fixed skin locations through the gesture. Choosing a new
    // lowest vertex every frame produces sideways jumps at the fingertip.
    data.press.anchors=pointing.pitch.map((pitch,i)=>{
     const p=i?data.press.end:rest,[right,up,forward]=V.basis(0,pitch,pointing.roll);
     let low=Infinity,tip;
     for(const j of data.press.pads){
      const y=up[1]*p[j]-forward[1]*p[j+1]-right[1]*p[j+2];
      if(y<low){low=y;tip=[p[j],p[j+1],p[j+2]]}
     }
     if(!tip)throw Error('Missing index pad');
     return tip;
    });
   }
   data.support={rest,pitch:support.pitch,roll:support.roll};
  }
  if(role==='lookout')bindLanternLookout(data,materials);
  if(field[role])bindFieldCast(data,materials);
  models.set(role,data);return data;
 }
 function preload(roles=Object.keys(revisions)){
  if(typeof fetch!=='function')return;
  for(const role of roles){
   if(models.has(role)||pending.has(role))continue;
   if(role==='rook'||role==='kade')Art.cache('art/motor-'+role+'-'+revisions[role]+'.webp');
   // A study may acquire new finger poses while keeping its neutral ID.
   const light=role==='lookout'?null:castLight.load(path(role));
   const job=fetch(path(role),{cache:'no-cache'}).then(response=>{
    if(!response.ok)throw Error('HTTP '+response.status);
    return response.arrayBuffer();
   }).then(async buffer=>{const list=await light,data=install(role,new Uint8Array(buffer));castLight.attach(data,list);return data}).catch(e=>console.warn('Could not load '+role,e)).finally(()=>pending.delete(role));
   pending.set(role,job);
  }
  return Promise.all(pending.values());
 }
 function transform(origin,at,basis){
  const [a,b,c]=basis,p=V.sub(at,mountToWorld(origin,[0,0,0],basis,1));
  return [a[0],b[0],c[0],p[0],a[1],b[1],c[1],p[1],a[2],b[2],c[2],p[2]];
 }
 function boneRotation(a,b,c,d,rest){
  const f=V.unit(worldWeaponAxis(V.sub(b,a),rest)),g=V.unit(V.sub(d,c)),axis=V.cross(f,g),cos=V.dot(f,g);
  return rest.map(v=>{
   const q=V.cross(axis,v);
   return V.add(V.add(v,q),V.mul(V.cross(axis,q),1/Math.max(1e-5,1+cos)));
  });
 }
 function segment(a,b,c,d,rest=V.basis()){
  return transform(a,c,boneRotation(a,b,c,d,rest));
 }
 // Turn a shell about its mount, across the actor's shoulders.
 function tilted(m,[angle,mount,shift]){
  const c=Math.cos(angle),s=Math.sin(angle),[,y,z]=mount,out=m.slice();
  for(let k=0;k<4;k++){
   const a=m[4+k]-(k===3?y:0),b=m[8+k]-(k===3?z:0);
   out[4+k]=c*a-s*b+(k===3?y+shift[1]:0);
   out[8+k]=s*a+c*b+(k===3?z+shift[2]:0);
  }
  return out;
 }
 // Orient both halves of an arm from the bend plane, not from
 // independent shortest arcs. In the hanging study the crease faces
 // forward. Project its lateral axis perpendicular to each segment.
 function hingedArm(matrices,j,s,e,w,shoulder,elbow,wrist,hand){
  const up=V.unit(V.sub(elbow,shoulder)),down=V.unit(V.sub(wrist,elbow));
  const hinge=V.unit(V.cross(down,up));
  const frame=(axis,lat)=>[lat,V.mul(axis,-1),V.cross(axis,lat)];
  const bind=axis=>frame(axis,V.unit(V.cross([0,0,1],axis)));
  const bindUpper=bind(V.unit(V.sub(e,s))),bindLower=bind(V.unit(V.sub(w,e)));
  const map=(source,target)=>V.basis().map((_,i)=>
   mountToWorld(source.map(v=>v[i]),[0,0,0],target,1));
  matrices[j]=transform(e,elbow,map(bindUpper,frame(up,hinge)));
  // Remove wrist flexion before measuring pronation about the forearm.
  // Axial rotation is zero at the hinge and increases towards the cuff.
  const end=segment(e,w,elbow,wrist,hand),r=bindLower[0];
  const outer=[0,4,8].map(k=>end[k]*r[0]+end[k+1]*r[1]+end[k+2]*r[2]);
  const tangent=V.cross(down,hinge);
  const twist=Math.atan2(V.dot(outer,tangent),V.dot(outer,hinge));
  const start=j===2?68:101;
  for(let i=0;i<=32;i++){
   const theta=twist*i/32;
   const lateral=V.add(V.mul(hinge,Math.cos(theta)),V.mul(tangent,Math.sin(theta)));
   matrices[start+i]=transform(e,elbow,map(bindLower,frame(down,lateral)));
  }
  matrices[j+1]=matrices[start];
 }
 function bend(a,target,l1,l2,pole){
  const ray=V.sub(target,a),u=V.unit(ray),span=clamp(V.len(ray),Math.abs(l1-l2)+.01,l1+l2-.002);
  const v=V.unit(V.sub(pole,V.mul(u,V.dot(pole,u))));
  const t=(span*span+l1*l1-l2*l2)/(2*span);
  return [V.add(a,V.add(V.mul(u,t),V.mul(v,Math.sqrt(Math.max(0,l1*l1-t*t))))),V.add(a,V.mul(u,span))];
 }
 // A wrist folds about 70 degrees and tips about 30 to either side. A mark
 // that asks for more turns the whole hand back toward its forearm. The last
 // part of the range is eased, so a moving hand never hits a stop.
 const within=(angle,limit)=>{const a=Math.abs(angle),free=.72*limit,room=limit-free;return Math.sign(angle)*(a<free?a:free+room*(1-Math.exp((free-a)/room)))};
 function easeWrist(hand,down){
  const a=-V.dot(down,hand[1]),b=V.dot(down,hand[0]),c=V.dot(down,hand[2]),flat=Math.hypot(a,b);
  const fold=Math.atan2(b,a),side=Math.atan2(c,flat),f=within(fold,1.22),d=within(side,.54);
  if(f===fold&&d===side)return hand;
  // Where the forearm may come from, as the hand sees it.
  return boneRotation([0,0,0],[Math.cos(d)*Math.sin(f),-Math.cos(d)*Math.cos(f),Math.sin(d)],[0,0,0],down,hand);
 }
 // Fit the pads in the neutral model's own coordinates. Blend adjacent
 // chains through the webbing, then unbend each phalanx around its joint.
 // The pose stays separate from the rest mesh and its measured landmarks.
 function fitPress(data){
  const side=1;
  const digits=['thumb','index','middle','ring','pinky'].map(name=>
   data.meta.digits['right-'+name].map(p=>p.map(v=>v*.001)));
  const {xyz}=data,end=xyz.slice(),rest=xyz.slice(),pads=[];
  if(data.role==='rook'){
   // Only the distal pad of the index carries the mark. Both poses are
   // solved offline, leaving the other fingers free to curl away.
   for(const j of data.handPoints)if(dist([xyz[j],xyz[j+1],xyz[j+2]],digits[1][3])<.014)pads.push(j);
   return {side,end,rest,pads};
  }
  const angles=[[.07,.06,0],[.04,.31,.18],[.05,.22,.10],[0,.15,.08],[0,.11,0]];
  // A hanging hand curls inward in the study. Open it at the knuckles
  // when it bears weight, leaving more flexion on the little finger.
  // Fit both extremes once, without baking the pose into the pigment UVs.
  const open=[[.08,.04,0],[.02,.23,.15],[.005,.15,.13],[.01,.11,.09],[0,.11,.07]];
  for(const j of data.handPoints){
   const x=xyz[j],y=xyz[j+1],z=xyz[j+2];
   if(x*side<0)continue;
   let total=0,X=0,Y=0,R=0,S=0;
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
    for(const pose of [angles,open]){
     let px=x,py=y;
     for(let i=2;i>=0;i--){
      const [u,v]=chain[i],angle=side*pose[d][i]*(1-ease(y,v-.007,v+.009));
      const a=px-u,b=py-v,c=Math.cos(angle),s=Math.sin(angle);
      px=u+c*a-s*b;py=v+s*a+c*b;
     }
     if(pose===angles){X+=px*weight;Y+=py*weight}
     else{R+=px*weight;S+=py*weight}
    }
    total+=weight;
   }
   if(total){
    end[j]=X/total;end[j+1]=Y/total;
    rest[j]=R/total;rest[j+1]=S/total;
   }
   if(y<digits[1][0][1]+.03)pads.push(j);
  }
  return {side,end,rest,pads};
 }
 function accumulateNormals(data,p,n){
  const idx=data.mesh.castIndex;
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
  for(let i=0;i<data.seam.length;i+=2){
   const a=data.seam[i],b=data.seam[i+1];
   for(let k=0;k<3;k++)n[a+k]=n[b+k]=n[a+k]+n[b+k];
  }
 }
 // Rook's and Kade's hair is made of flat tiles up to a centimeter wide, and
 // each caught the lamps on its own. Turn their normals toward the shape of
 // the head, so that the hair is lit as one mass and keeps its strands.
 function combHair({role,orbits,finish},p,n){
  if(!orbits||role!=='rook'&&role!=='kade')return;
  const round=role==='kade'?.65:.4,own=1-round;
  const middle=(orbits[0].center[0]+orbits[1].center[0])/2;
  for(let i=0,j=0;i<finish.length;i++,j+=3){
   if(finish[i]!==1)continue;
   const x=p[j]-middle,y=p[j+1]-1.60,z=p[j+2]-.01,d=Math.hypot(x,y,z)||1,l=Math.hypot(n[j],n[j+1],n[j+2])||1;
   n[j]=own*n[j]/l+round*x/d;n[j+1]=own*n[j+1]/l+round*y/d;n[j+2]=own*n[j+2]/l+round*z/d;
  }
 }
 // A light figure has too few triangles to shade itself. It turns the normals
 // of the full figure with its joints, as the vertex shader does.
 function turnNormals({first,second,weight,normals},matrices,n){
  for(let i=0,j=0;i<first.length;i++,j+=3){
   const a=matrices[first[i]],b=matrices[second[i]],v=weight[i],u=1-v,x=normals[j],y=normals[j+1],z=normals[j+2];
   n[j]=u*(a[0]*x+a[1]*y+a[2]*z)+v*(b[0]*x+b[1]*y+b[2]*z);
   n[j+1]=u*(a[4]*x+a[5]*y+a[6]*z)+v*(b[4]*x+b[5]*y+b[6]*z);
   n[j+2]=u*(a[8]*x+a[9]*y+a[10]*z)+v*(b[8]*x+b[9]*y+b[10]*z);
  }
 }
 // WebGL uses the same frames and weights as the software renderer.
 // Keep a separate rest mesh so a software draw, a later context and
 // the bench shadow sampler can never overwrite the device's bind pose.
 function bindDevice(data){
  const {mesh,first,second,weight,mouth,blink,finish,press}=data;
  const p=data.support?.rest||data.xyz,n=data.normals?.slice()||new Float32Array(p.length);
  if(!data.normals){accumulateNormals(data,p,n);combHair(data,p,n)}
  // Crew have no finger morph. Their smaller meshes still use the same
  // joint stream, with a single draw covering the whole 16-bit index.
  const end=press?.end||p;
  const stream=new Float32Array(first.length*6);
  for(let i=0,j=0,k=0;i<first.length;i++,j+=3,k+=6){
   const length=Math.sqrt(n[j]*n[j]+n[j+1]*n[j+1]+n[j+2]*n[j+2]);
   if(length){n[j]/=length;n[j+1]/=length;n[j+2]/=length}
   else n[j+1]=1;
   stream[k]=first[i];stream[k+1]=second[i];stream[k+2]=weight[i];
   const face=p[j+1]>1.32;
   stream[k+3]=face?mouth[i]:end[j]-p[j];
   stream[k+4]=face?blink[i]:end[j+1]-p[j+1];
   // Store the finish as the nearest integer. The signed depth morph
   // in metres fits in the fractional remainder (see castPose).
   // On the head the finger depth field instead carries tongue
   // mobility, with the same recoverable integer material index.
   stream[k+5]=finish[i]+(face?.25*data.tongue[i]:end[j+2]-p[j+2]);
  }
  return {p,n,c:data.albedo,panelUV:data.expression,uv:mesh.uv,e:mesh.e,surfaceAtlas:mesh.surfaceAtlas,
   castIndex:mesh.castIndex,castShorts:mesh.castShorts,castBatches:mesh.castBatches||[[0,mesh.castIndex.length]],
   study:mesh.study,openCloth:true,castRig:{stream,rows:new Float32Array(134*12),controls:new Float32Array(4)}};
 }
 // Keep this inner loop independent of the changing set of actor goals.
 // A new reach or gait should not invalidate optimised vertex processing.
 function deform(data,matrices,xyz,points,amount,open,close,samples,acting){
  const {first,second,weight,mouth,blink,expression,mesh:{p}}=data,{abs,sign}=Math;
  const [smile,brow,spread,round,press,bite,raise,center,knitted,orbitY,curvature,tongue]=acting,knit=knitted-2;
  for(let k=0,count=samples?samples.length:first.length;k<count;k++){
   const j=samples?samples[k]:3*k,i=samples?j/3:k;
   const a=matrices[first[i]],b=matrices[second[i]],v=weight[i],u=1-v;
   let x=xyz[j]+amount*(points[j]-xyz[j]),z=xyz[j+2]+amount*(points[j+2]-xyz[j+2]);
   let y=xyz[j+1]+amount*(points[j+1]-xyz[j+1])-open*mouth[i]-close*blink[i];
   if(expression&&xyz[j+1]>1.32){
    // Follow the arc of the cornea as the upper lid descends.
    // At a vertical displacement d the local parabola advances
    // d * (height - d/2) / radius. Keep the two corners fixed.
    const d=close*blink[i];
    z+=d*(xyz[j+1]-orbitY-.5*d)*curvature;
    const lift=tongue*data.tongue[i];
    y+=.0045*lift;z+=.003*lift;
    const dx=expression[j],dy=expression[j+1],lip=expression[j+2],upper=xyz[j+1]>1.609;
    if(upper){
     y+=dy*brow+castFace.frown[1]*lip*knit;
     x+=sign(xyz[j]-center)*castFace.frown[0]*lip*knit;
    }else{
     x+=dx*(smile+.62*spread-.35*round)-(x-center)*abs(lip)*round*.22;
     y+=dy*smile-lip*press*.001+max(0,lip)*raise*.002-min(0,lip)*bite*.003;
     z+=abs(lip)*(.005*round-.002*smile)+min(0,lip)*bite*.002-open*mouth[i]*.31;
    }
   }
   p[j]=u*(a[0]*x+a[1]*y+a[2]*z+a[3])+v*(b[0]*x+b[1]*y+b[2]*z+b[3]);
   p[j+1]=u*(a[4]*x+a[5]*y+a[6]*z+a[7])+v*(b[4]*x+b[5]*y+b[6]*z+b[7]);
   p[j+2]=u*(a[8]*x+a[9]*y+a[10]*z+a[11])+v*(b[8]*x+b[9]*y+b[10]*z+b[11]);
  }
 }
 function pose(data,actor,time,device){
  if(data.role==='lookout'){
   const frames=poseLanternLookout(data,actor,time,{transform,segment,bend,hingedArm});
   data.frames=frames;
   const lid=data.lid;
   if(device){
    const {rows,controls}=(data.device??=bindDevice(data)).castRig;
    for(let i=1;i<frames.length;i++)if(frames[i])rows.set(frames[i],i*12);
    controls.set([1,0,0,lid]);
   }else{
    const {mesh,xyz}=data;
    deform(data,frames,xyz,xyz,0,0,lid,null,[]);
    accumulateNormals(data,mesh.p,mesh.n);
    for(let i=0;i<mesh.n.length;i+=3){
     const n=mesh.n,d=Math.hypot(n[i],n[i+1],n[i+2])||1;
     n[i]/=d;n[i+1]/=d;n[i+2]/=d;
    }
    mesh.castRevision++;
   }
   return;
  }
  const {mesh,bones,meta}=data;
  const xyz=data.support?.rest||data.xyz;
  const {role,phase=0,along=0,distance=1,yaw,pos,grips,restHands}=actor;
  // Somebody lying down carries a whole frame instead of a heading.
  const root=actor.frame||V.basis(yaw),local=q=>root.map(axis=>V.dot(axis,V.sub(q,pos)));
  const gait=ease(Math.min(along,distance-along),0,.38);
  const stride=along*2*(actor.strides||6)*Math.PI/distance,swing=gait*Math.sin(stride);
  const breath=.0024*Math.sin(time*1.56+phase*4);
  const rook=role==='rook'||data.face==='rook',lead=actor.load||0,focus=actor.focus||0;
  const fold=actor.fold||0,settle=actor.settle||0;
  // Transfer the weight before the look up. Once supported, the
  // forearms stay put as the head turns toward the other pilot.
  const marks=actor.marks;
  const lean=focus*(1-settle);
  const body=actor.body;
  const tilt=marks?marks.chest[1]:body?body[1]:restHands?(rook?-.462+.007*lead:-.562-.077*lead-.098*settle-.016*lean):actor.seatLean||-.02;
  const turn=marks?marks.chest[0]-yaw:body?body[0]+.075*gait*Math.cos(stride):restHands?(rook?.016-.038*lead:-.124-.127*lead+.022*settle-.019*lean):.075*gait*Math.cos(stride);
  const roll=marks?marks.chest[2]:body?body[2]:restHands?(rook?-.165+.058*lead:.03-.076*lead-.116*settle):.015*swing;
  const torso=V.basis(turn,tilt,roll);
  const pivot=[0,.93,0],belt=marks?local(marks.belt):restHands?
   (rook?[.007,.861+.019*lead+breath,-.025+.011*lead]:[-.014+.035*lead+.010*settle,.899+breath+.009*lead-.02*settle,-.052+.02*lead+.067*settle]):
   // A crouch lowers the hips and sets them back over the planted feet.
   [.028*swing,.918+breath-gait*(.037+.019*Math.cos(2*stride))-(body?.[3]||0),-(body?.[4]||0)];
  const chest=p=>mountToWorld(V.sub(p,pivot),belt,torso,1);
  const pelvis=V.basis(turn*.22,tilt*.25,roll*.28);
  const hipAt=p=>mountToWorld(V.sub(p,pivot),belt,pelvis,1);
  const steps=bones.map(({side,h,k,a})=>{
   // A seated pilot plants each ankle at its own mark on the floor.
   const mark=actor.feet?.[+(side>0)],foot=mark||motorPoolStep(actor,side);
   const ankle=mark?local(mark):V.add(a,[0,foot.lift+(actor.slope||0)*foot.reach,foot.reach]);
   // Lower the pelvis before solving either leg, so both reach their
   // floor contacts without disconnecting the shin from the ankle.
   const [dx,dy,dz]=V.sub(hipAt(h),ankle),span=dist(h,k)+dist(k,a)-.006;
   belt[1]-=Math.max(0,dy-Math.sqrt(Math.max(0,span*span-dx*dx-dz*dz)));
   return ankle;
  });
  const lip=meta.joints['face-13'],neck=[lip[0],lip[1]-.052,.01],head=chest(neck);
  // The portrait fit moves the base of the skull relative to the
  // sternum. Carry this displacement through the neck, leaving the
  // collar and clavicles fixed. Coordinates are in the room's axes.
  const offset=marks?.neck&&root.map(axis=>V.dot(axis,marks.neck));
  if(offset)for(let i=0;i<3;i++)head[i]+=offset[i];
  // Interpolate neck rotations, not a world point that can pass close
  // to the eyes and cause a sudden turn as the tag changes hands.
  const sight=target=>{
   const d=V.sub(local(target),V.add(head,[0,.10,.09]));
   return [turn+clamp(Math.atan2(d[0],d[2])-turn,-1.06,1.06+.15*fold),
     clamp(Math.atan2(d[1],Math.hypot(d[0],d[2]))*(restHands?.52:.63),tilt-.31,tilt+.53+.10*settle)];
  };
  const from=sight(actor.sight?.[0]||actor.look),to=actor.sight?sight(actor.sight[1]):from;
  const glance=from[0]+(to[0]-from[0])*focus,pitch=from[1]+(to[1]-from[1])*focus;
  // Leave some of the final turn to the eyes. This keeps both faces
  // open to the other pilot as they bend over the same small target.
  const bank=.016*Math.sin(1.3*time+phase)+roll*.56+(rook?-.143:.037)*focus,headYaw=glance*(.85+.10*fold)-(rook?.49*lead:.39*settle)*focus;
  const headAngles=marks?[marks.head[0]-yaw,marks.head[1],marks.head[2]]:[headYaw,pitch+(actor.nod||0),bank];
  const gaze=V.basis(...headAngles);
  const matrices=[];matrices[1]=transform(neck,head,gaze);
  let lowerLids=0;
  if(data.orbits)for(const [i,{center,radius}] of data.orbits.entries()){
   const origin=mountToWorld(V.sub(center,neck),head,gaze,1);
   const goal=actor.sight?V.mix(actor.sight[0],actor.sight[1],actor.attention??focus):actor.look;
   const delta=V.sub(local(goal),origin);
   const [dx,dy,dz]=gaze.map(axis=>V.dot(axis,delta));
   const arc=marks?.neck ? .37 : .34;
   const h=clamp(Math.atan2(dx,dz),-arc,arc);
   const v=clamp(Math.atan2(dy,Math.hypot(dx,dz)),-.48,.22);
   // A downward saccade draws the upper lid down behind it.
   lowerLids+=.5*ease(-v,.06,.47);
   // Rotate the irises independently in unit-sphere space. Restoring
   // the three radii keeps the surface fitted to the lids as it turns.
   const axes=V.basis(h,v).map((axis,k)=>mountToWorld(
    axis.map((n,j)=>n*radius[j]/radius[k]),[0,0,0],gaze,1));
   matrices[66+i]=transform(center,origin,axes);
  }
  // Distribute the change of orientation from belt to sternum.
  for(let j=0;j<=16;j++){
   const t=j/16;
   matrices[49+j]=transform(pivot,belt,V.basis(turn*(.22+.78*t),tilt*(.25+.75*t),roll*(.28+.72*t)));
  }
  const press=restHands&&data.press,amount=actor.press||0;
  const points=press?press.end:xyz;
  for(const {side,s,e,w,h,k,a} of bones){
   const active=press&&side===press.side,brace=press&&!active;
   const target=marks?.arms[+(side>0)];
   let shoulder=chest(s);
   // Let the collarbone pivot about the sternum before solving the
   // elbow. The length of the clavicle, humerus and radius is fixed.
   const sternum=[.021*side,s[1]-.022,s[2]+.072];
   let socket=torso;
   if(target?.clavicle){
    const [forward,lift]=target.clavicle;
    const motion=V.basis(-side*forward,0,side*lift);
    socket=motion.map(axis=>worldWeaponAxis(axis,torso));
    shoulder=mountToWorld(V.sub(s,sternum),chest(sternum),socket,1);
   }
   // Let the ribs move under the planted shoulder.
   if(!marks&&active&&rook)shoulder[1]-=breath;
   if(!marks&&brace&&!rook)shoulder[1]+=.016*settle*(1-settle);
   if(!marks&&active&&!rook){
    shoulder[2]+=.022*lead;
    // Once the cuff settles, let the shoulder girdle absorb the
    // small breathing displacement while the sleeve bears weight.
    shoulder[1]-=.011*lead+settle*(breath-.0021);
   }
   if(!marks&&press){
    // Breathing and the load on the planted elbow specify a direction.
    // Pivot the clavicle at the sternum before solving the arm to the
    // tool. Translating the shoulder directly shortens the bone.
    const anchor=chest(sternum);
    socket=boneRotation(sternum,s,anchor,shoulder,torso);
    shoulder=mountToWorld(V.sub(s,sternum),anchor,socket,1);
   }
   let wrist=chest(w),hand=torso;
   if(grips){
    const contact=local(active?actor.pad:(brace&&actor.supportMark)||grips(side));
    const toward=V.unit([contact[0]-shoulder[0],0,Math.max(.21,contact[2]-shoulder[2])]);
    const direction=Math.atan2(toward[0],toward[2]);
    // Pivot about the measured contact patch. Rook arrives obliquely
    // while Kade turns into the push. Keep each hand close to the
    // forearm direction without moving its contact point on the tag.
    const sweep=rook||!active?0:amount*(target?2.57-target.aim:1.08-.93*(actor.reachAcross||0));
    if(sweep&&!target?.contactPad){
     // Measured from the index landmark to the contact patch in the
     // final orientation. Undo that offset after rotating the palm.
     const x=-.017,z=-.004,c=1-Math.cos(sweep),s=Math.sin(sweep);
     const delta=[x*c+z*s,0,z*c-x*s];
     for(let k=0;k<3;k++)contact[k]+=V.dot(root[k],delta);
    }
    let aim=direction;
    // Align the middle knuckle with the forearm as the grip relaxes.
    if(active&&rook)aim=.555-.10*amount-yaw;
    else if(active)aim+=(1-amount)*-.27+amount*(2.57-yaw-direction)-sweep;
    else if(brace)aim=(rook?1.75:3.13)-yaw;
    // These are wrist angles. The fallback actor has a rigid hand with
    // a different rest axis and keeps its own palmPitch in the room.
    const reachPitch=rook?pointing.pitch[0]*(1-amount)+pointing.pitch[1]*amount:-.32-.01*amount;
    const pitch=target?.pitch??(active?reachPitch:brace?(data.support?.pitch??(rook?.065:-.128)):0);
    const roll=target?.roll??(active?(rook?pointing.roll:-.13):brace?(data.support?.roll||0):0);
    if(target)aim=target.aim-yaw;
    const finger=V.basis(aim,pitch,roll);
    const along=finger[2],across=finger[0];
    wrist=V.add(V.sub(contact,V.mul(along,restHands?.080:.066)),[0,restHands?-.002:.016,0]);
    // The neutral thumb points forward and the fingers hang down.
    // Lay the fitted palm on the bench while keeping the thumb medial.
    hand=[V.mul(finger[1],side),V.mul(along,-1),V.mul(across,-side)];
    if(brace||target?.rest){
     // Place the lowest pad on the metal, including the measured bend
     // of each person's relaxed fingers. Keep the whole palm rigid.
     let low=Infinity;
     for(const j of data.handPoints)if(xyz[j]*side>0){
      const dy=(xyz[j]-w[0])*hand[0][1]+(xyz[j+1]-w[1])*hand[1][1]+(xyz[j+2]-w[2])*hand[2][1];
      low=Math.min(low,dy);
     }
     // A raised seat lifts the whole rig, and the table stays where it is.
     wrist[1]=benchY+.0008-low-(target?.seat||0);
    }else if(active&&(press.anchors||target?.contactPad)){
     const anchor=target?.contactPad||V.mix(press.anchors[0],press.anchors[1],amount);
     wrist=V.sub(contact,mountToWorld(V.sub(anchor,w),[0,0,0],hand,1));
    }else if(active){
     let low=Infinity;
     for(const j of press.pads){
      const x=xyz[j]+amount*(points[j]-xyz[j])-w[0],y=xyz[j+1]+amount*(points[j+1]-xyz[j+1])-w[1];
      low=Math.min(low,x*hand[0][1]+y*hand[1][1]+(xyz[j+2]-w[2])*hand[2][1]);
     }
     const pad=meta.digits[(side<0?'left':'right')+'-index'][3];
     wrist=V.sub(contact,mountToWorld([pad[0]*.001-w[0]+side*.018*amount,pad[1]*.001-w[1]-.013*amount,pad[2]*.001-w[2]],[0,0,0],hand,1));
     wrist[1]=contact[1]-low;
    }
    if(active&&fold){
     // Lift over the support hand before resting on the other cuff.
     // Rotate about the wrist as the elbow comes in under the shoulder.
     const dest=local([93.834,1.119,3.592]);
     wrist=V.mix(wrist,dest,fold);
     const arc=Math.sin(Math.PI*fold);
     wrist[0]-=.035*arc;
     wrist[1]+=.068*arc;
     wrist[2]+=.064*arc;
     const folded=V.basis(aim+(.05-yaw-aim)*fold,pitch+(.035-pitch)*fold+.11*arc,roll+(-.31-roll)*fold);
     hand=[folded[1],V.mul(folded[2],-1),V.mul(folded[0],-1)];
    }
   }
   let pole=[side*.42,-.65,-.77];
   if(!grips&&!marks&&!restHands){
    // A relaxed arm hangs a little bent and swings against the leg on its
    // own side, in step with the boots. Standing still it barely stirs.
    const stride=steps[+(side<0)][2]-bones[+(side<0)].a[2],drift=.018*Math.sin(time*.52+phase*9+side);
    const swing=gait*clamp(stride*.95,-.42,.42)+drift+.03,flex=.16+gait*(.12+.42*Math.max(0,stride));
    const upper=V.basis(0,swing,side*.03).map(axis=>worldWeaponAxis(axis,torso)),lower=V.basis(-side*.12*gait,swing+flex,0).map(axis=>worldWeaponAxis(axis,torso));
    wrist=V.add(shoulder,V.add(mountToWorld(V.sub(e,s),[0,0,0],upper,1),mountToWorld(V.sub(w,e),[0,0,0],lower,1)));
    hand=lower;pole=[side*.25,-.3,-1];
   }
   // A free hand supplies its wrist, finger direction and palm normal in
   // the room. The elbow is still solved from the two measured bones.
   const free=actor.hands?.(side);
   if(free){
    const y=V.mul(V.unit(root.map(axis=>V.dot(axis,free.fingers))),-1);
    const palm=root.map(axis=>V.dot(axis,free.palm));
    const x=V.mul(V.unit(V.sub(palm,V.mul(y,V.dot(palm,y)))),-side);
    const aim=[x,y,V.cross(x,y)],t=free.weight??1;
    // Pass through a partial gesture by blending both ends of the reach.
    // Re-square the axes, or the interpolated palm would shrink.
    if(t<1){
     const down=V.unit(V.mix(torso[1],y,t)),across=V.mix(torso[0],x,t);
     const lateral=V.unit(V.sub(across,V.mul(down,V.dot(across,down))));
     hand=[lateral,down,V.cross(lateral,down)];
    }else hand=aim;
    wrist=V.mix(wrist,local(free.wrist),t);
    if(free.pole)pole=V.mix(pole,free.pole,t);
    // A forearm stops against the upper arm at about 148 degrees. A hand on
    // its way past the shoulder keeps that far out instead of folding flat.
    const l=dist(s,e),m=dist(e,w),near=Math.sqrt(l*l+m*m-1.696*l*m),out=V.sub(wrist,shoulder),far=Math.hypot(...out);
    if(far<near&&far>1e-4)wrist=V.add(shoulder,V.mul(out,near/far));
   }
   // Let the planted forearm take weight near the edge of the bench.
   // The free elbow has to swing wider to clear the ribs during the pass.
   // Rook's elbow marks use his measured humerus and forearm lengths
   // at the two wrist targets. Keep his left sleeve outside the ribs.
   if(brace)pole=rook?V.sub(local([93.442,1.073,3.047]),shoulder):V.sub(local([93.75,1.053+.012*settle*(1-settle),3.798]),shoulder);
   if(active)pole=rook?V.sub(local([93.769+.039*lead,.995-.027*lead,2.425+.137*lead]),shoulder):[1.29,-.78,-.69];
   // Guide Kade's elbow forward as the two cuffs come together.
   if(active&&fold){
    pole=V.mix(pole,V.mul(V.sub(local([93.79,1.031,3.37]),shoulder),5),fold);
    pole[0]+=.27*Math.sin(Math.PI*fold);
   }
   // A measured elbow defines the bend plane. Reconstruct the
   // joint on its hinge circle rather than stretching either bone.
   if(target){
    pole=V.sub(local(target.elbow),shoulder);
    if(target.wrist){
     const mark=local(target.wrist);
     wrist=[mark[0],wrist[1]+(target.lift||0),mark[2]];
    }
   }
   if(target?.swivel){
    // Rotate the elbow guide in the plane normal to the reach.
    const t=target.swivel,axis=V.unit(V.sub(wrist,shoulder));
    const across=V.sub(pole,V.mul(axis,V.dot(pole,axis)));
    pole=V.add(V.mul(across,Math.cos(t)),V.mul(V.cross(axis,across),Math.sin(t)));
   }
   const [elbow,reach]=bend(shoulder,wrist,dist(s,e),dist(e,w),pole);
   if(free)hand=easeWrist(hand,V.unit(V.sub(reach,elbow)));
   const hip=hipAt(h),ankle=steps[+(side>0)];
   const [knee,end]=bend(hip,ankle,dist(h,k),dist(k,a),[side*.08,0,1]);
   const j=side<0?2:8;
   if(press||data.twist)hingedArm(matrices,j,s,e,w,shoulder,elbow,reach,hand);
   else{
    matrices[j]=segment(s,e,shoulder,elbow);
    matrices[j+1]=segment(e,w,elbow,reach,hand);
   }
   matrices[j+2]=transform(w,reach,hand);
   matrices[j+3]=segment(h,k,hip,knee);
   matrices[j+4]=segment(k,a,knee,end);
   matrices[j+5]=transform(a,ankle,actor.ankles?.[+(side>0)]||V.basis());
   // In the cloth study the two former forearm slots carry the
   // shoulder yokes. Forearm vertices already use the twist sections.
   // Crew without those sections keep the slot for their own forearms.
   if((target?.clavicle&&(data.twist||data.press))||(!marks&&press))matrices[j+1]=transform(s,shoulder,socket);
   // One rigid frame for the ceramic shell and all its attachments.
   if(role==='kade'){
    const relaxed=target?.clavicle||(!marks&&press)?mountToWorld(V.sub(e,s),shoulder,socket,1):chest(e);
    const guard=segment(s,e,shoulder,V.mix(relaxed,elbow,.34),socket);
    matrices[side<0?14:15]=target?.guard?tilted(guard,target.guard):guard;
   }
  }
  if(data.press||data.throat){
   // Interpolate rotations down the throat. Blending positions directly
   // pinches the neck when looking across the bench.
   for(let i=0;i<=32;i++){
    const f=i/32;
    const at=offset?V.sub(head,V.mul(offset,1-smoothStep(f))):head;
    matrices[16+i]=transform(neck,at,V.basis(turn+(headAngles[0]-turn)*f,
     tilt+(headAngles[1]-tilt)*f,roll+(headAngles[2]-roll)*f));
   }
  }
  // Keep the last joint frames beside the rig for off-line inspection.
  data.frames=matrices;if(data.full)data.full.frames=matrices;
  const {blinkPhase,brow,knit,jaw}=castFace.perform(actor,time+phase*7+(role==='kade'?.56:0));
  // The upper lid closes briskly and takes longer to reopen. A blink
  // completes the remaining travel even if the pilot is looking down.
  const shut=Math.max(actor.closed||0,ease(blinkPhase,.524,.61)*(1-ease(blinkPhase,.638,.79)));
  const orbit=marks?.neck&&data.orbits?.[0];
  const drape=Math.min(.9,(data.lidRest||0)+(orbit?.42:.5)*lowerLids+(actor.heavy||0));
  const close=data.press||data.twist?(rook?.0078:.0097)*(drape+(1-drape)*shut):.011*shut;
  const {p,n}=mesh,{sqrt,abs}=Math;
  const speech=actor.speech,smile=actor.smile||0;
  // Lips meet when the jaw is at rest. A smile would otherwise part them.
  const rested=(rook?.45+.9*smile:role==='kade'?.8+1.6*smile:.3+.6*smile)*(1-ease(actor.jaw||0,.01,.07));
  // Slot zero is unused by the bone palette. Keep the performance
  // controls in its first two rows and upload them with the joints.
  const acting=[smile,brow,speech?.spread||0,speech?.round||0,
   Math.max(speech?.press||0,rested),speech?.bite||0,speech?.lipRaise||0,lip[0],2+knit,
   orbit?.center[1]||0,orbit?1/orbit.radius[1]:0,orbit?speech?.tongue||0:0];
  const open=jaw*.013;
  const lid=close+(1-shut)*smile*.0011;
  if(device){
   const {rows,controls}=(data.device??=bindDevice(data)).castRig;
   for(let i=1;i<matrices.length;i++)if(matrices[i])rows.set(matrices[i],i*12);
   if(data.expression)rows.set(acting);
   controls[0]=1;controls[1]=amount;controls[2]=open;controls[3]=lid;
  }
  // Only shadow samples need positions on the CPU in a device draw.
  if(device&&!data.shadowPoints)return;
  deform(data,matrices,xyz,points,amount,open,lid,device?data.shadowPoints:null,acting);
  if(device)return;
  data.flexSleeve?.(p,matrices);
  // Keep gaze separate from blink closure in the fitted portrait.
  data.relaxFace?.(p,matrices[1],close,lowerLids*(1-shut));
  if(data.normals)turnNormals(data,matrices,n);else accumulateNormals(data,p,n);
  data.groom?.normals(n,matrices[1]);
  // Soft light from the apron wraps over the moving silhouettes. Put
  // the reflection on the indexed vertices, so the two renderers sample
  // the same highlight and the original pigment atlas stays registered.
  const eye=local(actor.eye||[95.34,1.45,3.48]);
  const incoming=root.map(axis=>V.dot(axis,[-.802,.54,-.257]));
  const key=root.map(axis=>V.dot(axis,[.488,.814,-.315]));
  const rim=orbit&&root.map(axis=>V.dot(axis,[-.435,.51,-.742]));
  const {albedo,finish}=data;
  // The same centre of the head as castPose in renderer.js uses for the hair.
  const m=matrices[1],crown=[0,4,8].map(r=>m[r+1]*1.64+m[r+2]*.01+m[r+3]);
  for(let j=0;j<n.length;j+=3){
   if(finish[j/3]===1){
    const own=sqrt(n[j]*n[j]+n[j+1]*n[j+1]+n[j+2]*n[j+2])||1;
    const cx=p[j]-crown[0],cy=p[j+1]-crown[1],cz=p[j+2]-crown[2],round=sqrt(cx*cx+cy*cy+cz*cz)||1;
    n[j]=n[j]/own+cx/round;n[j+1]=n[j+1]/own+cy/round;n[j+2]=n[j+2]/own+cz/round;
   }
   const x=n[j],y=n[j+1],z=n[j+2],len=sqrt(x*x+y*y+z*z);
   if(!len){n[j+1]=1;mesh.c[j]=albedo[j];mesh.c[j+1]=albedo[j+1];mesh.c[j+2]=albedo[j+2];continue}
   const nx=n[j]=x/len,ny=n[j+1]=y/len,nz=n[j+2]=z/len;
   const vx=eye[0]-p[j],vy=eye[1]-p[j+1],vz=eye[2]-p[j+2],iv=1/(sqrt(vx*vx+vy*vy+vz*vz)||1);
   const facing=min(1,abs(nx*vx+ny*vy+nz*vz)*iv);
   const daylight=max(0,nx*incoming[0]+ny*incoming[1]+nz*incoming[2]);
   const f=finish[j/3],edge=(1-facing)**2*daylight*(f===1?.06:f===2?.33:.28);
   const hx=vx*iv+key[0],hy=vy*iv+key[1],hz=vz*iv+key[2];
   const shine=max(0,nx*hx+ny*hy+nz*hz)/sqrt(hx*hx+hy*hy+hz*hz||1);
   const s2=shine*shine,s4=s2*s2,s8=s4*s4,s16=s8*s8;
   const lobe=(f===3?s16**4:f===4?s16*s8:s16)*(f===3?.38:f===4?.108:f===1?.035:f===2?.052:.026);
   // The low bench lamps strike the bare hands directly. Balance
   // their exposure with the same skin in the shadow of the brow.
   const portrait=f===2&&xyz[j+1]>=1.32;
   const light=(portrait?1.22:f===2?actor.bareHands||.765:.91)+.22*daylight;
   const fill=portrait?.061*sqrt(facing):0;
   // The lower lid is under the lash line. Suppress the grazing
   // highlight inside the socket while leaving the iris reflective.
   const shade=orbit&&data.blink[j/3]<0?1-.41*min(1,-data.blink[j/3]*14):1;
   mesh.c[j]=(albedo[j]*light+fill*.82+edge*.79+lobe)*shade;
   mesh.c[j+1]=(albedo[j+1]*light+fill*.95+edge*.96+lobe*.89)*shade;
   mesh.c[j+2]=(albedo[j+2]*light+fill*1.08+edge*1.26+lobe*.8)*shade;
   if(orbit&&xyz[j+1]>1.32){
    // Raking light on the hair and a softer warm bounce from the
    // worktop. Corneal reflections track the view and upper lamp.
    const grazing=max(0,nx*rim[0]+ny*rim[1]+nz*rim[2]);
    if(data.groom&&f===1){
     data.groom.shade(mesh.c,j,ny,grazing,facing);
     continue;
    }
    const warm=f===1?grazing*(.055+.29*(1-facing)**2):f===2?.058*shade*(.54+grazing):0;
    let glint=0;
    if(data.first[j/3]===66||data.first[j/3]===67){
     const dot=(nx*vx+ny*vy+nz*vz)*iv;
     glint=.52*max(0,(dot+.195*ny)/sqrt(1.038025+.39*vy*iv))**164;
    }
    mesh.c[j]+=warm+glint;mesh.c[j+1]+=.64*warm+.9*glint;mesh.c[j+2]+=.36*warm+.76*glint;
   }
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
 const empty=Infinity;
 low.fill(empty);
 function penumbra(cx,cz,r,depth){
  const x0=max(0,ceil(cx-r)),x1=min(w-1,floor(cx+r));
  const z0=max(0,ceil(cz-r)),z1=min(h-1,floor(cz+r));
  const d=1/(r*r),pixels=contact.pixels;
  for(let z=z0;z<=z1;z++){
   const edge=1-(z-cz)*(z-cz)*d,at=z*w;
   for(let x=x0;x<=x1;x++){
    const t=edge-(x-cx)*(x-cx)*d;
    if(t>0){
     const i=at+x,value=255-depth*t*t;
     if(value<pixels[i])pixels[i]=value;
    }
   }
  }
 }
 function prepared(data,actor,time,r){
  const device=!!(r?.castRig&&(!data.press||actor.restHands&&data.mesh.castBatches));
  if(data.actor!==actor||data.time!==time||data.onDevice!==device){
   pose(data,actor,time,device);data.actor=actor;data.time=time;data.onDevice=device;
  }
  return device?data.device:data.mesh;
 }
 function handLight(room,r=renderer){
  contact.x0=93.68+(room.benchShift||0);
  let count=0;
  for(const actor of room.cast){
   const data=castLight.pick(actor.fitted||models.get(actor.role),actor,r);
   if(!data||!actor.restHands)continue;
   prepared(data,actor,room.age,r);
   const {p}=data.mesh;
   const c=Math.cos(actor.yaw),s=Math.sin(actor.yaw);
   const samples=data.shadowPoints||data.handPoints;
   for(let i=0;i<samples.length;i++){
    const j=samples[i],y=p[j+1]-benchY;
    if(y>.17)continue;
    const x=floor((actor.pos[0]-contact.x0+c*p[j]+s*p[j+2])*density);
    const z=floor((actor.pos[2]-contact.z0+c*p[j+2]-s*p[j])*density);
    if(x<0||z<0||x>=w||z>=h)continue;
    // Merge distant samples under the broad part of the penumbra.
    // Near the contact patch use every 5 mm cell.
    const step=y>.078?4:y>.032?2:1;
    const k=(z-z%step)*w+x-x%step;
    if(low[k]===empty)cells[count++]=k;
    if(y<low[k])low[k]=y;
   }
  }
  if(!count)return null;
  contact.pixels.fill(255);
  for(let i=0;i<count;i++){
   const k=cells[i],y=max(0,low[k]);
   const centre=y>.078?1.5:y>.032?.5:0;
   const x=k%w+centre,z=((k/w)|0)+centre;
   low[k]=empty;
   penumbra(x,z,2.5+100*y,184/(1+24*y));
   for(let j=0;j<room.lamps.length;j++){
    const lamp=room.lamps[j],lx=lamp[0],ly=lamp[1],lz=lamp[2],power=lamp[3];
    const f=y/(ly-benchY-y);
    penumbra(x+f*(x-(lx-contact.x0)*density),z+f*(z-(lz-contact.z0)*density),
     2.1+62*y,143*power/(1+11*y));
   }
  }
  contact.revision++;
  return contact;
 }
 function draw(actor,time,r){
  const data=castLight.pick(actor.fitted||models.get(actor.role),actor,r);
  if(!data)return false;
  const mesh=prepared(data,actor,time,r);
  // Width of one pixel at a metre, for the hair filter in the vertex shader.
  if(data.onDevice)mesh.castRig.controls[0]=2*(r.lens?.[1]||.6)/(r.canvas?.height||900);
  r.mesh('cast '+actor.role+' '+mesh.study,()=>mesh,actor.pos,1,actor.frame||V.basis(actor.yaw),24);
  if(actor.role==='lookout')drawLanternHands(r,data);
  return true;
 }
 // The bench actors carry hands moulded to a worktop. A walking or
 // standing scene uses the untouched neutral study with its own buffers,
 // so neither rig can disturb the other's bind pose.
 const upright=new Map();
 function standing(role){
  const data=models.get(role);
  if(!data||role==='lookout')return null;
  if(!data.support&&!data.press)return data;
  if(!upright.has(role)){
   const {mesh}=data;
   upright.set(role,{...data,support:null,press:null,shadowPoints:null,device:undefined,actor:null,twist:true,throat:true,
    mesh:{...mesh,p:new Float32Array(mesh.p.length),n:new Float32Array(mesh.n.length),c:mesh.c.slice(),castRevision:0,study:mesh.study+' standing'}});
  }
  return upright.get(role);
 }
 const roles=[...Object.keys(revisions),...Object.keys(field)];
 return {draw,standing,handLight,preload,install,path,revisions,roles,accumulateNormals,combHair,has:role=>models.has(role),loading:()=>pending.size>0};
})();
