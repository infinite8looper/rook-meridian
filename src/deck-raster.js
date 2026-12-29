// Depth-buffered opaque geometry for the Canvas receiving-deck camera.
// A single wall can run behind the ship and in front of its far wing at the same time.
// Vertices with the same joint influence share one matrix in software playback.
class DeckJointSkin {
 constructor(mesh){
  this.rest=mesh;this.p=Float32Array.from(mesh.p);this.n=Float32Array.from(mesh.n);
  // A single hand pose uses the same position and normal deltas as the GPU.
  if(mesh.poseShape){
   this.bands=[];
   this.speech=Array.from({length:mesh.p.length/3},(_,i)=>i*3);
   if(mesh.boothSurface==='skin')this.arc=Float32Array.from(this.speech,i=>gripArc(mesh.p[i],mesh.p[i+2]));
   return;
  }
  const bands=new Map();
  const base=mesh.boothPortrait||mesh.counterPortrait?boothCollar:collarHeight;
  for(let i=0;i<mesh.p.length;i+=3){
   const y=mesh.p[i+1],z=mesh.p[i+2];
   if(mesh.shoulderSleeve){
    const t=clamp((y-shoulderStart)/(shoulderEnd-shoulderStart),0,1);
    if(t===0)continue;
    const key=t===1?'seam':y;
    if(!bands.has(key))bands.set(key,{weight:t*t*(3-2*t),gy:6*t*(1-t)/(shoulderEnd-shoulderStart),gz:0,indices:[]});
    bands.get(key).indices.push(i);continue;
   }
   if(y>=jawHeight||mesh.counterPortrait&&mesh.e[i/3]===-5.5||(mesh.faceFit&&mesh.e[i/3]===-10))continue;
   const f=clamp((z-jawBack)/(jawFront-jawBack),0,1);
   const roof=jawHeight+(chinHeight-jawHeight)*f*f*(3-2*f),span=roof-base;
   const t=clamp((y-base)/span,0,1);if(t===1)continue;
   const dz=(chinHeight-jawHeight)*6*f*(1-f)/(jawFront-jawBack),dy=-6*t*(1-t)/span;
   const key=t===0?'base':y+'/'+z;
   if(!bands.has(key))bands.set(key,{weight:1-t*t*(3-2*t),gy:dy,gz:-t*dz*dy,indices:[]});
   bands.get(key).indices.push(i);
  }
  this.bands=Array.from(bands.values());
  if(mesh.speechShape){
   this.speech=[];
   for(let j=0;j<mesh.speechShape.length;j+=6){
    if(mesh.speechShape.slice(j,j+6).some(v=>v!==0))this.speech.push(j/2);
   }
  }else if(mesh.speechSeam){
   this.lip=[];
   for(let i=0;i<mesh.p.length;i+=3){
    const w=crewJawWeight(mesh.p[i],mesh.p[i+1],mesh.p[i+2],mesh.e[i/3]);
    if(w>0)this.lip.push([i,w]);
   }
  }
 }
 pose(rotation,jaw=0,performance=null){
  if(!performance&&!this.usedPerformance&&this.previous&&this.lastJaw===jaw&&rotation.every((v,i)=>v===this.previous[i]))return this;
  if(this.lastJaw&&this.lip)for(const [i] of this.lip){
   this.p[i+1]=this.rest.p[i+1];this.p[i+2]=this.rest.p[i+2];
  }
  if(this.usedPerformance)for(const a of this.facePose.active){
   const i=a/2;
   for(let k=0;k<3;k++){this.p[i+k]=this.rest.p[i+k];this.n[i+k]=this.rest.n[i+k]}
  }
  if(this.lastJaw&&this.speech&&!this.usedPerformance)for(const i of this.speech)for(let k=0;k<3;k++){
   this.p[i+k]=this.rest.p[i+k];this.n[i+k]=this.rest.n[i+k];
  }
  this.previous=rotation.slice();
  for(const {weight,gy,gz,indices} of this.bands){
   const qx=rotation[0]*weight,qy=rotation[1]*weight,qz=rotation[2]*weight,qw=1+(rotation[3]-1)*weight;
   const k=2/(qx*qx+qy*qy+qz*qz+qw*qw);
   const xx=1-k*(qy*qy+qz*qz),xy=k*(qx*qy-qw*qz),xz=k*(qx*qz+qw*qy);
   const yx=k*(qx*qy+qw*qz),yy=1-k*(qx*qx+qz*qz),yz=k*(qy*qz-qw*qx);
   const zx=k*(qx*qz-qw*qy),zy=k*(qy*qz+qw*qx),zz=1-k*(qx*qx+qy*qy);
   const wx=k*rotation[0],wy=k*rotation[1],wz=k*rotation[2];
   const points=this.rest.p,normals=this.rest.n;
   for(const i of indices){
    const x=points[i],y=points[i+1],z=points[i+2];
    this.p[i]=xx*x+xy*y+xz*z;this.p[i+1]=yx*x+yy*y+yz*z;this.p[i+2]=zx*x+zy*y+zz*z;
    // Cofactor of the height-dependent bend, then the ring rotation.
    const dx=wy*z-wz*y,dy=wz*x-wx*z,dz=wx*y-wy*x;
    const det=1+gy*dy+gz*dz,dot=dx*normals[i]+dy*normals[i+1]+dz*normals[i+2];
    const nx=det*normals[i],ny=det*normals[i+1]-gy*dot,nz=det*normals[i+2]-gz*dot;
    const inv=1/Math.sqrt(nx*nx+ny*ny+nz*nz||1);
    this.n[i]=(xx*nx+xy*ny+xz*nz)*inv;this.n[i+1]=(yx*nx+yy*ny+yz*nz)*inv;this.n[i+2]=(zx*nx+zy*ny+zz*nz)*inv;
   }
  }
  if(performance){
   this.facePose??=new SenetFacePose(this.rest);
   const delta=this.facePose.sample(performance);
   for(const a of this.facePose.active){
    const i=a/2;
    for(let k=0;k<3;k++){this.p[i+k]+=delta[a+k];this.n[i+k]+=delta[a+3+k]}
    const length=Math.hypot(this.n[i],this.n[i+1],this.n[i+2])||1;
    for(let k=0;k<3;k++)this.n[i+k]/=length;
   }
  }else if(jaw&&this.speech){
   const d=this.rest.poseShape||this.rest.speechShape;
   for(const i of this.speech){
    const a=i*2;
    for(let k=0;k<3;k++){this.p[i+k]+=jaw*d[a+k];this.n[i+k]+=jaw*d[a+3+k]}
    if(this.arc){
     const bow=4*jaw*(1-jaw)*this.arc[i/3];
     this.p[i+1]+=bow*d[a+2];this.p[i+2]-=bow*d[a+1];
     this.n[i+1]+=bow*d[a+5];this.n[i+2]-=bow*d[a+4];
    }
    const length=Math.hypot(this.n[i],this.n[i+1],this.n[i+2])||1;
    for(let k=0;k<3;k++)this.n[i+k]/=length;
   }
  }
  if(jaw&&this.lip)for(const [i,w] of this.lip){
   this.p[i+1]-=.012*jaw*w;this.p[i+2]-=.003*jaw*w;
  }
  this.usedPerformance=!!performance;this.lastJaw=jaw;return this;
 }
}
// Nearby fittings often fill the entire camera while the far side of the
// hangar is still submitted. Test small contiguous parts before lighting
// their vertices. Bounds enclose every pose of the articulated neck.
const deckBlockSize=64*9;
function deckBlockBounds(positions,flexible,sleeve=false){
 const blocks=[];
 for(let at=0;at<positions.length;at+=deckBlockSize){
  let xmin=Infinity,ymin=Infinity,zmin=Infinity,xmax=-Infinity,ymax=-Infinity,zmax=-Infinity;
  const end=Math.min(positions.length,at+deckBlockSize);
  for(let i=at;i<end;i+=3){
   const x=positions[i],y=positions[i+1],z=positions[i+2];
   if(flexible&&(sleeve?y>shoulderStart:y<jawHeight)){
    const r=Math.hypot(x,y,z);
    xmin=Math.min(xmin,-r);ymin=Math.min(ymin,-r);zmin=Math.min(zmin,-r);
    xmax=Math.max(xmax,r);ymax=Math.max(ymax,r);zmax=Math.max(zmax,r);
   }else{
    xmin=Math.min(xmin,x);ymin=Math.min(ymin,y);zmin=Math.min(zmin,z);
    xmax=Math.max(xmax,x);ymax=Math.max(ymax,y);zmax=Math.max(zmax,z);
   }
  }
  blocks.push([(xmin+xmax)/2,(ymin+ymax)/2,(zmin+zmax)/2,(xmax-xmin)/2,(ymax-ymin)/2,(zmax-zmin)/2]);
 }
 return blocks;
}
function deckClipPlanes(matrix,offset,lensX,lensY,near){
 const [x,y,z]=matrix,planes=[];
 function plane(a,b,c,d){planes.push([a,b,c,d,Math.abs(a),Math.abs(b),Math.abs(c)])}
 plane(...z,offset[2]-near);
 for(const sign of [-1,1]){
  plane(z[0]*lensX+sign*x[0],z[1]*lensX+sign*x[1],z[2]*lensX+sign*x[2],offset[2]*lensX+sign*offset[0]);
  plane(z[0]*lensY+sign*y[0],z[1]*lensY+sign*y[1],z[2]*lensY+sign*y[2],offset[2]*lensY+sign*offset[1]);
 }
 return planes;
}
function outsideDeckView(box,planes){
 for(const p of planes){
  if(p[3]+p[0]*box[0]+p[1]*box[1]+p[2]*box[2]+p[4]*box[3]+p[5]*box[4]+p[6]*box[5]<-.00001)return true;
 }
 return false;
}
// Many hair and clothing triangles cross the pixel grid without covering a
// sample. Match triangle()'s half-open spans before shading three vertices.
function deckSpanVisible(r,a,b,c){
 if(a[1]/a[2]<b[1]/b[2])[a,b]=[b,a];
 if(b[1]/b[2]<c[1]/c[2])[b,c]=[c,b];
 if(a[1]/a[2]<b[1]/b[2])[a,b]=[b,a];
 const {width:w,height:h,sx,sy,depth}=r;
 const za=1/a[2],zb=1/b[2],zc=1/c[2],nearest=Math.max(za,zb,zc);
 const ax=w*.5+sx*a[0]*za,bx=w*.5+sx*b[0]*zb,cx=w*.5+sx*c[0]*zc;
 const ay=h*.5-sy*a[1]*za,by=h*.5-sy*b[1]*zb,cy=h*.5-sy*c[1]*zc;
 const slope=(cx-ax)/(cy-ay),upper=by!==ay?(bx-ax)/(by-ay):0,lower=cy!==by?(cx-bx)/(cy-by):0;
 const last=Math.min(h,Math.ceil(cy-.5));
 for(let y=Math.max(0,Math.ceil(ay-.5));y<last;y++){
  const row=y+.5-ay,edge=ax+row*slope,other=y+.5<by?ax+row*upper:bx+(y+.5-by)*lower;
  const left=Math.max(0,Math.ceil(Math.min(edge,other)-.5)),right=Math.min(w,Math.ceil(Math.max(edge,other)-.5));
  for(let x=left;x<right;x++)if(depth[y*w+x]<=nearest+1e-6)return true;
 }
 return false;
}
// One seamless enamel grain for the software depth buffer. A different
// patch follows each ship, without allocating an image per hull or frame.
let caseEnamelLevels;
function caseEnamel(){
 if(caseEnamelLevels)return caseEnamelLevels;
 const levels=[],size=256;
 let seed=7741;
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 const grain=new Float32Array(size*size).fill(120);
 for(const [nx,ny,amount] of [[8,8,25],[64,8,24],[32,32,25],[128,128,27],[256,256,26]]){
  const knots=Float32Array.from({length:nx*ny},()=>amount*(random()-.5));
  for(let y=0;y<size;y++){
   const v=y*ny/size,j=Math.floor(v),a=j*nx,b=(j+1)%ny*nx,f=v-j;
   for(let x=0;x<size;x++){
    const u=x*nx/size,i=Math.floor(u),k=(i+1)%nx,t=u-i;
    grain[y*size+x]+=(1-f)*((1-t)*knots[a+i]+t*knots[a+k])+f*((1-t)*knots[b+i]+t*knots[b+k]);
   }
  }
 }
 // The metal sampler only reads the first channel of each texel.
 for(let w=size;w>=1;w>>=1){
  const pixels=new Uint8ClampedArray(w*w*4),prior=levels.at(-1)?.pixels;
  for(let i=0;i<w*w;i++){
   if(prior){
    const j=8*(i+Math.floor(i/w)*w);
    pixels[i*4]=(prior[j]+prior[j+4]+prior[j+8*w]+prior[j+8*w+4])*.25;
   }else pixels[i*4]=grain[i];
  }
  levels.push({w,h:w,pixels});
 }
 return caseEnamelLevels=levels;
}
// Use the same eye centres and gaze travel as the booth fragment shader.
// Keep the catchlight small enough to disappear under a closing eyelid.
function boothEyePixel(pixels,at,role,x,y,eyes,studio=false){
 const pilot=role===1;
 const marr=role===3;
 const orbit=y-(studio?.[1]??(pilot?boothEyeHeight.rook:marr?boothEyeHeight.bartender:boothEyeHeight.kade));
 const dx=x-Math.sign(x)*(studio?.[0]??(studio?.048:pilot?.042:marr?.039:.040));
 // Rotate the centre of the limbus about the globe. Both eyes follow
 // the measured gaze, including Kade looking down towards the band.
 const pitch=eyes?.[1]||0,drop=pilot?0:Math.max(0,-pitch);
 const travel=(pilot?.014:.016)*Math.sin(eyes?.[0]||0)*Math.cos(pitch);
 const u=(dx-travel)/.0078;
 const v=(orbit-.008*pitch+.0075*drop)/.0078;
 const ease=t=>smoothStep(clamp(t,0,1)),r=Math.hypot(u,v);
 const lid=ease((.006-orbit-.012*drop)/.006),white=ease((r-.84)/.29);
 // Pool the light below the pupil and shade both corners under the
 // eyelids. Fibres follow the iris, the socket shadow stays on the head.
 const side=ease((Math.abs(dx)-.004)/.014);
 const a=Math.atan2(v,u),fibres=.94+.13*Math.sin(39*a+r*4)*Math.sin(23*a-r);
 const iris=(.10+.90*ease((r-.32)/.12))*(1-.76*ease((r-.69)/.29))*(1-white)
   *fibres*(1-.32*clamp(v,-1,1));
 const hood=1-.27*ease(drop/.29);
 const light=(studio?.51+.49*lid:.23+.77*lid)*(.61+.39*ease((orbit+.007)/.005))*(studio?1.15:marr?.91:pilot?.81:.73)*hood;
 const sclera=white*(1-(studio?.28:marr?.53:.74)*side)*(.58+.42*ease((.003-orbit)/.004));
 const glint=(studio?1.05:marr?.88:.60)*lid*hood*hood*(1-ease(Math.hypot(u-(pilot?.27:-.27),v-.20)/(studio?.22:marr?.215:.18)));
 const pane=lid*(1-ease((Math.hypot((u+.05)*.26,v+.18)-.05)/.14));
 pixels[at]=light*((marr?90:pilot?68:77)*iris+(marr?140:102)*sclera)+167*glint+9*pane;
 pixels[at+1]=light*((marr?56:pilot?75:43)*iris+(marr?122:79)*sclera)+151*glint+15*pane;
 pixels[at+2]=light*((marr?33:pilot?84:22)*iris+(marr?110:72)*sclera)+133*glint+22*pane;
 pixels[at+3]=255;
}
function boothEyeUV(uv,j){
 // Inclusive bounds allow for the packed atlas seam at 7000 / 10000.
 return uv[j]>.819&&uv[j+1]>=.51&&uv[j+1]<.7001;
}

