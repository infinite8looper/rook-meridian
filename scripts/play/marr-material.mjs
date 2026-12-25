// Local crop coordinates traced on Marr portrait revision 1. Each polygon
// closes around the scalp. The boundary includes the return around the
// visible ear and the sideburn, which are easy to miss in a silhouette.
export function marrHairlines(){
 return [
  [[133,186],[155,188],[171,242],[175,191],[176,155],[186,111],[201,94],[229,98],[240,87],[263,88],[286,77],[319,79],[337,90],[357,118],[366,164],[368,205],[375,235],[385,192],[402,184],[416,0],[127,0]],
  [[112,313],[162,316],[158,265],[142,252],[124,220],[125,199],[135,187],[150,185],[167,198],[177,214],[189,216],[197,241],[199,205],[195,171],[204,127],[211,103],[225,91],[254,92],[266,82],[294,85],[320,74],[347,96],[380,160],[402,0],[69,0]],
  [[65,330],[145,325],[168,302],[195,283],[200,248],[186,226],[186,206],[194,190],[207,182],[221,182],[233,189],[246,206],[265,214],[278,240],[282,210],[276,176],[290,141],[278,98],[296,82],[327,91],[358,87],[390,0],[60,0]],
  [[123,185],[148,187],[154,230],[168,247],[177,272],[188,293],[214,314],[247,323],[262,336],[276,329],[316,318],[345,291],[360,251],[377,229],[385,188],[410,180],[420,0],[104,0]],
  [[123,79],[162,84],[196,74],[217,85],[231,122],[230,163],[241,198],[245,240],[255,213],[274,198],[288,181],[303,177],[318,184],[329,200],[330,225],[320,244],[331,293],[362,323],[457,326],[461,0],[125,0]],
  [[118,100],[140,104],[152,89],[180,86],[201,77],[242,81],[272,76],[294,91],[306,126],[301,163],[314,211],[315,239],[326,207],[344,195],[357,181],[369,180],[383,194],[384,216],[377,236],[356,263],[352,311],[426,322],[438,0],[111,0]]
 ];
}

// Rasterise the trace at native resolution. Keep the mask independent of
// the fitted mesh, both for sampling and for the audit of the inside edge.
export function marrPolygon(loop){
 const mask=new Uint8Array(512*512);
 for(let y=0;y<512;y++){
  const edges=[];
  for(let i=0;i<loop.length;i++){
   const [a,b]=loop[i],[c,d]=loop[(i+1)%loop.length];
   if((b>y+.5)!==(d>y+.5))edges.push(Math.ceil(a+(c-a)*(y+.5-b)/(d-b)-.5));
  }
  edges.sort((a,b)=>a-b);
  for(let i=1;i<edges.length;i+=2)mask.fill(1,y*512+edges[i-1],y*512+edges[i]);
 }
 return mask;
}

// Flood the *entire* filtering domain from the eroded material interior.
// Never accept an invalid tap, sample another island, or fade to black.
export function marrPad(sheet,cell,allowed){
 const [l,t,w,h]=cell,n=w*h,atlas=new Uint8Array(n*3);
 const queue=new Int32Array(n),seen=new Uint8Array(n),distance=new Uint16Array(n);
 let tail=0;
 for(let i=0;i<n;i++)if(allowed[i]){
  queue[tail++]=i;seen[i]=1;
  const j=4*((t+Math.floor(i/w))*sheet.w+l+i%w);
  for(let c=0;c<3;c++)atlas[3*i+c]=sheet.pixels[j+c];
 }
 if(!tail)throw Error('No interior samples on Marr material');
 const extend=(i,j)=>{
  if(seen[j])return;
  for(let c=0;c<3;c++)atlas[3*j+c]=atlas[3*i+c];
  distance[j]=distance[i]+1;seen[j]=1;queue[tail++]=j;
 };
 for(let k=0;k<tail;k++){
  const i=queue[k];
  if(i%w)extend(i,i-1);
  if((i+1)%w)extend(i,i+1);
  if(i>=w)extend(i,i-w);
  if(i<n-w)extend(i,i+w);
 }
 // Diffuse adjacent interior colours through masked eyelids, lips and hair.
 // Keep true image detail untouched. Fade deep padding to a clean patch.
 if(w===512){
  for(let round=0;round<6;round++)for(let i=w+1;i<n-w-1;i++){
   if(!distance[i]||distance[i]>24)continue;
   for(let c=0;c<3;c++){
    const j=3*i+c;
    atlas[j]=Math.round((atlas[j-3]+atlas[j+3]+atlas[j-3*w]+atlas[j+3*w])/4);
   }
  }
 }
 return {w,h,atlas,distance};
}