// Bind the registration once on the resting mesh, never to a moving jaw or eye.
const boothCanvasFits=new WeakMap();
function canvasBoothPortrait(mesh,skinOnly=false){
 let fit=boothCanvasFits.get(mesh);
 if(fit)return fit;
 const {p,n,e,uv}=mesh,rook=mesh.boothPortrait===1;
 const ease=t=>smoothStep(clamp(t,0,1));
 // The WebGL upload only needs the face. Leave the full cached
 // map to the software renderer and keep the temporary buffer small.
 const size=skinOnly?3*(mesh.headFaces||hearthHeadFaces).length:p.length;
 fit=new Float32Array(size);
 // Rook is already smiling in the painting. Register on that jaw
 // opening, then keep the UVs attached through every later pose.
 const smile=rook&&mesh.smile,limit=smile?mesh.headFaces.length:0;
 let row=0;
 for(let j=0,i=0;i<size;j++,i+=3){
   if(!(uv[j*2]>=0)||e[j]===-7)continue;
   const x=p[i],y=p[i+1],z=p[i+2];
   const d=rook?1-.352*x-.141*y-.229*z:1+.280*x-.176*y-.309*z;
   let u=836+(rook?-325-538*x+7*y+825*z:430-758*x-42*y-661*z)/d;
   let v=470.5+(rook?-59.5+259*x-934*y+177*z:-32.5-228*x-927*y+320*z)/d;
   if(j<limit&&y<.14&&z>.042){
     const amount=ease((.14-y)/.040)*ease((z-.042)/.036);
     while(row<smile.length&&smile[row]<2*i)row+=7;
     const match=smile[row]===2*i,speech=mesh.speechShape;
     const a=x+(match?smile[row+1]:0)+.688*speech[2*i];
     const b=y+(match?smile[row+2]:0)+.688*speech[2*i+1];
     const c=z+(match?smile[row+3]:0)+.688*speech[2*i+2];
     const depth=1-.352*a-.141*b-.229*c;
     u+=amount*(836+(-325-538*a+7*b+825*c)/depth-u);
     v+=amount*(470.5+(-59.5+259*a-934*b+177*c)/depth-v);
   }
   let weight;
   if(e[j]===-10){
     const cx=rook?474:1268,cy=rook?217:219;
     const edge=Math.hypot((u-cx)/(rook?151:141),(v-cy)/(rook?107:91));
     const facing=rook?.80*x+.60*z:-.60*x+.80*z;
     u+=.025*(cx-u);v+=.025*(cy-v);
     // Reflect the outer fibres just inside the painted silhouette.
     // Clamping to a single texel would stretch highlights down a lock.
     if(rook){
       const left=353+.0064*Math.max(0,232-v)**2;
       u+=1.36*Math.max(0,left-u);
       const crest=122+.0035*(u-484)**2-18*ease((u-575)/28);
       v+=1.20*Math.max(0,crest-v);
     }else{
       v+=.18*Math.max(0,187-v);
       const left=1127+.0069*Math.max(0,265-v)**2+.019*Math.max(0,172-v)**2;
       const right=1383-.0069*Math.max(0,232-v)**2;
       u+=1.32*Math.max(0,left-u)-1.42*Math.max(0,u-right);
       v+=1.29*Math.max(0,143+.0019*(u-1270)**2-v);
     }
     weight=(1-ease((edge-.81)/.37))*ease((facing+.040)/.065);
     if(rook&&uv[2*j]>.82&&uv[2*j+1]>.914){
       const c=mesh.c;
       const axial=Math.abs(.8*(2*c[i]-1)+.32*(2*c[i+1]-1)+.51*(2*c[i+2]-1));
       const crest=ease((u-545)/50)*ease((237-v)/38);
       // The crest meets the blue window just above the far curl.
       const inside=ease((v-137-.23*Math.max(0,u-565))/12)*(1-ease((u-619)/9));
       weight+=(1-weight)*.94*crest*inside*ease((facing+.040)/.042);
       weight*=1-crest*(1-inside);
       weight*=1-(.45-.30*crest)*ease((axial-.87)/.126);
       // Keep the painted forehead off the loose ends of the fringe.
       weight*=1-ease((v-187)/27)*ease((u-519)/13)*(1-ease((u-592)/18));
     }else if(!rook){
       const rim=(1-ease((u-1142)/40))*ease(facing/.051);
       weight+=(1-weight)*.84*rim;
     }
   }else{
     // Keep the iris, eyelids, teeth and the inside of the mouth on
     // their native maps even as the cheeks gather around a smile.
     if(boothEyeUV(uv,j*2)||uv[j*2]>.819&&uv[j*2+1]>.70&&uv[j*2+1]<.90)continue;
     const facing=rook?.85*n[i]+.21*n[i+1]+.47*n[i+2]:-.64*n[i]+.25*n[i+1]+.72*n[i+2];
     const earU=u,earV=v;
     u-=rook?2:3;v+=rook?1:-2;
     if(!rook){
       // Keep the underside of the moving chin on skin as the jaw widens.
       const edge=428-11*ease((u-1221)/40);
       v-=.61*Math.max(0,v-edge)*(1-ease((u-1250)/40));
     }
     // Roll the underside of the nose back inside the painted skin.
     if(rook)u-=3*ease((u-600)/15)*ease((v-325)/14)*ease((353-v)/12);
     // Follow the sloped lid margins. Preserve the painted brow and
     // folds of the cheek as the globe moves behind them.
     const near=rook?Math.hypot((u-550)/22,(v-291+.31*(u-550))/6.4)
       :Math.hypot((u-1248)/23,(v-334-.38*(u-1248))/7.6);
     const far=rook?Math.hypot((u-604)/14,(v-275+.43*(u-604))/7.4)
       :Math.hypot((u-1175)/20,(v-312-.43*(u-1175))/7.5);
     const mouth=rook?Math.hypot((u-582)/31,(v-367+.17*(u-582))/6.6)
       :Math.hypot((u-1201)/29,(v-398-.30*(u-1201))/6.3);
     // Keep one strip of skin across the cheek and neck UV islands.
     // The underside turns away from the lens even with the chin raised.
     const hinge=ease(((rook?x:-x)-.016)/.021)*ease((z+.002)/.034)
       *ease(((rook?.061:.080)-y)/.026)*ease((y+.012)/.031);
     const cheek=Math.max(ease((facing-.09)/.43)*ease((y-.002)/.033),(rook?.65:.94)*hinge);
     weight=cheek*ease((Math.min(near,far,mouth)-1)/.36);
     const roll=hinge*ease((.072-z)/.043);
     u+=(rook?.40*(464-u):.67*(1283-u))*roll;
     v+=(rook?.43*(400-v):.63*(435-v))*roll;
     // The painted black stand collar begins just behind Kade's ear.
     // Roll the last strip of skin toward the side of her neck.
     if(!rook){
       // Kade's far brow already lives on the portrait. In a frontal
       // view the projected brow and its nose shadow would appear twice.
       weight*=1-ease((x+.005)/.023)*ease((y-.073)/.032)*ease((.213-y)/.026);
       // The far profile is outside the painted contour. Keep the
       // near cheek from inheriting the folds of the collar.
       weight*=1-.93*ease((x-.021)/.035);
       // Smooth the transition across the low, forward-facing chin.
       // A hard normal cutoff draws a thin second contour underneath it.
       const pad=ease((z-.082)/.024)*ease((.036-Math.abs(x))/.014)*
         ease((.055-y)/.010)*ease((y-.018)/.014);
       weight=Math.max(weight,.94*pad);
       const neck=ease((.119-y)/.021)*ease((.085-z)/.036)*ease((z+.013)/.023);
       weight*=1-.88*neck*ease((u-1292)/17);
       u-=neck*Math.max(0,u-1290)*.83;
       // Keep the blue window and black hair behind the helix off
       // its outer rim, especially when she turns away from the table.
       const ear=ease((Math.abs(x)-.077)/.013)*ease((.040-z)/.025)*ease((.170-y)/.023);
       weight*=1-ear;
       if(ear&&x<0){
         // Carry warm detail along the helix. Contract the edge inside
         // the painted ear and keep the metal stud on its own mesh.
         const h=clamp((earV-316)/49,0,1);
         const rim=1361-34*h*h;
         const bind=ear*ease((y-.084)/.011);
         u+=bind*(Math.min(rim,earU-11)-u);
         v+=bind*(Math.min(360,earV)-v);
         weight+=.91*bind*ease((facing+.40)/.75);
       }
     }
   }
   fit[i]=u/1672;fit[i+1]=v/941;fit[i+2]=weight;
 }
 if(!skinOnly)boothCanvasFits.set(mesh,fit);
 return fit;
}

// Match the forearm deformation in the vertex shader. Bend only within
// the table edge. Updating a reusable copy leaves the joint and the
// original material coordinates intact as the wrist rolls on and off.
function deckCuffContact(mesh,plane,edge,out={}){
 const {p,n}=mesh;
 if(!out.p||out.p.length!==p.length){
   out.p=new Float32Array(p.length);out.n=new Float32Array(n.length);
 }
 out.p.set(p);out.n.set(n);
 const [ux,uy,uz,height]=plane,[ex,ey,ez,bound]=edge;
 for(let i=0;i<p.length;i+=3){
   const x=p[i],y=p[i+1],z=p[i+2],h=x*ux+y*uy+z*uz-height;
   if(h>=.014)continue;
   const s=clamp(1+(x*ex+y*ey+z*ez-bound)/.046,0,1);
   if(!s)continue;
   const t=Math.max(0,h/.014),w=smoothStep(s);
   const lift=.0002+.0138*smoothStep(t)-.014*t*t*(1-t)-h;
   const slope=t*(6*.0138/.014*(1-t)+3*t-2);
   out.p[i]+=ux*lift*w;out.p[i+1]+=uy*lift*w;out.p[i+2]+=uz*lift*w;
   const across=lift*6*s*(1-s)/.046,up=(slope-1)*w;
   const gx=ux*up+ex*across,gy=uy*up+ey*across,gz=uz*up+ez*across;
   const det=Math.max(.02,1+ux*gx+uy*gy+uz*gz),dot=ux*n[i]+uy*n[i+1]+uz*n[i+2];
   const a=det*n[i]-dot*gx,b=det*n[i+1]-dot*gy,c=det*n[i+2]-dot*gz;
   const r=1/(Math.sqrt(a*a+b*b+c*c)||1);
   out.n[i]=a*r;out.n[i+1]=b*r;out.n[i+2]=c*r;
 }
 return out;
}


class DeckRaster {
 // A flat-lit plate has just 256 possible shades of grain. Use the same
 // clamped byte conversion as ImageData, then copy all four bytes together.
 // The two views share native byte order even on big-endian machines.
 plateColors(pixels,light,red,green,blue){
  if(!this.shades){
   this.shades=new Uint8ClampedArray(256*4);
   this.plate=new Uint32Array(this.shades.buffer);
  }
  if(this.plateTarget!==pixels){
   this.plateTarget=pixels;
   this.rgba=new Uint32Array(pixels.buffer,pixels.byteOffset,pixels.length/4);
  }
  const shades=this.shades;
  for(let i=0;i<256;i++){
   const value=light*(.52+i/255*1.12),at=i*4;
   shades[at]=red*value;shades[at+1]=green*value;shades[at+2]=blue*value;shades[at+3]=255;
  }
  return this.plate;
 }
 constructor(width,height){
  this.width=width;this.height=height;
  this.tile=orbitalTile(width,height);this.ctx=this.tile.getContext('2d');
  this.frame=this.ctx.createImageData(width,height);
  this.depth=new Float32Array(width*height);
  this.materials=new WeakMap();this.joints=new WeakMap();this.blocks=new WeakMap();
  this.vertices=Array.from({length:3},()=>new Float64Array(9));
 }
 // The software flight renderer samples the same local facade in all
 // camera views. Red stores plate reflectance, green and blue the warm
 // and cold lamps. Filtering the three together keeps distant rows stable.
 cityFacade(){
  if(this.gallery)return this.gallery;
  const tile=orbitalTile(512,512),ctx=tile.getContext('2d');
  ctx.fillStyle='#050000';ctx.fillRect(0,0,512,512);
  for(let y=0;y<512;y+=32)for(let x=0;x<512;x+=64){
   const room=Math.imul(157*x+541*y+1491,2654435761)>>>8;
   ctx.fillStyle='rgb('+(18+room%96)+',0,0)';ctx.fillRect(x+1,y+1,62,30);
   ctx.fillStyle='#8d4700';ctx.fillRect(x+1,y+27,62,1);
   for(let k=0;k<6;k++)if(room&(1<<k)){
    ctx.fillStyle=room%7?'#16ee00':'#2000be';ctx.fillRect(x+5+9*k,y+12,5,6);
   }
  }
  this.gallery=this.texture(tile);
  for(const mip of this.gallery)mip.gallery=true;
  return this.gallery;
 }
 texture(image){
  if(!image)return null;
  let levels=this.materials.get(image);if(levels)return levels;
  // The close-up resolves the individual threads and mineral grains.
  const maxSide=/\/(senet-skin|senet-garment-materials|senet-sleeve-twill|motor-rook-17|motor-kade-19|greyhaven-wet-stone|greyhaven-jamb-enamel|golden-field-materials)\.webp$/.test(image.currentSrc||'')?2048:1024;
  levels=[];const ratio=Math.min(1,maxSide/Math.max(image.width,image.height));
  let w=Math.max(1,Math.round(image.width*ratio)),h=Math.max(1,Math.round(image.height*ratio));
  let source=image;
  while(true){
   const tile=orbitalTile(w,h),ctx=tile.getContext('2d',{willReadFrequently:true});
   ctx.drawImage(source,0,0,w,h);levels.push({w,h,pixels:ctx.getImageData(0,0,w,h).data});
   if(Math.min(w,h)<=4)break;
   source=tile;w=Math.max(1,w>>1);h=Math.max(1,h>>1);
  }
  this.materials.set(image,levels);return levels;
 }
 // Reuse a single opaque room at a fixed viewpoint. Compare the live mesh and
 // decoded atlas references too, so a late texture or revised shadow redraws it.
 fixedRoom(renderer){
  const cam=renderer.cam,count=cam.fixedRoomCount;
  if(!count)return null;
  const faces=renderer.faces.slice(0,count);
  const key=[this.sx,this.sy,...cam.eye,...cam.basis.flat(),...(cam.workLamps||[]).flat()];
  for(const f of faces){
   if(!f.obj||f.rotation||!(f.mode===17||f.mode===27))return null;
   const m=f.obj.m;
   key.push(m,f.mode,...f.pos,...f.scale,...f.basis.flat(),f.deckLight,f.deckLight?.revision,
     m.uv||m.canvasTileScale?Art.image(m.surfaceAtlas||f.texture):null);
  }
  const last=this.roomFrame;
  if(last&&key.length===last.key.length&&key.every((v,i)=>v===last.key[i])){
   this.depth.set(last.depth);this.frame.data.set(last.pixels);
  }else{
   this.depth.fill(0);this.frame.data.fill(0);
   faces.sort((a,b)=>a.proj.z-b.proj.z);
   for(const face of faces)this.mesh(face,cam);
   const depth=last?.depth||new Float32Array(this.depth.length),pixels=last?.pixels||new Uint8ClampedArray(this.frame.data.length);
   depth.set(this.depth);pixels.set(this.frame.data);
   this.roomFrame={key,depth,pixels};
  }
  return new Set(faces);
 }
 draw(renderer){
  this.workLights=!!renderer.cam.workLamps;
  this.closeupDetail=renderer.cam.closeupDetail;
  this.sx=this.width/(2*renderer.lens[0]);this.sy=this.height/(2*renderer.lens[1]);
  const fixed=this.fixedRoom(renderer);
  if(!fixed){this.roomFrame=null;this.depth.fill(0);this.frame.data.fill(0)}
  // Draw nearby opaque surfaces first. The existing depth test can skip
  // hidden wall and deck pixels before their lighting and texture lookups.
  renderer.faces.sort((a,b)=>a.proj.z-b.proj.z);
  for(const obj of renderer.faces)if(obj.obj&&obj.mode!==25&&!fixed?.has(obj))this.mesh(obj,renderer.cam);
  // A pressure dome contributes a single outward reflection over its rooms.
  // Composite distant shells first and retain opaque depth for their fittings.
  for(let i=renderer.faces.length-1;i>=0;i--){
   const obj=renderer.faces[i];if(obj.mode===25)this.mesh(obj,renderer.cam);
  }
  if(renderer.cam.canyonHaze)this.canyonAir();
  this.ctx.putImageData(this.frame,0,0);
  renderer.ctx.drawImage(this.tile,0,0,renderer.canvas.width,renderer.canvas.height);
  for(const face of renderer.faces)if(face.jet)drawCanvasDriveJet(renderer,face.jet,this);
 }
 // The terrain and the foreground share depth, so the apron supports
 // disappear into the same dust as the valley rather than cutting through it.
 canyonAir(){
  const data=this.frame.data,depth=this.depth;
  const ramp=this.airRamp??=Array.from({length:1025},(_,i)=>{
   const d=i*2,far=smoothStep(clamp((d-200)/1130,0,1));
   const fog=.88*(1-Math.exp(-.00164*Math.max(0,d-12)));
   return [1-fog,255*fog*(.98-.30*far),255*fog*(.68-.21*far),255*fog*(.53-.05*far)];
  });
  for(let i=0;i<depth.length;i++){
   const z=depth[i];
   if(z<=0||z>=1/12)continue;
   const at=i*4,row=ramp[Math.min(1024,Math.round(.5/z))];
   data[at]=data[at]*row[0]+row[1];
   data[at+1]=data[at+1]*row[0]+row[2];
   data[at+2]=data[at+2]*row[0]+row[3];
  }
 }
 // A single opaque installation in the flight scene. Keep the projection
 // centred on the full viewport, but transfer only its conservative bounds.
 drawSolid(renderer,obj,light,haze,extent,offset,assembly=null,sun=null){
  const {width:w,height:h,ctx}=this;
  this.sx=w/(2*renderer.lens[0]);this.sy=h/(2*renderer.lens[1]);
  const kx=renderer.canvas.width/w,ky=renderer.canvas.height/h;
  let x=0,y=0,right=w,bottom=h;
  if(Number.isFinite(extent)){
   const cx=w*.5+this.sx*offset[0]/offset[2],cy=h*.5-this.sy*offset[1]/offset[2];
   x=Math.max(0,Math.floor(cx-extent/kx)-1);right=Math.min(w,Math.ceil(cx+extent/kx)+1);
   y=Math.max(0,Math.floor(cy-extent/ky)-1);bottom=Math.min(h,Math.ceil(cy+extent/ky)+1);
  }
  if(right<=x||bottom<=y)return;
  this.clearSolid();
  if(assembly){
   // Bound the pixels actually painted. A sphere around a long ship and
   // its fittings can cover several times the area of the silhouette.
   const area=this.painted={x:right,y:bottom,right:x,bottom:y};
   const draw=(part,key)=>{
    if(this.metalPart(part,renderer.cam,key,area))return;
    this.mesh(part,renderer.cam,key);
    const box=this.partBounds(part,renderer.cam);
    area.x=Math.min(area.x,box.x);area.y=Math.min(area.y,box.y);
    area.right=Math.max(area.right,box.right);area.bottom=Math.max(area.bottom,box.bottom);
   };
   draw(obj,light);
   for(const part of assembly)if(part!==obj)draw(part,part.basis.map((axis,i)=>V.dot(axis,sun)/part.scale[i]));
   ({x,y,right,bottom}=area);
   if(right<=x||bottom<=y)return;
  }else{
   this.painted={x:0,y,right:w,bottom};
   this.mesh(obj,renderer.cam,light);
  }
  const width=right-x,height=bottom-y;
  ctx.putImageData(this.frame,0,0,x,y,width,height);
  if(haze){
   ctx.save();ctx.globalCompositeOperation='source-atop';ctx.fillStyle=haze;
   ctx.fillRect(x,y,width,height);ctx.restore();
  }
  renderer.ctx.drawImage(this.tile,x,y,width,height,x*kx,y*ky,width*kx,height*ky);
 }
 // Reset only what the previous hull covered.
 clearSolid(){
  const area=this.painted,{width:w,depth}=this,pixels=this.frame.data;
  this.painted=null;
  if(!area||area.right<=area.x)return;
  if(area.x===0&&area.right===w){
   depth.fill(0,w*area.y,w*area.bottom);pixels.fill(0,4*w*area.y,4*w*area.bottom);return;
  }
  for(let y=area.y;y<area.bottom;y++){
   const from=y*w+area.x,to=y*w+area.right;
   depth.fill(0,from,to);pixels.fill(0,4*from,4*to);
  }
 }
 partBounds(part,camera){
  const {width:w,height:h,sx,sy}=this,relative=V.sub(part.pos,camera.eye);
  const {lo,hi}=contactTree(part.obj.m);
  let x=w,y=h,right=0,bottom=0;
  for(let i=0;i<8;i++){
   let q=relative;
   for(let k=0;k<3;k++)q=V.add(q,V.mul(part.basis[k],(i>>k&1?hi:lo)[k]*part.scale[k]));
   const depth=V.dot(q,camera.basis[2]);
   if(depth<.2)return {x:0,y:0,right:w,bottom:h};
   const px=w*.5+sx*V.dot(q,camera.basis[0])/depth,py=h*.5-sy*V.dot(q,camera.basis[1])/depth;
   x=Math.min(x,px);right=Math.max(right,px);y=Math.min(y,py);bottom=Math.max(bottom,py);
  }
  return {x:clamp(Math.floor(x)-1,0,w),y:clamp(Math.floor(y)-1,0,h),right:clamp(Math.ceil(right)+1,0,w),bottom:clamp(Math.ceil(bottom)+1,0,h)};
 }
 // Fixed shading data for one rigid painted-metal mesh. Faces run from the
 // thickest to the thinnest, so a distant ship can stop at the first one
 // narrower than a fraction of a pixel. The facing planes match the painter.
 metalFaces(mesh){
  const cache=this.metals??=new WeakMap();
  if(cache.has(mesh))return cache.get(mesh);
  const {p,n,c,e}=mesh,count=p.length/9,facing=canvasFacingNormals(mesh),repeat=.92*(mesh.materialScale||1);
  const width=new Float64Array(count);
  for(let t=0;t<count;t++){
   const i=9*t,ab=[p[i+3]-p[i],p[i+4]-p[i+1],p[i+5]-p[i+2]],ac=[p[i+6]-p[i],p[i+7]-p[i+1],p[i+8]-p[i+2]];
   const longest=Math.max(V.len(ab),V.len(ac),V.len(V.sub(ab,ac)));
   width[t]=longest?V.len(V.cross(ab,ac))/longest:0;
  }
  const order=Array.from(width.keys()).sort((a,b)=>width[b]-width[a]||a-b);
  const faces={count,order:Int32Array.from(order),width:Float32Array.from(order,t=>width[t]),
   plane:new Float64Array(4*count),p:new Float64Array(9*count),n:new Float32Array(9*count),
   uv:new Float32Array(6*count),texels:new Float32Array(count),color:new Float32Array(3*count),
   e:new Float32Array(3*count),flags:new Uint8Array(count)};
  order.forEach((t,j)=>{
   const i=9*t;
   for(let k=0;k<9;k++){faces.p[9*j+k]=p[i+k];faces.n[9*j+k]=n[i+k]}
   for(let k=0;k<3;k++){faces.color[3*j+k]=c[i+k];faces.e[3*j+k]=Math.max(0,e[3*t+k]||0)}
   const f=facing?facing.subarray(3*t,3*t+3):[n[i],n[i+1],n[i+2]];
   faces.plane.set([f[0],f[1],f[2],f[0]*p[i]+f[1]*p[i+1]+f[2]*p[i+2]],4*j);
   const vertical=Math.abs(n[i+1])>.55,side=!vertical&&Math.abs(n[i])>.55,uv=[];
   for(let v=0;v<3;v++){
    const at=i+3*v;
    uv.push((side?p[at+2]:p[at])*repeat,(vertical?p[at+2]:p[at+1])*repeat);
   }
   faces.uv.set(uv,6*j);
   faces.texels[j]=Math.abs((uv[2]-uv[0])*(uv[5]-uv[1])-(uv[4]-uv[0])*(uv[3]-uv[1]));
   const glazing=e[3*t]===-1||e[3*t]===-1.25||e[3*t]===-1.375;
   const flat=[3,6].every(k=>n[i]===n[i+k]&&n[i+1]===n[i+k+1]&&n[i+2]===n[i+k+2])&&
    faces.e[3*j]===faces.e[3*j+1]&&faces.e[3*j]===faces.e[3*j+2];
   faces.flags[j]=(!glazing&&!(e[3*t]>0)?1:0)|(flat?2:0);
  });
  cache.set(mesh,faces);return faces;
 }
 // Opaque ship plating without the room, cloth and portrait features of the
 // general path. Shading, texture and depth are the same as mesh() below.
 metalPart(obj,camera,sun,area){
  const mesh=obj.obj.m,{basis,scale}=obj;
  if(obj.mode!==0||obj.rotation||obj.deckLight||obj.cuffPlane||mesh.poseShape||mesh.skinFaces||mesh.uv||mesh.castIndex||mesh.closedSolids||
   mesh.caseFaces||mesh.choirCollar||mesh.amberStone||mesh.amberWorks||mesh.azureQuay||mesh.panelUV||mesh.swatch||mesh.boothPortrait||
   camera.workLamps||camera.studio||camera.boothLight>0||camera.enclosedWorkroom)return false;
  const relative=V.sub(obj.pos,camera.eye),[ox,oy,oz]=camera.basis.map(axis=>V.dot(axis,relative));
  const reach=obj.obj.radius*Math.max(...scale);
  if(oz-reach<.21)return false;
  const levels=this.texture(Art.image(obj.texture||'art/material-hull.webp'));
  const {count,plane,p,n,uv,texels,color,e,flags,width:thickness,order}=this.metalFaces(mesh);
  const {width:w,height:h,sx,sy,depth}=this,pixels=this.frame.data;
  const [[a0,a1,a2],[b0,b1,b2],[c0,c1,c2]]=camera.basis.map(axis=>basis.map((b,i)=>V.dot(axis,b)*scale[i]));
  const midX=w*.5,midY=h*.5,[eyeX,eyeY,eyeZ]=basis.map((axis,i)=>-V.dot(relative,axis)/scale[i]);
  const [shrinkX,shrinkY,shrinkZ]=scale.map(v=>1/v),[lx,ly,lz]=sun;
  const rig=obj.lights,rays=rig?.rays.map(ray=>({axis:basis.map((b,i)=>V.dot(b,ray.axis)/scale[i]),rgb:ray.rgb}));
  const burst=camera.blastLight,flash=burst?basis.map(axis=>V.dot(axis,V.sub(burst.pos,obj.pos))):null;
  // Skip faces with a narrow side of half a pixel or less. A small screen
  // needs a finer limit to keep the cooling fins on the guns.
  const thinnest=clamp(w/2880,.33,.5)*(oz-reach)/(Math.max(...scale)*Math.max(sx,sy));
  const lum=[0,0,0];let minX=area.x,minY=area.y,maxX=area.right,maxY=area.bottom;
  for(let t=0;t<count&&thickness[t]>=thinnest;t++){
   const f=4*t;
   if(plane[f]*eyeX+plane[f+1]*eyeY+plane[f+2]*eyeZ<plane[f+3])continue;
   const i=9*t;
   let x=p[i],y=p[i+1],z=p[i+2];
   const z0=1/(oz+c0*x+c1*y+c2*z),x0=midX+sx*(ox+a0*x+a1*y+a2*z)*z0,y0=midY-sy*(oy+b0*x+b1*y+b2*z)*z0;
   x=p[i+3];y=p[i+4];z=p[i+5];
   const z1=1/(oz+c0*x+c1*y+c2*z),x1=midX+sx*(ox+a0*x+a1*y+a2*z)*z1,y1=midY-sy*(oy+b0*x+b1*y+b2*z)*z1;
   x=p[i+6];y=p[i+7];z=p[i+8];
   const z2=1/(oz+c0*x+c1*y+c2*z),x2=midX+sx*(ox+a0*x+a1*y+a2*z)*z2,y2=midY-sy*(oy+b0*x+b1*y+b2*z)*z2;
   const top=Math.max(0,Math.ceil(Math.min(y0,y1,y2)-.5)),bottom=Math.min(h,Math.ceil(Math.max(y0,y1,y2)-.5));
   if(bottom<=top)continue;
   const left=Math.max(0,Math.ceil(Math.min(x0,x1,x2)-.5)),right=Math.min(w,Math.ceil(Math.max(x0,x1,x2)-.5));
   if(right<=left)continue;
   const dx1=x1-x0,dy1=y1-y0,dx2=x2-x0,dy2=y2-y0,det=dx1*dy2-dy1*dx2;
   if(Math.abs(det)<.0001)continue;
   if(left<minX)minX=left;if(right>maxX)maxX=right;if(top<minY)minY=top;if(bottom>maxY)maxY=bottom;
   const flat=flags[t]&2,inv=1/det;
   let red=255*color[3*t],green=255*color[3*t+1],blue=255*color[3*t+2];
   const tag=obj.finish&&mesh.wearFaces?.[order[t]],tone=tag?hullFinishTones[hullPlateTone(tag,obj.finish)]:null;
   if(tone){red*=tone[0];green*=tone[1];blue*=tone[2]}
   if(rig){
    const nx=n[i],ny=n[i+1],nz=n[i+2],glow=e[3*t];
    const length=Math.sqrt((nx*shrinkX)**2+(ny*shrinkY)**2+(nz*shrinkZ)**2)||1;
    let R=rig.ambient[0]+glow,G=rig.ambient[1]+glow,B=rig.ambient[2]+glow;
    for(const {axis,rgb} of rays){
     const k=Math.max(0,(nx*axis[0]+ny*axis[1]+nz*axis[2])/length);
     R+=k*rgb[0];G+=k*rgb[1];B+=k*rgb[2];
    }
    red*=R;green*=G;blue*=B;lum[0]=1;
   }else for(let v=0;v<(flat?1:3);v++){
    const j=i+3*v,nx=n[j],ny=n[j+1],nz=n[j+2];
    const length=Math.sqrt((nx*shrinkX)**2+(ny*shrinkY)**2+(nz*shrinkZ)**2)||1;
    lum[v]=.38+.82*Math.max(0,(nx*lx+ny*ly+nz*lz)/length)+e[3*t+v];
   }
   if(flash){
    const k=blastOnTriangle(flash,burst.reach,p,i,scale,n[i],n[i+1],n[i+2]);
    red*=1+2.3*k;green*=1+.91*k;blue*=1+.23*k;
   }
   const dzX=((z1-z0)*dy2-(z2-z0)*dy1)*inv,dzY=(dx1*(z2-z0)-dx2*(z1-z0))*inv;
   const even=!!(flat||rig),shade=lum[0];let l0=0,dlX=0,dlY=0;
   if(!even){
    l0=lum[0]*z0;const l1=lum[1]*z1-l0,l2=lum[2]*z2-l0;
    dlX=(l1*dy2-l2*dy1)*inv;dlY=(dx1*l2-dx2*l1)*inv;
   }
   let map=null,u0=0,v0=0,duX=0,duY=0,dvX=0,dvY=0;
   if(levels&&flags[t]&1){
    const first=levels[0],size=texels[t]*first.w*first.h;
    map=levels[Math.min(levels.length-1,Math.max(0,Math.round(.5*Math.log2(Math.max(1,size/Math.abs(det))))))];
    const q=6*t;u0=uv[q]*z0;v0=uv[q+1]*z0;
    const u1=uv[q+2]*z1-u0,v1=uv[q+3]*z1-v0,u2=uv[q+4]*z2-u0,v2=uv[q+5]*z2-v0;
    duX=(u1*dy2-u2*dy1)*inv;duY=(dx1*u2-dx2*u1)*inv;dvX=(v1*dy2-v2*dy1)*inv;dvY=(dx1*v2-dx2*v1)*inv;
   }
   // Wrap whole texels with a mask. The offset keeps them positive.
   const grain=map?.pixels,mapW=map?.w,mapH=map?.h,masked=!!map&&!(mapW&mapW-1)&&!(mapH&mapH-1);
   // One span between the long edge and the two short ones.
   let ax=x0,ay=y0,bx=x1,by=y1,cx=x2,cy=y2,swap;
   if(ay>by){swap=ax;ax=bx;bx=swap;swap=ay;ay=by;by=swap}
   if(by>cy){swap=bx;bx=cx;cx=swap;swap=by;by=cy;cy=swap}
   if(ay>by){swap=ax;ax=bx;bx=swap;swap=ay;ay=by;by=swap}
   const slope=(cx-ax)/(cy-ay),upper=by!==ay?(bx-ax)/(by-ay):0,lower=cy!==by?(cx-bx)/(cy-by):0;
   for(let line=top;line<bottom;line++){
    const at=line+.5,edge=ax+(at-ay)*slope,other=at<by?ax+(at-ay)*upper:bx+(at-by)*lower;
    const from=Math.max(0,Math.ceil((edge<other?edge:other)-.5)),to=Math.min(w,Math.ceil((edge<other?other:edge)-.5));
    if(to<=from)continue;
    const row=at-y0,col=from+.5-x0;
    let near=z0+row*dzY+col*dzX,l=l0+row*dlY+col*dlX,u=u0+row*duY+col*duX,v=v0+row*dvY+col*dvX;
    for(let idx=line*w+from,end=line*w+to;idx<end;idx++,near+=dzX,l+=dlX,u+=duX,v+=dvX){
     if(near<=depth[idx])continue;
     depth[idx]=near;
     const far=1/near,k=idx*4;let value=even?shade:l*far;
     if(map){
      const tu=u*far,tv=v*far;
      const texel=masked?((tv+512)*mapH&mapH-1)*mapW+((tu+512)*mapW&mapW-1):
       Math.floor((tv-Math.floor(tv))*mapH)*mapW+Math.floor((tu-Math.floor(tu))*mapW);
      value*=.52+grain[texel*4]*(1.12/255);
     }
     pixels[k]=red*value;pixels[k+1]=green*value;pixels[k+2]=blue*value;pixels[k+3]=255;
    }
   }
  }
  area.x=minX;area.y=minY;area.right=maxX;area.bottom=maxY;
  return true;
 }
 // The browser submits one indexed surface per actor. The software
 // scan converter expects face corners in order and a flat base tint.
 castCorners(actor){
  const {castIndex,p,n,c}=actor,count=castIndex.length;
  const m=actor.expanded??={p:new Float32Array(3*count),n:new Float32Array(3*count),
   c:new Float32Array(3*count),e:new Float32Array(count),openCloth:true};
  if(m.revision===actor.castRevision)return m;
  if(actor.uv&&!m.paint)m.paint=new Float32Array(3*count);
  for(let i=0,j=0;i<count;i++,j+=3){
   const a=castIndex[i]*3;
   m.p[j]=p[a];m.p[j+1]=p[a+1];m.p[j+2]=p[a+2];
   m.n[j]=n[a];m.n[j+1]=n[a+1];m.n[j+2]=n[a+2];
   m.c[j]=c[a];m.c[j+1]=c[a+1];m.c[j+2]=c[a+2];
   if(!m.revision){
    if(m.paint){
     const k=castIndex[i];
     m.paint[j]=actor.uv[2*k];m.paint[j+1]=actor.uv[2*k+1];m.paint[j+2]=-actor.e[k];
    }
   }
  }
  m.revision=actor.castRevision;
  this.blocks.delete(m);
  return m;
 }
 mesh(obj,camera,sun=null){
  const mesh=obj.obj.m.castIndex?this.castCorners(obj.obj.m):obj.obj.m,{c,e,uv,surfaceAtlas}=mesh,{basis,scale,mode}=obj;
  const crossed=!!mesh.skinFaces&&!mesh.poseShape;
  const grip=!!(mesh.skinFaces&&mesh.poseShape);
  const closure=grip?smoothStep(clamp(((obj.jaw||0)-.55)/.45,0,1)):0;
  this.castDetail=mesh.paint?this.texture(Art.image(obj.obj.m.surfaceAtlas)):null;
  this.eyes=obj.eyes;this.fittedEyes=!!mesh.speechShape;
  this.boothPortrait=camera.boothLight>0?mesh.boothPortrait:0;
  let shape=mesh;
  if(obj.rotation||mesh.poseShape){
   if(!this.joints.has(mesh))this.joints.set(mesh,new DeckJointSkin(mesh));
   shape=this.joints.get(mesh).pose(obj.rotation||[0,0,0,1],obj.jaw,obj.performance);
  }
  if(obj.cuffPlane){
   const cache=this.cuffs??=new WeakMap();
   shape=deckCuffContact(shape,obj.cuffPlane,obj.cuffEdge,cache.get(mesh));
   cache.set(mesh,shape);
  }
  const {p,n}=shape;
  const relative=V.sub(obj.pos,camera.eye),off=camera.basis.map(axis=>V.dot(axis,relative));
  const matrix=camera.basis.map(axis=>basis.map((b,i)=>V.dot(axis,b)*scale[i]));
  const key=sun||basis.map((axis,i)=>V.dot(axis,[-.49,.73,-.47])/scale[i]);
  // Opaque flight assemblies may carry the same directional light samples
  // as the ordinary Canvas hull pass. Transform them once per fitting.
  const rig=sun&&obj.lights;
  const rays=rig&&rig.rays.map(ray=>({axis:basis.map((b,i)=>V.dot(b,ray.axis)/scale[i]),rgb:ray.rgb}));
  const plate=rig&&[0,0,0];
  const fill=basis.map((axis,i)=>V.dot(axis,[.75,.24,.61])/scale[i]);
  const sky=basis.map((axis,i)=>axis[1]/scale[i]);
  const burst=camera.blastLight,flashLocal=burst&&mode===0?basis.map(axis=>V.dot(axis,V.sub(burst.pos,obj.pos))):null;
  const lamps=(obj.workLamps||camera.workLamps)?.map(point=>[...basis.map(axis=>V.dot(V.sub(point,obj.pos),axis)),point[3]??1]);
  // The cloth carries its cutting pattern in the bind pose. Supply
  // three extra interpolants only on these meshes, including at clips.
  const swatch=camera.studio&&mesh.swatch;
  this.studioEyes=swatch==='face'&&(mesh.studioEye||true);
  const panels=swatch?this.texture('rook-fit-'+swatch):(mesh.panelUV||mesh.boothPortrait)&&camera.boothLight>0?this.texture(Art.image('art/hearth-bar.webp')):null;
  const fit=panels&&(mesh.panelUV||canvasBoothPortrait(mesh));
  // Fade the painted highlights as the head turns away from the
  // registered portrait, retaining the local swatch and lamp response.
  let hairLight=.91;
  if(panels&&mesh.boothPortrait&&!camera.studio){
    const axis=mesh.boothPortrait===1?[.795,.318,.516]:[-.613,.384,.693];
    const view=basis.map(b=>-V.dot(b,relative));
    const alignment=V.dot(view,axis)/(Math.hypot(...view)||1);
    hairLight*=smoothStep(clamp((alignment-.64)/.345,0,1));
  }
  const frustum=panels||this.castDetail?(this.panelVertices??=Array.from({length:3},()=>new Float64Array(12))):this.vertices;
  const invScale=scale.map(v=>1/v),near=.15;
  const material=(uv||mesh.azureQuay)?this.texture(Art.image(surfaceAtlas||obj.texture)):null;
  const fixture=mode===27&&camera.pressReading!=null;
  const city=mode===8&&mesh.choirCity;
  const district=city||mode===20&&(mesh.choirCrystal||mesh.choirPlatform);
  const plated=mesh.canvasTileScale&&(mode===17?mesh.surfaceAtlas:district?obj.texture:null);
  const cloth=mode===11,metal=mode===0||mode===5||mode===7||mode===9||!!plated||fixture;
  const detail=cloth||metal||mode===12?this.texture(Art.image(fixture?'art/hearth-motor-pool-metals.webp':cloth?obj.texture:plated||obj.texture||'art/material-hull.webp')):null;
  const [rx,ry,rz]=matrix,actor=mode===11||mode===24;
  const glass=mode===25;
  const enamel=mode===0&&mesh.caseFaces?caseEnamel():null;
  const collar=mesh.choirCollar&&obj.signal;
  const phase=collar?2*collar[0]:0;
  const localEye=mesh.closedSolids||collar||glass||actor&&lamps?.[2]?.[3]>0?basis.map((axis,i)=>-V.dot(axis,relative)/scale[i]):null;
  const planes=p.length>=deckBlockSize?deckClipPlanes(matrix,off,this.width/(2*this.sx),this.height/(2*this.sy),near):null;
  let blocks=null;
  if(planes&&!mesh.poseShape&&!obj.cuffPlane){
   if(!this.blocks.has(mesh))this.blocks.set(mesh,deckBlockBounds(mesh.p,!!obj.rotation,mesh.shoulderSleeve));
   blocks=this.blocks.get(mesh);
  }
  for(let i=0;i<p.length;i+=9){
   if(blocks&&i%deckBlockSize===0&&outsideDeckView(blocks[i/deckBlockSize],planes)){
    i+=deckBlockSize-9;continue;
   }
   // Cull the back wall of each solid tile before shading the floor
   // visible above it. Open fabric, glass and interior shells stay two-sided.
   // A smoothed vertex normal can point behind the ear or lip even
   // when the triangle covers visible skin. Let the depth buffer resolve
   // those folds as it does in WebGL. Retain culling for the hair locks.
   if(localEye&&!obj.cuffPlane&&!mesh.openCloth&&mesh.boothSurface!=='skin'&&(mesh.counterPortrait?e[i/3]===-5.5:!mesh.boothPortrait||e[i/3]===-10)&&
      n[i]*(localEye[0]-p[i])+n[i+1]*(localEye[1]-p[i+1])+n[i+2]*(localEye[2]-p[i+2])<0)continue;
   let behind=0;
   for(let v=0;v<3;v++){
    const j=i+v*3,x=p[j],y=p[j+1],z=p[j+2],q=frustum[v];
    q[0]=off[0]+rx[0]*x+rx[1]*y+rx[2]*z;
    q[1]=off[1]+ry[0]*x+ry[1]*y+ry[2]*z;
    q[2]=off[2]+rz[0]*x+rz[1]*y+rz[2]*z;
    if(q[2]<near)behind++;
   }
   if(behind===3)continue;
   if(!behind){
    // Hair, garment seams and distant rivets often fall between two sample
    // centres. Use the scan converter's exact half-open coverage before
    // evaluating either work lamp. A subpixel edge crossing a sample survives.
    const [a,b,c]=frustum,za=1/a[2],zb=1/b[2],zc=1/c[2];
    const offsetY=this.height*.5-.5;
    const ay=Math.ceil(offsetY-this.sy*a[1]*za),by=Math.ceil(offsetY-this.sy*b[1]*zb),cy=Math.ceil(offsetY-this.sy*c[1]*zc);
    if(Math.max(ay,by,cy)<=Math.max(0,Math.min(ay,by,cy))||Math.min(ay,by,cy)>=this.height)continue;
    const offsetX=this.width*.5-.5;
    const ax=Math.ceil(offsetX+this.sx*a[0]*za),bx=Math.ceil(offsetX+this.sx*b[0]*zb),cx=Math.ceil(offsetX+this.sx*c[0]*zc);
    if(Math.max(ax,bx,cx)<=Math.max(0,Math.min(ax,bx,cx))||Math.min(ax,bx,cx)>=this.width)continue;
    if(actor&&!deckSpanVisible(this,a,b,c))continue;
   }
   const finish=mesh.azureQuay?e[i/3]:0;
   const quay=finish===1&&n[i+1]>.6&&Math.abs(p[i+1]-12)<.05?6:
    finish===1||finish===2||finish===5?finish:0;
   const mapped=!!quay||uv?.[2*i/3]>=0;
   const iris=mesh.counterPortrait&&boothEyeUV(uv,2*i/3)?3:
     mesh.boothPortrait&&camera.boothLight>0&&boothEyeUV(uv,2*i/3)?mesh.boothPortrait:0;
   let floor=mode===5&&Math.max(p[i+1],p[i+4],p[i+7])<.07?obj.deckLight:null;
   if(obj.deckLight?.world&&(mode===0||mode===17&&Math.abs(p[i+1]-.9785)<.003))floor=obj.deckLight;
   if(mode===27&&obj.deckLight&&n[i+1]>.35&&Math.abs(p[i+1]-(obj.deckLight.planeY??.820))<.0045)floor=obj.deckLight;
   if(mode===26&&obj.deckLight&&n[i+1]>.35){
     const height=p[i+1]+2.2;
     if(height>.49&&height<.526||height>.778&&height<.782||height>1.078&&height<1.084)floor=obj.deckLight;
   }
   const glazing=mode===0&&(e[i/3]===-1||e[i/3]===-1.25||e[i/3]===-1.375);
   const pod=enamel&&mesh.caseFaces[i/9];
   const rooms=city&&e[i/3]<0;
   const grain=rooms?this.cityFacade():!mapped&&!glazing&&e[i/3]<=0&&(metal||mode===12||cloth&&e[i/3]<0)?pod?enamel:detail:null;
   // Project in local coordinates so the plate and twill grain follow moving parts.
   const vertical=Math.abs(n[i+1])>.55,side=!vertical&&Math.abs(n[i])>.55;
   const repeat=rooms?1/480:fixture?4.2:plated?mesh.canvasTileScale:(cloth?2.4:mode===12?1.34:mode===5?.13:mode===9?.043:.92)*(mesh.materialScale||1);
   const gloss=actor&&e[i/3]<-7.9&&lamps?.[2]?.[3]>0
    ? mesh.faceFit&&uv?.[2*i/3]>.819&&uv?.[2*i/3+1]>.51&&uv?.[2*i/3+1]<.70?128:e[i/3]<-9.5?56:e[i/3]<-8.5?40:24 : 0;
   for(let v=0;v<3;v++){
    const j=i+v*3,x=p[j],y=p[j+1],z=p[j+2],q=frustum[v],k=j/3;
    q[3]=grain?(side?z:x)*repeat:uv?.[2*k]??-1;
    q[4]=grain?(vertical?z:y)*repeat:uv?.[2*k+1]??0;
    if(iris){q[3]=x;q[4]=y}
    if(panels){
     q[9]=fit[j];q[10]=fit[j+1];
     q[11]=swatch?fit[j+2]:camera.boothLight*(e[k]===-14?1:fit[j+2]*(e[k]===-10?hairLight:.82));
    }
    if(pod){
     q[3]=1.77*(side?z:x)+(obj.finish?.[0]||0)/127;
     q[4]=1.77*(vertical?z:y)+(obj.finish?.[1]||0)/127;
    }
    const nx=n[j],ny=n[j+1],nz=n[j+2];
    const norm=1/(Math.sqrt((nx*invScale[0])**2+(ny*invScale[1])**2+(nz*invScale[2])**2)||1);
    const diffuse=Math.max(0,(nx*key[0]+ny*key[1]+nz*key[2])*norm);
    const bounce=Math.max(0,(nx*fill[0]+ny*fill[1]+nz*fill[2])*norm);
    const ambient=.47+.08*(nx*sky[0]+ny*sky[1]+nz*sky[2])*norm;
    q[5]=(sun ? .38+.82*diffuse : ambient+diffuse*(actor?.58:.65)+bounce*.24)+Math.max(0,e[k]||0);
    if(glazing&&localEye){
     const vx=localEye[0]-x,vy=localEye[1]-y,vz=localEye[2]-z;
     const facing=clamp((nx*vx+ny*vy+nz*vz)/(Math.sqrt(vx*vx+vy*vy+vz*vz)||1),0,1);
     q[5]+=.20+.70*(1-facing)**3;
    }
    if(collar){
     // Follow the same three travelling crests as the world-space glow
     // sprites and the hardware shader. Only the lamps need the wave.
     if(e[k]>0){
      const wave=.5+.5*Math.cos(3*Math.atan2(y,x)-phase);
      q[5]+=.24+1.55*wave**3+1.8*collar[1];
     }else{
      const vx=localEye[0]-x,vy=localEye[1]-y,vz=localEye[2]-z;
      const facing=clamp((nx*vx+ny*vy+nz*vz)/(Math.sqrt(vx*vx+vy*vy+vz*vz)||1),0,1);
      q[5]+=.13+.18*bounce+.35*(1-facing)**3;
     }
    }
    // The mine faces away from the system sun. Give its terraces the
    // same raking light from above as the hardware pass.
    if(mesh.amberStone||mesh.amberWorks){
     const key=Math.max(0,.61*nx+.77*ny-.18*nz);
     q[5]+=.11+.55*key*key;
    }
    if(mode===38){
     // The viewing lamp travels with the notebook camera.
     const u=(nx*rx[0]+ny*rx[1]+nz*rx[2])*norm;
     const v=(nx*ry[0]+ny*ry[1]+nz*ry[2])*norm;
     const w=-(nx*rz[0]+ny*rz[1]+nz*rz[2])*norm;
     const level=.64+.43*Math.max(0,.44*w+.68*v-.58*u)+.10*v;
     const inside=nx*x+nz*z<-.2||y<-.8&&ny>.5;
     q[5]=level*(inside?.35+.65*clamp((y+.86)/1.78,0,1):1)+.28*Math.max(0,.82*w+.45*v-.35*u)**36;
    }
    if(lamps){
     q[5]*=.76;q[8]=0;
     // Large rooms ask for the same lamp falloff on the people and the walls.
     // A room behind glass names the outside mesh that needs it instead.
     const near=camera.roomLamps===true?actor:mesh===camera.roomLamps;
     for(const lamp of lamps){
      const lx=lamp[0]-x*scale[0],ly=lamp[1]-y*scale[1],lz=lamp[2]-z*scale[2],d2=lx*lx+ly*ly+lz*lz;
      const cosine=(lx*nx*invScale[0]+ly*ny*invScale[1]+lz*nz*invScale[2])*norm/Math.sqrt(d2||1);
      q[8]+=(Math.max(0,cosine)+(near&&actor?.30:0))*1.5*lamp[3]/(1+(mode===27||near?.55:.030)*d2);
     }
     if(near&&!actor&&camera.boothLight){q[5]*=.72;q[8]*=.38}
    }
    const combed=mesh.boothPortrait===1&&e[k]===-10&&q[3]>.82&&q[4]>.914;
    if(gloss){
     const lamp=lamps[2],vx=(localEye[0]-x)*scale[0],vy=(localEye[1]-y)*scale[1],vz=(localEye[2]-z)*scale[2];
     const lx=lamp[0]-x*scale[0],ly=lamp[1]-y*scale[1],lz=lamp[2]-z*scale[2];
     const v=1/(Math.sqrt(vx*vx+vy*vy+vz*vz)||1),l=1/(Math.sqrt(lx*lx+ly*ly+lz*lz)||1);
     const hx=vx*v+lx*l,hy=vy*v+ly*l,hz=vz*v+lz*l;
     const length=Math.sqrt(hx*hx+hy*hy+hz*hz)||1;
     q[6]=clamp(norm*(nx*invScale[0]*hx+ny*invScale[1]*hy+nz*invScale[2]*hz)/length,0,1);
     if(combed){
       // A cylinder reflects across its fibres, even on the flat side.
       const along=((2*c[j]-1)*hx+(2*c[j+1]-1)*hy+(2*c[j+2]-1)*hz)/length;
       q[6]=Math.sqrt(Math.max(0,1-along*along))*(.965+.025*q[6]);
     }
    }
    if(actor&&camera.enclosedWorkroom){
     q[5]*=.74;q[8]*=.48;
     if(mesh.counterPortrait){
       if(e[k]===-5.5){q[5]=.34+.59*q[5];q[8]*=.30}
       else if(e[k]===-7){
         // The first vertex supplies the base tint. Interpolate the
         // falloff along the tongue and teeth to avoid a flat triangle.
         const light=.39+.47*smoothStep(clamp((z-.079)/.029,0,1));
         q[5]=light*c[j]/Math.max(.001,c[i]);q[8]=0;
       }else if(q[3]>.819&&q[4]>.70&&q[4]<.90){
         q[5]*=.32;q[8]*=.08;
       }
     }
     if(e[k]===-15&&panels){
       q[8]*=.45;q[5]+=.21;q[6]*=.93;
       const towardSky=(nx*sky[0]+ny*sky[1]+nz*sky[2])*norm;
       q[5]+=.20*towardSky;
       // A broad reflection rolls over the dorsal tendons. The
       // facing term darkens the valleys as the knuckles turn over.
       if(mesh.skinFaces&&localEye){
         const vx=localEye[0]-x,vy=localEye[1]-y,vz=localEye[2]-z;
         const toward=(vx*nx+vy*ny+vz*nz)/(Math.sqrt(vx*vx+vy*vy+vz*vz)||1);
         const highlight=Math.max(0,.71*toward+.69*towardSky)**8;
         const groove=smoothStep(clamp((.53-toward)/.50,0,1));
         const nail=c[j+1],edge=c[j+2];
         q[5]+=(.32+.26*nail)*highlight-.25*groove;
         q[5]+=.17*nail+.12*edge;
         q[5]=Math.max(.18,q[5]);
       }
       if(grip){
         const shade=1+closure*(c[j]-1);
         q[5]=(.40+.67*q[5])*shade;q[8]*=shade;q[6]*=shade;
       }
       if(crossed){
         const h=obj.pos[1]+basis[0][1]*x*scale[0]+basis[1][1]*y*scale[1]+basis[2][1]*z*scale[2]-.780;
         const cuff=.64+.36*smoothStep(clamp((z+.004)/.057,0,1));
         const shade=c[j]*(.5+.5*c[j])*cuff*(.61+.39*smoothStep(clamp(h/.022,0,1)));
         q[5]=(.48+.47*q[5])*shade;
         q[8]*=shade;q[6]*=shade;
       }
     }
     if(mesh.boothArm&&e[k]===-15&&panels){
       const angle=Math.atan2(z+.004,x+.00001);
       const lip=-.071+.007*(Math.sin(2*angle-.7)+.34*Math.sin(5*angle+.5))+.005*Math.cos(angle+.167);
       const shade=(.44+.56*smoothStep(clamp((lip-y+.004)/.039,0,1)))*(1-.26*smoothStep(clamp((-.218-y)/.014,0,1)));
       q[5]=(.78+.30*q[5])*shade;q[8]*=shade;
     }
     if(e[k]===-14&&panels){
       // The painting already contains the resting chin shadow.
       const shade=obj.jawLine?boothJawLight(obj.jawLine,x,y,z)/Math.max(.60,fit[j+2]):1;
       q[5]=(.78+.30*q[5])*shade;q[8]*=shade;
     }
     if(mesh.boothPortrait&&camera.boothLight>0){
       // A little table spill reaches the shaded side of both faces.
       // Keep the nape and fringe from sparkling at grazing angles.
       if(e[k]===-10){
         q[6]*=combed?.96:.91;
         q[8]=Math.min(q[8],.29);
       }
       else if(e[k]===-7.5){q[5]=.86*c[j]/c[i];q[8]=0}
       else if(e[k]===-7){
        // Limit the bounce to the visible front of the dental arch.
        const reach=smoothStep(clamp((z-.086)/.025,0,1));
        // The software path stores one tint per triangle. Recover
        // per-vertex lip occlusion before interpolating illumination.
        q[5]=(.40+.44*reach)*(.78+.22*Math.abs(nz))*c[j]/Math.max(.001,c[i]);
        q[8]*=.16*reach;
       }else{
         q[5]+=.30*camera.boothLight;
         // The upper lash roots run across the same UV arc on both
         // characters. The strip must close with the upper lid.
         if(q[3]>.418&&q[3]<.470&&z>.080){
           const along=Math.abs(q[4]-.5)-.050;
           const lash=.445+28*along*along;
           const edge=1-smoothStep(clamp((Math.abs(along)-.010)/.010,0,1));
           let shade=1-.51*edge*(1-smoothStep(clamp((Math.abs(q[3]-lash)-.00055)/.0036,0,1)));
           if(mesh.boothPortrait===2){
             // The fold sits above the rolling lid. The narrow ridge just
             // below catches the window when the lid follows the wrist.
             const t=q[3]-lash;
             const fold=1-smoothStep(clamp(Math.abs(t+.016)/.005,0,1));
             const ridge=1-smoothStep(clamp(Math.abs(t+.007)/.005,0,1));
             shade*=1+edge*(.21*ridge-.33*fold);
           }
           // At oblique angles the pendant cannot light the inside
           // wall of the socket as strongly as the outer lid.
           const socket=edge*smoothStep(clamp((.65-nz)/.55,0,1))*smoothStep(clamp((q[3]-.431)/.009,0,1));
           q[5]*=shade*(1-.63*socket);q[8]*=shade*(1-.96*socket);q[6]*=shade*(1-socket);
         }
         if(!camera.studio&&mesh.boothPortrait===1&&x<.024&&z>.03){
           // The bridge screens the far eye from the tabletop pendant.
           const bridge=smoothStep(clamp((.024-x)/.028,0,1))*smoothStep(clamp((z-.03)/.061,0,1))
             *smoothStep(clamp((y-.080)/.043,0,1))*smoothStep(clamp((.198-y)/.038,0,1));
           q[8]*=1-.84*bridge;
         }
         if(!camera.studio&&mesh.boothPortrait===1&&x<-.053){
           const shadow=smoothStep(clamp((-x-.053)/.044,0,1))*smoothStep(clamp((y-.081)/.093,0,1));
           q[5]*=1-.39*shadow;q[8]*=1-.90*shadow;
         }
         if(mesh.boothPortrait===2&&localEye&&z>.053&&x>.012&&e[k]>-6.5&&!iris){
           // The window grazes the far cheek. Keep that narrow rim on
           // the silhouette as she turns and shield the recessed lip.
           const vx=localEye[0]-x,vy=localEye[1]-y,vz=localEye[2]-z;
           const view=(vx*nx+vy*ny+vz*nz)/(Math.sqrt(vx*vx+vy*vy+vz*vz)||1);
           const cheek=smoothStep(clamp((x-.029)/.024,0,1))*smoothStep(clamp((.176-y)/.034,0,1))*
             smoothStep(clamp((y-.033)/.029,0,1));
           const edge=1-smoothStep(clamp(Math.abs(view)/.41,0,1));
           const shelter=smoothStep(clamp((.124-y)/.039,0,1));
           q[8]*=1-.86*shelter*smoothStep(clamp((x-.012)/.011,0,1))*smoothStep(clamp((z-.053)/.026,0,1));
           q[8]+=.93*edge*cheek;
         }
         if(mesh.boothPortrait===2&&x>0){
           const side=smoothStep(clamp((x-.020)/.056,0,1))*smoothStep(clamp((.177-y)/.046,0,1));
           q[8]*=1-.57*side;
         }
         if(mesh.boothPortrait===2&&x>0&&z>.070){
           // Soften the side light beside the bridge and under the brow.
           const recess=smoothStep(clamp(x/.027,0,1))*smoothStep(clamp((y-.090)/.031,0,1))*
             smoothStep(clamp((.184-y)/.028,0,1));
           q[8]*=1-.55*recess;
         }
         // Between the nose and chin the upper lip catches diffuse
         // table light. The lower one stays shaded under the incisors.
         if(e[k]>-6.5&&q[3]>.819&&q[4]>.70&&q[4]<.90){
           // The inside of the cheeks is sheltered by the dental arch.
           q[5]*=.37;q[8]*=.06;
         }
         if(mesh.boothPortrait===2&&z>.08){
           // Soften the line under the far brow, away from the lamp.
           const far=smoothStep(clamp((x-.012)/.017,0,1));
           const brow=1-smoothStep(clamp((Math.abs(q[3]-.422)-.007)/.012,0,1));
           q[8]*=1-.65*far*brow;
           const corner=smoothStep(clamp((Math.abs(x)-.015)/.012,0,1))*
             (1-smoothStep(clamp((Math.abs(q[3]-.614)-.011)/.014,0,1)))*
             (1-smoothStep(clamp((Math.abs(q[4]-.50)-.036)/.018,0,1)));
           q[8]*=1-.94*corner;q[6]*=1-.81*corner;
         }
         if(mesh.boothPortrait===1&&z>.088&&Math.abs(q[4]-.50)<.05){
           const t=q[3]-.614;
           const lip=smoothStep(clamp((.048-Math.abs(q[4]-.50))/.019,0,1))*
             smoothStep(clamp((.038-Math.abs(t))/.015,0,1));
           const ridge=smoothStep(clamp((-t-.004)/.015,0,1));
           const under=1-smoothStep(clamp(Math.abs(t-.010)/.013,0,1));
           q[5]+=(.28*ridge-.11*under)*lip;
           q[8]*=1-(.68+.29*under)*lip;
         }
       }
     }
    }
    if(swatch){
     // The neutral studio uses large diffuse sources, with no amber
     // pendant at the temple. Preserve relief under the flat fill.
     q[5]=.19+.89*q[5];
     q[8]*=.70;
     if(gloss)q[6]*=.987;
     if(k>=mesh.fineLocks){q[5]+=.29;q[8]+=.18}
    }
    if(mode===27){
     q[5]=.27+.15*Math.max(0,bounce)+Math.max(0,e[k])*1.45;
     if(mesh.fieldTable){
      q[5]+=.16;
      if(y>1.265&&y<1.805&&x>.524&&x<1.236&&z>.394&&z<.422)q[8]*=.32;
     }
     if(camera.tinPose&&mesh.tinPart){
      const sheet=mesh.tinPart==='receipt',bench=mesh.tinPart==='bench'&&y<.878;
      const side=(nx*rx[0]+ny*rx[1]+nz*rx[2])*norm;
      const glint=Math.max(0,1-4.6*Math.abs(Math.abs(side)-.42));
      q[5]=sheet?.79:q[5]*(bench?.76:.82)+(bench?0:.53*glint**3);
      q[8]*=sheet?.12:bench?.47:.62;
     }
     if(fixture&&!mapped&&e[k]<=0){
      // The fixed inspection lens sees the strip light on the shoulders
      // of the shafts. Keep that reflection in camera space as they turn.
      const side=(nx*rx[0]+ny*rx[1]+nz*rx[2])*norm;
      const rim=Math.max(0,1-4.6*Math.abs(Math.abs(side)-.46));
      q[5]=q[5]*.74+.44*rim**3;
      q[8]*=.64;
     }
     if(camera.wetYardTime!=null){
      const X=obj.pos[0]+basis[0][0]*x*scale[0]+basis[1][0]*y*scale[1]+basis[2][0]*z*scale[2];
      const Z=obj.pos[2]+basis[0][2]*x*scale[0]+basis[1][2]*y*scale[1]+basis[2][2]*z*scale[2];
      const outside=smoothStep(clamp(Math.max(-3.98-X,-2.55-Z)/.27,0,1));
      q[5]+=outside*(.38+.25*Math.max(ny,0));q[8]*=1-outside;
     }
    }
    if(mode===27&&mesh.azureQuay){
     q[5]=finish===4?1.5:.59+.63*Math.max(0,-.69*nx+.71*ny-.28*nz);
     q[8]=0;
     if(quay){
      // Half-scale UVs let the rasterizer choose the same mip
      // level as the WebGL tile. Reconstruct metres for the wake.
      const meters=quay===5?76:quay===6?70:quay===1?28:12;
      q[3]=(side?z:x)/meters;q[4]=(vertical?z:-y)/meters;
      if(quay===5)q[5]=1.08;
     }
    }
    if(mode===27&&mesh.chartDesk){
     const metal=e[k]>=2&&e[k]<=4;
     // The instrument and camera share a uniform millimetre scale.
     // Use unit directions for both the window and the pendant.
     const side=(nx*rx[0]+ny*rx[1]+nz*rx[2])*invScale[0];
     const lamp=Math.max(0,.23*nx+.68*ny+.69*nz);
     const stripe=Math.max(0,1-2.3*Math.abs(Math.abs(side)-.41));
     q[5]=e[k]===7?1.21:metal?.30+.72*lamp+.93*stripe**4:.52+.43*Math.max(0,ny)+.08*side;
     q[8]=0;
    }
    if(mode===30||mode===9&&mapped&&e[k]===-4){q[5]=1;q[8]=0}
    if(mode===26){
     // The software path shades the same six fixed pendants at vertices.
     // Daylight enters from the window along the positive X wall.
     q[5]=.38+.15*clamp((x+5)*.10,0,1)*(.6+.4*Math.max(0,nx))+Math.max(0,e[k])*1.15;
     q[8]=0;
     for(const lz of [-4.03,-.22,4.06])for(const lx of [-1.34,3]){
      const dx=lx-x,dy=.84-y,dz=lz-z,d2=dx*dx+dy*dy+dz*dz;
      const light=Math.max(0,(nx*dx+ny*dy+nz*dz)/Math.sqrt(d2||1));
      q[8]+=(.045+.40*light)/(1+.46*d2);
     }
     // The live scenes dim the pendants, as the hardware path does.
     if(camera.boothLight){
      q[5]*=.78;q[8]*=.42;
      if(e[k]===-7||e[k]===-10)q[5]=1.02;
     }
     if(e[k]===-4||e[k]===-5){
      const ex=localEye[0]-x,ey=localEye[1]-y,ez=localEye[2]-z,length=Math.hypot(ex,ey,ez)||1;
      const nd=2*(nx*ex+ny*ey+nz*ez)/length,ry=ny*nd-ey/length,rx=nx*nd-ex/length,rz=nz*nd-ez/length;
      q[8]+=.42*Math.max(0,1-Math.abs(ry-.35))**9;
      if(rx>.025){
       const s=(4.82-x)/rx,windowY=y+s*ry,windowZ=z+s*rz,bay=((windowZ+6.99)%7+7)%7-3.5;
       if(windowY>-1.34&&windowY<1.20&&Math.abs(windowZ)<6.94&&Math.abs(bay)<3.06&&Math.abs(bay)>.038)q[5]+=camera.boothLight?.07:.48;
      }
     }
    }
    // These indexed actors use sampled vertex colours instead of UVs.
    // Carry RGB in the otherwise unused texel and floor coordinates,
    // including the corners created by near-plane clipping.
    if(obj.obj.m.castIndex){
     q[3]=c[j];q[4]=c[j+1];q[6]=c[j+2];q[7]=0;
     // Offline light passes already include the bench lamps and sky.
     if(obj.obj.m.castLit){q[5]=1;q[8]=0}
     else q[8]*=.66;
     if(this.castDetail){q[9]=mesh.paint[j];q[10]=mesh.paint[j+1];q[11]=mesh.paint[j+2]}
    }
    if(actor&&camera.lateLamp){
     // One low table lamp lights the people, as in the hardware path.
     const [lx,ly,lz]=[0,1,2].map(a=>lamps[2][a]-[x,y,z][a]*scale[a]),d2=lx*lx+ly*ly+lz*lz;
     const lit=Math.max(0,(lx*nx*invScale[0]+ly*ny*invScale[1]+lz*nz*invScale[2])*norm/Math.sqrt(d2||1)+.34)/1.34;
     const reach=lit*lamps[2][3]/(.42+2.2*d2);
     q[5]=.19+.22*reach;q[8]=.70*reach;
    }
    if(floor?.world){
     q[6]=(obj.pos[0]-floor.x0+basis[0][0]*x+basis[2][0]*z)*floor.density;
     q[7]=(obj.pos[2]-floor.z0+basis[0][2]*x+basis[2][2]*z)*floor.density;
    }else if(floor){q[6]=(x-floor.x0)*floor.density;q[7]=(z-floor.z0)*floor.density}
   }
   const levels=mapped?material:grain;
   const wetWalk=mode===27&&!!floor?.lamps&&camera.wetYardTime!=null;
   const polished=floor&&mode!==26&&mapped&&(wetWalk||uv[2*i/3]>.5);
   let opacity=1;
   if(glass){
    const toward=V.unit([localEye[0]-p[i],localEye[1]-p[i+1],localEye[2]-p[i+2]]);
    const facing=clamp(toward[0]*n[i]+toward[1]*n[i+1]+toward[2]*n[i+2],0,1);
    opacity=e[i/3]<-1.5?.44+.33*(1-facing)**3:.16+.57*(1-facing)**3;
   }
   const tag=obj.finish&&mesh.wearFaces?.[i/9];
   let tone=tag?hullFinishTones[hullPlateTone(tag,obj.finish)]:null;
   if(rig){
    const nx=n[i],ny=n[i+1],nz=n[i+2],emission=Math.max(0,e[i/3]||0);
    const length=Math.sqrt((nx*invScale[0])**2+(ny*invScale[1])**2+(nz*invScale[2])**2)||1;
    for(let ch=0;ch<3;ch++)plate[ch]=rig.ambient[ch]+emission;
    for(const {axis,rgb} of rays){
     const incidence=Math.max(0,(nx*axis[0]+ny*axis[1]+nz*axis[2])/length);
     for(let ch=0;ch<3;ch++)plate[ch]+=incidence*rgb[ch];
    }
    if(tone)for(let ch=0;ch<3;ch++)plate[ch]*=tone[ch];
    tone=plate;
    for(const vertex of frustum)vertex[5]=1;
   }
   if(flashLocal){
    const k=blastOnTriangle(flashLocal,burst.reach,p,i,scale,n[i],n[i+1],n[i+2]);
    if(k>0)tone=[(tone?.[0]??1)*(1+2.3*k),(tone?.[1]??1)*(1+.91*k),(tone?.[2]??1)*(1+.23*k)];
   }
   if(!behind){this.triangle(...frustum,c,i,levels,!!grain,floor,polished,opacity,wetWalk,gloss,tone,panels,iris,e[i/3]===-14||mesh.boothArm||!!mesh.skinFaces,!!obj.obj.m.castIndex,quay,camera.azureWake);continue}
   // Clip every interpolant before projection, including texture coordinates.
   const clip=[];
   for(let v=0;v<3;v++){
    const a=frustum[v],b=frustum[(v+1)%3];
    if(a[2]>=near)clip.push(a);
    if((a[2]>=near)!==(b[2]>=near)){
     const t=(near-a[2])/(b[2]-a[2]);
     clip.push(a.map((value,k)=>value+(b[k]-value)*t));
    }
   }
   for(let v=2;v<clip.length;v++)this.triangle(clip[0],clip[v-1],clip[v],c,i,levels,!!grain,floor,polished,opacity,wetWalk,gloss,tone,panels,iris,e[i/3]===-14||mesh.boothArm||!!mesh.skinFaces,!!obj.obj.m.castIndex,quay,camera.azureWake);
  }
 }
 triangle(a,b,c,colors,at,levels,grain=false,floor=null,polished=false,opacity=1,wetWalk=false,gloss=0,tone=null,panels=null,iris=0,fittedLight=false,vertexPaint=false,quay=0,wake=null){
  // Sort in projected Y (screen Y grows downward). The upper and lower spans
  // share one long edge and the same reciprocal-depth and material planes.
  if(a[1]/a[2]<b[1]/b[2])[a,b]=[b,a];
  if(b[1]/b[2]<c[1]/c[2])[b,c]=[c,b];
  if(a[1]/a[2]<b[1]/b[2])[a,b]=[b,a];
  const {width:w,height:h,sx,sy,depth}=this,pixels=this.frame.data;
  const za=1/a[2],zb=1/b[2],zc=1/c[2];
  const ax=w*.5+sx*a[0]*za,bx=w*.5+sx*b[0]*zb,cx=w*.5+sx*c[0]*zc;
  const ay=h*.5-sy*a[1]*za,by=h*.5-sy*b[1]*zb,cy=h*.5-sy*c[1]*zc;
  if(cy<=.5||ay>=h-.5||Math.max(ax,bx,cx)<.5||Math.min(ax,bx,cx)>=w-.5)return;
  const dxB=bx-ax,dyB=by-ay,dxC=cx-ax,dyC=cy-ay,area=dxB*dyC-dyB*dxC;
  if(Math.abs(area)<.0001)return;
  const inv=1/area;
  const dx=(v0,v1,v2)=>((v1-v0)*dyC-(v2-v0)*dyB)*inv;
  const dy=(v0,v1,v2)=>(dxB*(v2-v0)-dxC*(v1-v0))*inv;
  const dzX=dx(za,zb,zc),dzY=dy(za,zb,zc),la=a[5]*za,lb=b[5]*zb,lc=c[5]*zc;
  const dlX=dx(la,lb,lc),dlY=dy(la,lb,lc);
  const work=this.workLights,wa=work?a[8]*za:0,wb=work?b[8]*zb:0,wc=work?c[8]*zc:0;
  const dwX=work?dx(wa,wb,wc):0,dwY=work?dy(wa,wb,wc):0;
  const ua=a[3]*za,va=a[4]*za;
  let duX=0,duY=0,dvX=0,dvY=0,map=null,magnified=false;
  if(levels&&!iris){
   const first=levels[0],texels=Math.abs((b[3]-a[3])*(c[4]-a[4])-(c[3]-a[3])*(b[4]-a[4]))*first.w*first.h;
   const lod=Math.min(levels.length-1,Math.max(0,Math.round(.5*Math.log2(Math.max(1,texels/Math.abs(area))))));
   map=levels[lod];
   magnified=(this.closeupDetail||panels)&&!grain&&texels<Math.abs(area);
  }
  if(levels||iris||vertexPaint){
   duX=dx(ua,b[3]*zb,c[3]*zc);duY=dy(ua,b[3]*zb,c[3]*zc);
   dvX=dx(va,b[4]*zb,c[4]*zc);dvY=dy(va,b[4]*zb,c[4]*zc);
  }
  let fa=0,ga=0,dfX=0,dfY=0,dgX=0,dgY=0;
  if(floor||gloss||vertexPaint){
   fa=a[6]*za;ga=a[7]*za;
   dfX=dx(fa,b[6]*zb,c[6]*zc);dfY=dy(fa,b[6]*zb,c[6]*zc);
   dgX=dx(ga,b[7]*zb,c[7]*zc);dgY=dy(ga,b[7]*zb,c[7]*zc);
  }
  let panel=null,pU,pV,pW,uX,uY,vX,vY,wX,wY;
  if(panels&&(a[11]>0||b[11]>0||c[11]>0)){
   const first=panels[0],size=Math.abs((b[9]-a[9])*(c[10]-a[10])-(c[9]-a[9])*(b[10]-a[10]))*first.w*first.h;
   const level=Math.round(.5*Math.log2(Math.max(1,size/Math.abs(area))));
   panel=panels[Math.min(level,panels.length-1)];
   pU=a[9]*za;pV=a[10]*za;pW=a[11]*za;
   uX=dx(pU,b[9]*zb,c[9]*zc);uY=dy(pU,b[9]*zb,c[9]*zc);
   vX=dx(pV,b[10]*zb,c[10]*zc);vY=dy(pV,b[10]*zb,c[10]*zc);
   wX=dx(pW,b[11]*zb,c[11]*zc);wY=dy(pW,b[11]*zb,c[11]*zc);
  }
  let dye=null,tu,tv,tw,tuX,tuY,tvX,tvY,twX,twY;
  if(vertexPaint&&this.castDetail&&(a[11]>0||b[11]>0||c[11]>0)){
   const maps=this.castDetail,first=maps[0];
   const size=Math.abs((b[9]-a[9])*(c[10]-a[10])-(c[9]-a[9])*(b[10]-a[10]))*first.w*first.h;
   const level=Math.round(.5*Math.log2(Math.max(1,size/Math.abs(area))));
   dye=maps[Math.min(level,maps.length-1)];
   tu=a[9]*za;tv=a[10]*za;tw=a[11]*za;
   tuX=dx(tu,b[9]*zb,c[9]*zc);tuY=dy(tu,b[9]*zb,c[9]*zc);
   tvX=dx(tv,b[10]*zb,c[10]*zc);tvY=dy(tv,b[10]*zb,c[10]*zc);
   twX=dx(tw,b[11]*zb,c[11]*zc);twY=dy(tw,b[11]*zb,c[11]*zc);
  }
  const shineR=wetWalk?.95:.38,shineG=wetWalk?.61:.23,shineB=wetWalk?.29:.09;
  const red=255*colors[at]*(tone?.[0]??1),green=255*colors[at+1]*(tone?.[1]??1),blue=255*colors[at+2]*(tone?.[2]??1);
  const slope=dxC/dyC,upper=dyB?dxB/dyB:0,lower=cy!==by?(cx-bx)/(cy-by):0;
  const last=Math.min(h,Math.ceil(cy-.5));
  // Most pixels on a nearby ship are opaque painted metal. Keep its
  // perspective-correct repeat and depth test in a short inner loop.
  // The other path also handles glass, faces, floor shadows and deck lamps.
  const plainMetal=map&&grain&&!work&&!floor&&!gloss&&!panel&&opacity===1;
  const palette=plainMetal&&!map.gallery&&Math.abs(area)>4096&&a[5]===b[5]&&a[5]===c[5]
   ?this.plateColors(pixels,a[5],red,green,blue):null;
  for(let y=Math.max(0,Math.ceil(ay-.5));y<last;y++){
   const row=y+.5-ay,edge=ax+row*slope,other=y+.5<by?ax+row*upper:bx+(y+.5-by)*lower;
   const left=Math.max(0,Math.ceil(Math.min(edge,other)-.5)),right=Math.min(w,Math.ceil(Math.max(edge,other)-.5));
   const col=left+.5-ax;
   let z=za+row*dzY+col*dzX,lum=la+row*dlY+col*dlX;
   let u=ua+row*duY+col*duX,v=va+row*dvY+col*dvX;
   if(plainMetal){
    const tex=map.pixels,tw=map.w,th=map.h;
    if(map.gallery){
     for(let idx=y*w+left,end=y*w+right;idx<end;idx++,z+=dzX,lum+=dlX,u+=duX,v+=dvX){
      if(z<=depth[idx])continue;
      depth[idx]=z;
      const invZ=1/z,tu=u*invZ,tv=v*invZ;
      const t=4*(Math.floor((tv-Math.floor(tv))*th)*tw+Math.floor((tu-Math.floor(tu))*tw));
      const light=lum*invZ*(.32+tex[t]/145),warm=tex[t+1],cool=tex[t+2],at=idx*4;
      pixels[at]=red*light+warm+.24*cool;pixels[at+1]=green*light+.74*warm+.84*cool;
      pixels[at+2]=blue*light+.42*warm+cool;pixels[at+3]=255;
     }
     continue;
    }
    if(palette){
     const rgba=this.rgba;
     for(let idx=y*w+left,end=y*w+right;idx<end;idx++,z+=dzX,u+=duX,v+=dvX){
      if(z<=depth[idx])continue;
      depth[idx]=z;
      const invZ=1/z,tu=u*invZ,tv=v*invZ;
      const tx=Math.floor((tu-Math.floor(tu))*tw),ty=Math.floor((tv-Math.floor(tv))*th);
      rgba[idx]=palette[tex[(ty*tw+tx)*4]];
     }
     continue;
    }
    for(let idx=y*w+left,end=y*w+right;idx<end;idx++,z+=dzX,lum+=dlX,u+=duX,v+=dvX){
     if(z<=depth[idx])continue;
     depth[idx]=z;
     const invZ=1/z,tu=u*invZ,tv=v*invZ;
     const tx=Math.floor((tu-Math.floor(tu))*tw),ty=Math.floor((tv-Math.floor(tv))*th);
     const value=lum*invZ*(.52+tex[(ty*tw+tx)*4]/255*1.12),at=idx*4;
     pixels[at]=red*value;pixels[at+1]=green*value;pixels[at+2]=blue*value;pixels[at+3]=255;
    }
    continue;
   }
   const floorU=fa+row*dfY+col*dfX,floorV=ga+row*dgY+col*dgX;
   for(let x=left,idx=y*w+left;x<right;x++,idx++,z+=dzX,lum+=dlX,u+=duX,v+=dvX){
    if(z<=depth[idx])continue;
    const at=idx*4,invZ=1/z;let light=lum*invZ,shine=0,visibility=1;
    if(opacity<1){
     const under=pixels[at+3]/255*(1-opacity),alpha=under+opacity;
     pixels[at]=(red*light*opacity+pixels[at]*under)/alpha;
     pixels[at+1]=(green*light*opacity+pixels[at+1]*under)/alpha;
     pixels[at+2]=(blue*light*opacity+pixels[at+2]*under)/alpha;
     pixels[at+3]=255*alpha;continue;
    }
    depth[idx]=z;
    if(floor){
     const fx=(floorU+(x-left)*dfX)*invZ-.5,fy=(floorV+(x-left)*dgX)*invZ-.5,tx=Math.floor(fx),ty=Math.floor(fy);
     if(tx>=0&&tx+1<floor.w&&ty>=0&&ty+1<floor.h){
      const i=ty*floor.w+tx,values=floor.pixels,u=fx-tx,v=fy-ty;
      const lower=values[i]+u*(values[i+1]-values[i]),upper=values[i+floor.w]+u*(values[i+floor.w+1]-values[i+floor.w]);
      const shadow=(lower+v*(upper-lower))/255;
      light*=shadow;
      if(floor.world)visibility=shadow;
      if(polished&&floor.lamps){
       const lamp=floor.lamps,a=lamp[i]+u*(lamp[i+1]-lamp[i]),b=lamp[i+floor.w]+u*(lamp[i+floor.w+1]-lamp[i+floor.w]);
       shine=shadow*(a+v*(b-a));
      }
     }
    }
    if(iris){
     boothEyePixel(pixels,at,iris,u*invZ,v*invZ,this.eyes,this.studioEyes);
     continue;
    }
    if(vertexPaint){
     const gain=255*invZ*light;
     pixels[at]=u*gain;pixels[at+1]=v*gain;pixels[at+2]=(floorU+(x-left)*dfX)*gain;
     if(dye){
      const col=x+.5-ax,weight=(tw+row*twY+col*twX)*invZ;
      const U=clamp((tu+row*tuY+col*tuX)*invZ*dye.w-.5,0,dye.w-1);
      const V=clamp((tv+row*tvY+col*tvX)*invZ*dye.h-.5,0,dye.h-1);
      const X=Math.floor(U),Y=Math.floor(V),fx=U-X,fy=V-Y,p=dye.pixels;
      const A=4*(Y*dye.w+X),B=A+(X+1<dye.w?4:0),C=A+(Y+1<dye.h?4*dye.w:0),D=C+B-A;
      for(let k=0;k<3;k++){
       const top=p[A+k]+fx*(p[B+k]-p[A+k]),bottom=p[C+k]+fx*(p[D+k]-p[C+k]);
       pixels[at+k]*=1+weight*((top+fy*(bottom-top))/128-1);
      }
     }
    }else if(map&&grain){
     const tu=u*invZ,tv=v*invZ,tx=Math.floor((tu-Math.floor(tu))*map.w),ty=Math.floor((tv-Math.floor(tv))*map.h);
     const matLight=light*(.52+map.pixels[(ty*map.w+tx)*4]/255*1.12);
     pixels[at]=red*matLight;pixels[at+1]=green*matLight;pixels[at+2]=blue*matLight;
    }else if(map){
     let su=u*invZ,sv=v*invZ;
     if(quay){
      // Fold a moving patch of the same material atlas on each face.
      const size=quay===5?38:quay===6?35:quay===1?14:6;
      su*=2*size;sv*=2*size;
      if(quay===5){
       const dx=su-wake[1],dz=Math.abs(sv-wake[2]);
       if(dx>-17&&dx<145&&Math.abs(dz-4-.215*(dx+17))<2.8)light+=1.6*(145-dx)/162;
       su+=wake[0]*1.23;sv+=wake[0]*.54+.51*Math.sin(su*.19+wake[0]);
      }
      const u=su/size,v=sv/size;
      su=(quay<=2?.503:.003)+.494*Math.abs(u-2*Math.round(u*.5));
      sv=(quay===5||quay===2?.503:.003)+.494*(quay===1&&sv<=0&&sv>=-12?1+sv/12:Math.abs(v-2*Math.round(v*.5)));
     }
     if(this.fittedEyes&&su>.819&&sv>.51&&sv<.70){
      const shade=(Math.floor(sv*map.h)*map.w+Math.floor(su*map.w))*4+3;
      light*=map.pixels[shade]/255;
      if(this.eyes){
       const side=su<.905?1:-1,[x,y]=this.eyes;
       su-=.14*(.0487*x-.0512*side*y);sv-=.14*(-.1194*side*x-.1141*y);
      }
     }else if(this.eyes&&!this.fittedEyes&&sv>.19&&sv<.24){
      const px=su*2-Math.floor(su*2),side=px<.5?-1:1,x=(px-(side<0?.432:.561))/.034;
      const y=(sv*2*.346/.279-(su<.5?.521:.512)+side*.004*x)/.022;
      const mask=1-smoothStep(clamp((x*x+y*y-.35)/.65,0,1));
      su-=this.eyes[0]*.5*mask;sv-=this.eyes[1]*.5*.279/.346*mask;
     }
     const tx=Math.max(0,Math.min(map.w-1,Math.floor(su*map.w))),ty=Math.max(0,Math.min(map.h-1,Math.floor(sv*map.h)));
     const source=(ty*map.w+tx)*4;
     if(shine)shine*=wetWalk?map.pixels[source+3]/255:Math.max(.12,Math.min(1,4*map.pixels[source]/255-.38));
     if(magnified){
      // Sample between texel centres at close range, with clamped edges.
      const U=Math.max(0,Math.min(map.w-1,su*map.w-.5)),V=Math.max(0,Math.min(map.h-1,sv*map.h-.5));
      const X=Math.floor(U),Y=Math.floor(V),fx=U-X,fy=V-Y;
      const A=4*(Y*map.w+X),B=A+(X+1<map.w?4:0),C=A+(Y+1<map.h?4*map.w:0),D=C+(B-A);
      const p=map.pixels;
      for(let ch=0;ch<3;ch++){
       const upper=p[A+ch]+fx*(p[B+ch]-p[A+ch]),lower=p[C+ch]+fx*(p[D+ch]-p[C+ch]);
       pixels[at+ch]=(upper+fy*(lower-upper))*light+shine*(ch===0?shineR:ch===1?shineG:shineB);
      }
     }else{
      pixels[at]=map.pixels[source]*light+shineR*shine;pixels[at+1]=map.pixels[source+1]*light+shineG*shine;pixels[at+2]=map.pixels[source+2]*light+shineB*shine;
     }
    }else{
     pixels[at]=red*light;pixels[at+1]=green*light;pixels[at+2]=blue*light;
    }
    let lampResponse=visibility;
    if(panel){
     const col=x+.5-ax;
     const tx=clamp((pU+row*uY+col*uX)*invZ*panel.w-.5,0,panel.w-1);
     const ty=clamp((pV+row*vY+col*vX)*invZ*panel.h-.5,0,panel.h-1);
     const weight=clamp((pW+row*wY+col*wX)*invZ,0,1);
     const X=Math.floor(tx),Y=Math.floor(ty),fx=tx-X,fy=ty-Y;
     const A=4*(Y*panel.w+X),B=A+(X+1<panel.w?4:0),C=A+(Y+1<panel.h?4*panel.w:0),D=C+(B-A);
     const exposure=fittedLight?light:.78+.30*light,p=panel.pixels;
     // Optional neutral studio diagnostic. The fitter checks these UVs
     // against final depth after the remaining meshes have been drawn.
     if(this.studioSample)this.studioSample(panel,idx,z,A,fx,fy,weight*exposure);
     for(let k=0;k<3;k++){
      const top=p[A+k]+fx*(p[B+k]-p[A+k]),bottom=p[C+k]+fx*(p[D+k]-p[C+k]);
      pixels[at+k]+=weight*(exposure*(top+fy*(bottom-top))-pixels[at+k]);
     }
     // Most of the pendant light is already in the fitted colour.
     // A second full lamp pass blows out individual flyaway hairs.
     lampResponse=1-.87*weight;
    }
    if(work){
     const local=lampResponse*(wa+row*dwY+(x+.5-ax)*dwX)*invZ/Math.max(.15,light);
     pixels[at]*=1+local;pixels[at+1]*=1+.79*local;pixels[at+2]*=1+.52*local;
    }
    if(gloss){
     const half=(floorU+(x-left)*dfX)*invZ;
     const highlight=(gloss===128?273:gloss===56?105:gloss===40?36:32)*clamp(half,0,1)**gloss;
     pixels[at]+=highlight;pixels[at+1]+=.86*highlight;pixels[at+2]+=.71*highlight;
    }
    if(this.boothPortrait===2&&map){
     const across=Math.abs(v*invZ-.5),along=u*invZ;
     if(across<.042&&along>.578&&along<.648){
      const span=1-smoothStep(clamp((across-.015)/.027,0,1));
      const centre=1-smoothStep(clamp((across-.004)/.020,0,1));
      const upper=span*smoothStep(clamp((along-.584)/.008,0,1))*(1-smoothStep(clamp((along-.591)/.009,0,1)));
      const lower=span*smoothStep(clamp((along-.627)/.005,0,1))*(1-smoothStep(clamp((along-.636)/.010,0,1)));
      const crease=span*(1-smoothStep(clamp((Math.abs(along-.613)-.010)/.009,0,1)));
      const light=span*(1-smoothStep(clamp((across-.009)/.010,0,1)));
      const seal=crease*(.39+.35*centre);
      pixels[at]+=upper*(78-pixels[at])*.32+lower*(10+6*light)+seal*(52-pixels[at]);
      pixels[at+1]+=upper*(32-pixels[at+1])*.36+lower*(1+6*light)+seal*(13-pixels[at+1]);
      pixels[at+2]+=upper*(29-pixels[at+2])*.36+lower*(3+8*light)+seal*(10-pixels[at+2]);
     }
    }
    pixels[at+3]=255;
   }
  }
 }
}