export function marrAtlas(sheets,views){
 const maps={};
 const hairlines=marrHairlines();
 // Do not use the photographic pupils, brows or whiskers on the underlying
 // head. Only the front chart supplies the eyelid, nostril and lip region.
 const exclusions=[
  [[178,192],[199,168],[219,160],[260,168],[258,184],[211,183]],
  [[284,166],[327,159],[358,186],[314,182],[285,184]],
  [[203,194],[221,184],[238,186],[250,197],[220,202]],
  [[294,198],[310,184],[328,184],[343,195],[313,202]],
  [[215,301],[223,276],[250,259],[293,258],[322,279],[331,301],[294,291],[259,291]]
 ].map(marrPolygon);
 for(const index of [0,2,3,4]){
  const v=views['face-'+(index+1)],cell=v.cell,src=sheets.face;
  const hair=marrPolygon(hairlines[index]),outer=marrPolygon(v.subject);
  const valid=new Uint8Array(512*512);
  for(let i=0;i<hair.length;i++){
   const x=i%512,y=i>>9,q=4*((cell[1]+y)*src.w+cell[0]+x);
   if(!outer[i])continue;
   const r=src.pixels[q],g=src.pixels[q+1],b=src.pixels[q+2];
   if(hair[i]&&r-g<19&&g-b<21)valid[i]=1;
   if(!hair[i]&&r-g>18&&g-b>1&&y<455){
    if(!index&&exclusions.some(a=>a[i]))continue;
    if(!index&&y>149&&y<247&&Math.abs(x-271)>93)continue;
    if(!index&&y>317&&Math.abs(x-271)>68-(y-317)*.20)continue;
    if(index===2&&x>320||index===4&&x<190)continue;
    if(index===2&&y<240&&x>252&&x<294||index===4&&y<240&&x<262&&x>217)continue;
    if(index===2&&y>310&&x<142+(y-310)*1.85)continue;
    if(index===4&&y>310&&x>343-(y-310)*1.78)continue;
    if(index===3&&y>339)continue;
    valid[i]=2;
   }
  }
  for(const material of [1,2]){
   const use=new Uint8Array(valid.length);
   for(let i=1025;i<valid.length-1025;i++){
    if(valid[i]!==material)continue;
    if(valid[i-2]===material&&valid[i+2]===material&&valid[i-1024]===material&&valid[i+1024]===material)use[i]=1;
   }
   maps[(material===1?'hair':'skin')+index]=marrPad(src,cell,use);
  }
 }
 // Independent interior samples, including the grey shirt, vest weave,
 // scratched apron, rolled tie, trousers, boot leather and adjuster metal.
 const boxes={
  shirt:['rear',334,325,47,85],vest:['face',93,448,69,62],
  apron:['rear',229,678,123,256],tie:['body',187,339,59,4],
  trouser:['rear',295,1013,59,140],boot:['rear',363,1341,47,25],
  buckle:['rear',214,523,1,14],cheek:['face',189,224,21,26],temple:['face',1229,139,42,31],curl:['face',225,557,58,79],arm:['rear',394,571,31,55],
  brow:['face',214,171,24,6],moustache:['face',247,272,48,12]
 };
 for(const [kind,[id,x,y,w,h]] of Object.entries(boxes))
  maps[kind]=marrPad(sheets[id],[x,y,w,h],new Uint8Array(w*h).fill(1));
 // Average over the actor's own cheek in occluded regions. Repeating
 // individual stubble marks on the bare scalp produces a visible grid.
 const tone=[0,0,0],skin=maps.cheek.atlas;
 for(let j=0;j<skin.length;j++)tone[j%3]+=skin[j]*3/skin.length;
 maps.tone=tone;
 // Sample only from the same material even when the hair is hidden.
 for(const key of ['skin','hair'])for(const index of [0,2,3,4]){
  const dst=maps[key+index],patch=key==='skin'?maps.cheek:maps.curl;
  for(let i=0;i<dst.distance.length;i++){
   const t=Math.min(1,(dst.distance[i]-1)/10);
   if(t<=0)continue;
   const j=3*(((i>>9)%patch.h)*patch.w+i%512%patch.w);
   for(let c=0;c<3;c++){
    const fill=key==='skin'?tone[c]:patch.atlas[j+c];
    dst.atlas[3*i+c]=Math.round(dst.atlas[3*i+c]*(1-t)+fill*t);
   }
  }
 }
 return maps;
}

// Bilinear in chart coordinates. Mirrored wrap for the textile repeat.
export function marrSample(map,x,y,out,weight,repeat=false){
 const {w,h,atlas}=map;
 if(repeat){
  x=w-1-Math.abs((Math.abs(x)%(2*w-2||1))-w+1);
  y=h-1-Math.abs((Math.abs(y)%(2*h-2||1))-h+1);
 }
 x=Math.max(0,Math.min(w-1,x));y=Math.max(0,Math.min(h-1,y));
 const a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b;
 const i=3*(b*w+a),j=i+(a===w-1?0:3),step=b===h-1?0:3*w;
 for(let c=0;c<3;c++)out[c]+=weight*((atlas[i+c]*(1-u)+atlas[j+c]*u)*(1-v)+
   (atlas[i+step+c]*(1-u)+atlas[j+step+c]*u)*v);
}

// Use the same registered neutral charts through *every* rotation. The
// renderer supplies the visible surface and rest-space intersection in mm.
export function marrFinish(meshes,pixels,surface,xyz,depth,w,h,sheets,views,textured){
 if(!textured||!sheets.face||!sheets.body||!sheets.rear)return;
 const maps=sheets.marr??=marrAtlas(sheets,views);
 const clamp=t=>Math.max(0,Math.min(1,t));
 const fade=(a,b,t)=>{const u=clamp((t-a)/(b-a));return u*u*(3-2*u)};
 const color=[0,0,0];
 const chart=(index,u,v,weight,kind)=>{
  if(weight<=0)return;
  marrSample(maps[kind+index],u-.5,v-.5,color,weight);
 };
 const scale={skin:128,hair:48,brow:61,moustache:54,vest:56,shirt:168,apron:76,
  boot:61,tie:101,trouser:48,buckle:154};
 for(let i=0;i<depth.length;i++){
  if(!depth[i])continue;
  const mesh=meshes[surface[i]],kind=mesh.kind;
  const j=4*i,x=xyz[3*i]-.55,y=xyz[3*i+1],z=xyz[3*i+2],a=Math.abs(x);
  const shade=pixels[j]/scale[kind];
  let gain=.51+.55*shade;
  color.fill(0);
  if(kind==='skin'&&y>1360&&a<155){
   const ear=fade(50,70,a)*fade(54,36,z)*fade(-21,-3,z);
   const side=Math.max(ear,fade(99,42,z)*fade(15,48,a));
   const back=fade(5,-40,z)*(1-ear),front=(1-side)*(1-back);
   const k=8000/(8000-z);
   const u=272-x*1.605*k,v=256+(1574-y)*1.605*k;
   chart(0,u,v,front,kind);
   const profile=x>0?2:4;
   chart(profile,x>0?213+1.585*z:295-1.585*z,187+(1614-y)*1.585,side*(1-back),kind);
   chart(3,264+1.59*x,193+(1614-y)*1.59,back,kind);
   const throat=fade(1520,1490,y)*fade(40,67,z);
   gain=.74+.33*shade-.14*throat;
   // Soften the transition from projected throat to the unobserved
   // shoulder and scalp. Mix in triplanar skin at covered surfaces.
   if(y>1600||y<1530||z<72||a>46){
    const dome=fade(1662,1688,y-0.16*z+14);
    const temple=fade(46,63,a)*fade(1584,1612,y)*fade(87,51,z);
    const mix=Math.max(dome,fade(1515,1457,y)*.56,fade(15,-29,z)*(1-ear),
     fade(1529,1488,y)*fade(30,54,a),temple*(1-ear*.95));
    for(let c=0;c<3;c++)color[c]=color[c]*(1-mix)+.77*maps.tone[c]*mix;
    marrSample(maps.cheek,1.14*x+1.21*z,1.25*y+.37*x,color,mix*.13,true);
    marrSample(maps.cheek,.9*x-.31*z,.92*y+.67*z,color,mix*.1,true);
   }
   if(y<1460||a>106){
    const mix=Math.max(fade(1460,1400,y),fade(106,150,a));
    for(let c=0;c<3;c++)color[c]*=1-mix;
    marrSample(maps.arm,.67*x+.41*z,.82*y,color,mix,true);
   }
  }else if(kind==='hair'){
   const side=fade(23,56,a)*(1-fade(9,-47,z)),back=fade(41,8,z);
   chart(0,272-1.605*x,191+(1614-y)*1.605,(1-side)*(1-back),kind);
   chart(x>0?2:4,x>0?213+1.585*z:295-1.585*z,187+(1614-y)*1.585,side,kind);
   chart(3,264+1.59*x,193+(1614-y)*1.59,(1-side)*back,kind);
   const silver=fade(37,57,a)*fade(1675,1621,y)*fade(-8,40,z);
   const crown=fade(1703,1727,y),t=Math.max(crown,silver*.73);
   for(let c=0;c<3;c++)color[c]*=1-t;
   marrSample(maps.curl,x*1.35+.34*z,z*.67-1.83*y,color,t*crown,true);
   marrSample(maps.temple,z*1.01+.58*x,x*.51-1.42*y,color,t*(1-crown)*.86,true);
   const curl=.51+.49*Math.sin(x*.14+y*.4+z*.31+Math.sin(y*.44-z*.25));
   gain=.65+.37*shade+silver*.18;
   for(let c=0;c<3;c++)color[c]+=silver*(6+19*curl);
  }else if(kind==='eye'){
   const [ex,ey]=mesh.vertices[0];
   const dx=x+.55-ex,dy=y-ey,r=Math.hypot(dx,dy);
   const shine=Math.exp(-((dx-1.7)**2+(dy-1.3)**2)/1.14);
   const iris=fade(6.3,5.38,r),inner=fade(2.25,2.94,r)*fade(5.95,4.7,r);
   const ray=1+.12*Math.sin(36*Math.atan2(dy,dx)+r);
   gain=.81-.32*fade(-.5,3.6,dy)-.27*fade(5,12,Math.abs(dx));
   for(let c=0;c<3;c++)color[c]=[185,157,140][c]*(1-iris)+iris*([24,17,16][c]+[63,29,13][c]*inner*ray)+shine*246;
  }else if(kind==='skin'){
   marrSample(maps.arm,.6*x+.73*z,.83*y,color,1,true);
   marrSample(maps.arm,.83*z-.64*x,1.3*y+.28*x,color,.43,true);
   gain=(.49+.59*shade)/1.43;
   color[0]*=.93;color[1]*=.92;color[2]*=.94;
  }else if(maps[kind]){
   const tail=kind==='tie'&&mesh.name.includes('end');
   const horizontal=tail?y*.73:.95*x+3*Math.sin(.04*y+.01*z);
   const vertical=tail?.33*x:kind==='tie'?.36*y:.82*y+2*Math.sin(.05*x-.028*z);
   const factor=kind==='vest'||kind==='brow'||kind==='moustache'?1.85:1;
   const side=kind==='tie'?0:fade(.55,1,a/Math.max(1,Math.hypot(x,z)))*.58;
   marrSample(maps[kind],horizontal*factor,vertical*factor,color,1-side,true);
   marrSample(maps[kind],z*factor,vertical*factor+21,color,side,true);
   if(kind==='shirt')gain=.33+.77*shade;
   if(kind==='apron'||kind==='trouser')gain=.54+.59*shade;
   if(kind==='buckle')gain=1.14+1.39*shade;
   if(kind==='tie'){
    for(let c=0;c<3;c++)color[c]*=.24;
    marrSample(maps.apron,1.07*x+z,.87*y,color,.89,true);
    gain=(tail?1.43:1.12)*(.34+.67*shade);
   }
   if(kind==='moustache'||kind==='brow'){
    const grey=Math.max(0,Math.sin((a+(kind==='brow'?y*.8:-y*.45))*2.7))**5;
    gain*=1.18;
    for(let c=0;c<3;c++)color[c]+=5+grey*14;
   }
  }else continue;
  for(let c=0;c<3;c++)pixels[j+c]=color[c]*gain;
 }
}
