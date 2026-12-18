import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

test('both adult fits follow the same anatomical landmarks and have continuous seams',()=>{
 const {run}=game({startFree:false});
 const results=run(`(()=>{
  const output={};
  for(const role of ['rook','kade']){
   const fit=boothBuilds[role],body=crewBodies[fit.base];
   if(body.face.length*8!==hearthHeadVertices.length*3)throw Error('face index mismatch');
   for(const section of ['torso','sleeve','forearm','shin','thigh']){
    const grid=body[section];
    if(grid.some(row=>row.some(x=>!Number.isFinite(x)||x<=0)))throw Error(section);
    for(let j=0;j<grid.length;j+=.25){
     const a=crewSection(grid,j,Math.PI),b=crewSection(grid,j,-Math.PI);
     if(Math.abs(a-b)>1e-5)throw Error(section+' seam');
    }
   }
   const coat=Landmarks.hearthCoat(role,true),head=Landmarks.boothHead(role);
   const leg=Landmarks.crewTrousers('thigh',1,1,role);
   const arm=Landmarks.boothSleeve('sleeve',role,1);
   const panels=[coat];
   for(const side of [-1,1]){
     const sleeve=Landmarks.boothSleeve('sleeve',role,side);
     panels.push(sleeve,role==='rook'&&side===1?Landmarks.admissionsSleeve():Landmarks.boothSleeve('forearm',role,side));
     if(role==='kade')panels.push(sleeve.plate);
   }
   for(const m of panels){
     if(m.panelUV.length!==m.p.length||m.poseShape||m.speechShape)throw Error('garment vertex layout');
     let painted=0;
     for(let j=0;j<m.panelUV.length;j+=3){
       const u=m.panelUV[j],v=m.panelUV[j+1],weight=m.panelUV[j+2];
       if(!Number.isFinite(u+v+weight)||weight<0||weight>1)throw Error('invalid garment coordinate');
       if(weight>0){
         if(u<0||u>1||v<0||v>1)throw Error('garment outside painting');
         painted++;
       }
     }
     if(!painted)throw Error(role+' unpainted garment '+m.boothSurface);
   }
   for(const surface of [coat,head,leg,arm,...(role==='kade'?[arm.plate]:[])]){
    if(surface.p.length!==surface.n.length||surface.p.length!==3*surface.e.length)throw Error('missing surface');
    if(!surface.p.every(Number.isFinite)||!surface.n.every(Number.isFinite))throw Error('invalid position');
    for(let i=0;i<surface.n.length;i+=3){
     const len=Math.hypot(surface.n[i],surface.n[i+1],surface.n[i+2]);
     if(Math.abs(len-1)>.005)throw Error(role+' normal '+i+' '+len);
    }
   }
   const ring=y=>Math.max(...coat.p.filter((_,i)=>i%3===0&&coat.e[i/3]===-1&&Math.abs(coat.p[i+1]-y)<.014));
   output[role]=[ring(1.04),ring(1.19),ring(1.317)];
  }
  return output;
 })()`);
 for(const q of Object.values(results))assert.ok(q[0]>.10&&q[1]>q[0]&&q[2]>q[1],JSON.stringify(q));
 assert.ok(results.rook[0]>results.kade[0]);
 assert.notEqual(results.rook[0]/results.kade[0],results.rook[1]/results.kade[1]);
});

test('the rolled cuff leaves the broad forearm exposed and the band uncovered',()=>{
 const {run}=game({startFree:false});
 const fit=run(`(()=>{
   const cuff=Landmarks.admissionsSleeve(),arm=cuff.wrist;
   const lip=cuff.p.reduce((min,x,i)=>i%3===1?Math.min(x,min):min,0);
   const widths=[];
   for(let i=0;i<arm.e.length;i++){
     if(arm.e[i]!==-15||Math.abs(arm.p[i*3+1]+.109)>.001)continue;
     widths.push(arm.p[i*3]);
   }
   const coat=Landmarks.hearthCoat('rook',true);
   const collar=coat.p.filter((x,i)=>i%3===1&&coat.e[(i-1)/3]===-14);
   const cloth=coat.e.filter((e,i)=>e===-4.25&&coat.panelUV[3*i+2]>.8);
   return {lip,arm:arm.boothArm,span:Math.max(...widths)-Math.min(...widths),
     collar:Math.min(...collar),panels:cloth.length,grip:Landmarks.boothCupHand().boothArm};
 })()`);
 assert.ok(fit.lip>-.09&&fit.lip<-.07&&fit.span>.10&&fit.span<.12,JSON.stringify(fit));
 assert.ok(fit.collar>1.225&&fit.collar<1.26&&fit.panels>0,JSON.stringify(fit));
 assert.ok(fit.arm&&!fit.grip);
});

test('the GPU upload keeps skin detail separate from the six moving grip channels',()=>{
 const {run}=game({startFree:false});
 assert.ok(run(`(()=>{
   let data;
   const gl={createBuffer:()=>({}),bindBuffer(){},bufferData(_,a){data=a}};
   const r=Object.assign(Object.create(SpaceRenderer.prototype),{gl,cache:new Map()});
   for(const m of [Landmarks.boothCupHand(),Landmarks.crossedHand(-1),Landmarks.crossedHand(1),Landmarks.admissionsSleeve().wrist]){
     const obj=r.prepareMesh(m,m),fields=m.poseShape?21:15;
     if(obj.stride!==4*fields||obj.count*fields!==data.length)return false;
     let painted=0;
     for(let i=0;i<obj.count;i++){
       const at=i*fields;
       if(m.poseShape)for(let k=0;k<6;k++){
         if(data[at+12+k]!==Math.fround(m.poseShape[6*i+k]))return false;
       }
       for(let k=0;k<3;k++){
         const value=data[at+fields-3+k];
         if(!(value>=0&&value<=1&&value===m.panelUV[3*i+k]))return false;
       }
       if(data[at+fields-1]>0){
         if(m.e[i]!==-15)return false;
         painted++;
       }
     }
     if(!painted)return false;
   }
   return true;
 })()`));
});

test('the pilots’ necks turn without folding the skin back through itself',()=>{
 const {run}=game({startFree:false});
 const minimum=run(`(()=>{
   const rigs={},lowest={rook:1,kade:1};
   for(const t of [0,.34,.8,1,1.4,1.9,2.3,2.7,3,4,7,11,12.5]){
     for(const actor of hearthBarParty('booth',t,'','',0,t).cast.filter(a=>a.boothPortrait)){
       const role=actor.role;
       renderer.mesh=(key,build,pos,scale,basis,m)=>{
         if(!key.startsWith('arrival head '))return;
         const rig=rigs[role]??=new DeckJointSkin(build()),p=rig.rest.p,q=m.neck;
         // Signed volume of the local neck deformation. The rigid
         // rotation has determinant one, leaving only the bend gradient.
         for(const {weight:w,gy,gz,indices} of rig.bands){
           const k=2/(1+2*w*(1-w)*(q[3]-1));
           for(const i of indices){
             if(i>=(rig.rest.headFaces||hearthHeadFaces).length*3)continue;
             const dy=q[2]*p[i]-q[0]*p[i+2],dz=q[0]*p[i+1]-q[1]*p[i];
             lowest[role]=Math.min(lowest[role],1+k*(gy*dy+gz*dz));
           }
         }
       };
       arrivalActor(actor,t);
     }
   }
   return lowest;
 })()`);
 for(const v of Object.values(minimum))assert.ok(v>.3&&v<.9,JSON.stringify(minimum));
});

test('the fitted pilot jacket tapers between a full shoulder and the bent elbow',()=>{
 const {run}=game({startFree:false});
 const widths=run(`[-1,1].map(side=>{
   const m=Landmarks.boothSleeve('sleeve','rook',side);
   return [-.03,-.16,-.285].map(h=>{
     let min=Infinity,max=-Infinity;
     for(let i=0;i<m.p.length;i+=3)if(Math.abs(m.p[i+1]-h)<.006){
       min=Math.min(min,m.p[i]);max=Math.max(max,m.p[i]);
     }
     return max-min;
   });
 })`);
 for(const [cap,arm,elbow] of widths){
   assert.ok(cap>.182&&elbow>.12,JSON.stringify(widths));
   assert.ok(arm>elbow&&arm<cap*.84,JSON.stringify(widths));
 }
});

test('both speakers lift the upper lip independently of the jaw and release at a seal',()=>{
 const {run}=game({startFree:false});
 const lifts=run(`['rook','kade'].map(role=>{
   const skin=new DeckJointSkin(Landmarks.boothHead(role));
   const take={seconds:1,phones:[[0,'AA'],[40,'M'],[55,'AE']]};
   const open=boothArticulation(take,.22,1),shut=boothArticulation(take,.46,1);
   const sample=pose=>skin.pose([0,0,0,1],1,pose).p;
   const closed=sample(shut).slice(),base=sample({...open,lipRaise:0}).slice();
   const p=sample(open);
   let lift=0;
   for(let i=1;i<p.length;i+=3)lift=Math.max(lift,p[i]-base[i]);
   if(sample(shut).some((v,i)=>v!==closed[i]))throw Error(role+' retained vowel pose');
   return lift;
 })`);
 assert.ok(lifts[0]>.004&&lifts[0]<.011&&lifts[1]>.002&&lifts[1]<.006,JSON.stringify(lifts));
});

const triangleChecks=`
   const bounds=pts=>[0,1,2].flatMap(k=>[Math.min(...pts.map(p=>p[k])),Math.max(...pts.map(p=>p[k]))]);
   // Intersect the three edges of b with the plane of a, then check
   // barycentric coordinates. Test both directions for a crossing.
   function intersects(a,b){
    const [origin,q,r]=a, u=V.sub(q,origin),v=V.sub(r,origin),n=V.cross(u,v);
    return b.some((p,j)=>{
      const dir=V.sub(b[(j+1)%3],p),start=V.sub(p,origin);
      const det=V.dot(n,dir);
      if(Math.abs(det)<1e-12)return false;
      const t=-V.dot(n,start)/det;if(t<0||t>1)return false;
      const d=V.cross(dir,start),x=V.dot(v,d)/det,y=-V.dot(u,d)/det;
      return x>=0&&y>=0&&x+y<=1;
    });
   }
`;

test('Rook clears the steel strap and rests the outside of the fist on the wood',()=>{
 const {run}=game({startFree:false});
 // The hand turns around the handle. Use the actual rolled
 // steel triangles since a vertex can miss a crossing between samples.
 const [pieces,frames,points,width]=run(`(()=>{
 ${triangleChecks}
 const {x,z,angle}=hearthBoothCups[0],c=Math.cos(angle),s=Math.sin(angle);
 const local=([a,y,b])=>[(a-x)*c+(b-z)*s,y-.78,-(a-x)*s+(b-z)*c];
 const room=Landmarks.hearthBarRoom(),steel=[];
 for(let i=0;i<room.p.length;i+=9){
   if(room.e[i/3]!==-4)continue;
   const tri=[0,3,6].map(j=>local(V.add(hearthBarOrigin,room.p.slice(i+j,i+j+3))));
   if(tri.every(([u,v,w])=>u>=.046&&u<=.108&&v>.010&&v<.122&&Math.abs(w)<.01001)&&tri.some(p=>p[0]>.071))
      steel.push({tri,box:bounds(tri)});
 }
 const mesh=Landmarks.boothCupHand(),skin=new DeckJointSkin(mesh);
 let contact=[],frames=0;
 for(let frame=132;frame<=168;frame++){
   const t=frame/60,actor=hearthBarParty('booth',t,'Kade','',0,t).cast[0];
   renderer.mesh=(key,build,pos,scale,basis,material)=>{
    if(key!=='booth cup grip')return;
    const p=skin.pose([0,0,0,1],material.poseWeight).p;
    const points=new Map();
    const vertex=i=>{
      const id=mesh.skinFaces[i];
      if(!points.has(id))points.set(id,local(mountToWorld(p.slice(3*i,3*i+3),pos,basis,scale)));
      return points.get(id);
    };
    frames++;
    for(let i=0;i<mesh.skinFaces.length;i+=3){
      const pts=[vertex(i),vertex(i+1),vertex(i+2)];
      if(pts.every(p=>p[0]>.108)||pts.every(p=>p[2]>.010)||pts.every(p=>p[2]<-.010))continue;
      const box=bounds(pts);
      for(const part of steel){
        if([0,2,4].some(k=>part.box[k]>box[k+1]||part.box[k+1]<box[k]))continue;
        if(intersects(pts,part.tri)||intersects(part.tri,pts)){
          throw Error('Rook clips the handle at frame '+frame+', triangle '+i/3);
        }
      }
    }
    if(frame===168){
      // At rest the outside of the fist bears on the oak. Check
      // a strip of skin, not a single point on a projecting knuckle.
      contact=[...points.values()].filter(([u,v,w])=>u>.090&&u<.145&&v>=0&&v<.001&&w>.010).map(q=>q[0]);
    }
   };
   arrivalActor(actor,t);
 }
 return [steel.length,frames,contact.length,Math.max(...contact)-Math.min(...contact)];
})()`);
 assert.equal(pieces,432);
 assert.equal(frames,37);
 assert.ok(points>=10&&width>.018,JSON.stringify({points,width}));
});

for(const role of ['rook','kade','bartender'])test(`${role} upper and lower teeth clear the posed mouth during smiles and speech`,()=>{
 const {run}=game({startFree:false});
 const poses=run(`(()=>{
   ${triangleChecks}
   const role='${role}',rook=role==='rook';
   const counter=role==='bartender';
   const skin=new DeckJointSkin(counter?Landmarks.deckHead(role):Landmarks.boothHead(role));
   const samples=[0,.338,.688,.83,1].flatMap(jaw=>[0,1].map(smile=>({jaw,smile})));
   for(const age of counter?[.34,1.60,3.48,6.04,6.74,7.48]:rook?[2.09,2.16,2.20,2.28,2.45,2.55]:[.4,.47,.64,.8,.93,1.72]){
     const cast=hearthBarParty(counter?'counter':'booth',4,...hearthMeetings.bar[counter?0:rook?5:2],age,4).cast;
     samples.push(cast.find(a=>a.role===role).performance);
   }
   const end=(skin.rest.headFaces||hearthHeadFaces).length,mouth=skin.rest.mouthFaces||crewMouthFaces;
   if(rook&&(end<=hearthHeadFaces.length||mouth.length<=crewMouthFaces.length))throw Error('unrefined smile');
   for(const pose of samples){
     const p=skin.pose([0,0,0,1],1,pose).p;
     const surface=i=>[0,3,6].map(j=>p.slice(3*i+j,3*i+j+3));
     const teeth=[];
     for(let i=0;i<mouth.length;i+=3){
       if(crewMouthVertices[13*mouth[i]+12]===2)continue; // tongue
       const pts=surface(end+i);
       teeth.push({pts,box:bounds(pts)});
     }
     const arch=[0,1,2].flatMap(k=>[Math.min(...teeth.map(t=>t.box[2*k])),Math.max(...teeth.map(t=>t.box[2*k+1]))]);
     for(let i=0;i<end;i+=3){
       const tri=surface(i);
       if([0,1,2].some(k=>tri.every(v=>v[k]<arch[2*k])||tri.every(v=>v[k]>arch[2*k+1])))continue;
       const box=bounds(tri);
       for(const part of teeth){
         if([0,2,4].some(k=>part.box[k]>box[k+1]||part.box[k+1]<box[k]))continue;
         if(intersects(tri,part.pts)||intersects(part.pts,tri)){
           throw Error('Tooth crosses head triangle '+i/3+' in '+JSON.stringify(pose));
         }
       }
     }
   }
   return samples.length;
 })()`);
 assert.equal(poses,16);
});

test('Rook’s booth hair follows the fibre swatch and his skin landmarks stay on the fitted face',()=>{
 const {run}=game({startFree:false});
 const result=run(`(()=>{
   const m=Landmarks.boothHead('rook'),nostrils=[0,0],temples=[0,0];
   let fibres=0,rim=0,invalid=0;
   for(let i=0;i<m.e.length;i++){
     const j=3*i,x=m.p[j],y=m.p[j+1],z=m.p[j+2],side=x<0?0:1;
     const u=m.uv[2*i],v=m.uv[2*i+1];
     if(i<m.headFaces.length){
       // The crease belongs on the underside of each nasal wing.
       if(Math.abs(u-.529)<.003&&Math.abs(x)>.012&&Math.abs(x)<.021&&
           y>.093&&y<.101&&z>.121&&m.n[j+1]<-.65)nostrils[side]++;
       if(x<-.111&&z<-.019&&y>.13&&y<.15&&v>.74&&v<.79)rim++;
     }else if(m.e[i]===-10){
       const length=Math.hypot(2*m.c[j]-1,2*m.c[j+1]-1,2*m.c[j+2]-1);
       if(!(Math.abs(length-1)<1e-5&&u*1024>=840&&u*1024<=1013&&v*1024>=936&&v*1024<=1011))invalid++;
       if(Math.abs(x)>.105&&z>.018&&z<.051&&y>.164&&y<.19)temples[side]++;
       fibres++;
     }
   }
   return {invalid,fibres,nostrils,temples,rim};
 })()`);
 assert.equal(result.invalid,0);
 assert.ok(result.fibres>0&&result.temples.every(n=>n>0));
 assert.ok(result.rim>0&&result.nostrils.every(n=>n>0));
});

test('booth hair reaches the painted waves without hanging in the eye openings',()=>{
 const {run}=game({startFree:false});
 // Sample the outer turns and crest in the 1672 × 941 reference.
 const report=run(`(()=>{
 renderer.canvas={width:1672,height:941};
 const {camera,cast}=hearthBarParty('booth',4,'','',0,4),f=470.5/Math.tan(camera.fov/2);
 const result=[];
 for(const actor of cast.filter(a=>a.boothPortrait)){
   const role=actor.role,rook=role==='rook',m=Landmarks.boothHead(role);
   const head=arrivalActor(actor,4,{measureHead:true});
   const bounds=rook?[[519,230],[625,202],[330,264],[599,173]]:[[1126,244],[1130,272],[1240,140]];
   const gaps=bounds.map(()=>Infinity);
   let intrusions=0,crest=Infinity;
   for(let i=0;i<m.e.length;i++){
     if(m.e[i]!==-10)continue;
     const x=m.p[3*i],y=m.p[3*i+1],z=m.p[3*i+2];
     if(Math.abs(y-boothEyeHeight[role])<.005&&Math.abs(Math.abs(x)-.04)<.013&&z>.103)intrusions++;
     const p=V.sub(mountToWorld([x,y,z],head.origin,head.basis,head.scale),camera.eye);
     const d=f/V.dot(p,camera.basis[2]),u=836+d*V.dot(p,camera.basis[0]),v=470.5-d*V.dot(p,camera.basis[1]);
     if(rook&&u>=570&&u<580)crest=Math.min(crest,v);
     for(let k=0;k<bounds.length;k++){
       const dx=u-bounds[k][0],dy=v-bounds[k][1];
       gaps[k]=Math.min(gaps[k],dx*dx+dy*dy);
     }
   }
   result.push({role,gaps:gaps.map(Math.sqrt),intrusions,crest});
 }
 return result;
})()`);
 assert.equal(report.length,2);
 for(const {role,gaps,intrusions,crest} of report){
   if(role==='rook')assert.ok(crest>125&&crest<145,'slope over Rook’s temple '+crest);
   assert.equal(intrusions,0,role+' fringe across an eye');
   assert.ok(gaps.every(d=>d<3),role+' hair gaps in pixels '+gaps);
 }
});

test('Rook’s lip corners rise together in the head frame and stay stitched during speech',()=>{
 const {run}=game({startFree:false});
 const report=run(`(()=>{
   const m=Landmarks.boothHead('rook'),skin=new DeckJointSkin(m);
   const pairs=new Map(),seams=new Map();
   for(let i=0;i<m.headFaces.length;i++){
     const [x,y,z]=m.p.slice(3*i,3*i+3);
     if(z<.094||Math.abs(x)>.05||y<.047||y>.088)continue;
     // The oral and skin UV islands use different donor IDs.
     const key=[x,y,z].map(v=>Math.round(v*1e6)).join(',');
     if(!seams.has(key))seams.set(key,new Map());
     seams.get(key).set(m.headFaces[i],i);
     if(Math.abs(x)<.023||Math.abs(y-.069)>.007||z<.106)continue;
     const mirrored=[Math.abs(x),y,z].map(v=>Math.round(v*1e5)).join(',');
     if(!pairs.has(mirrored))pairs.set(mirrored,[]);
     pairs.get(mirrored)[Number(x>0)]=i;
   }
   let offset=0,gap=0,count=0;
   const joins=[...seams.values()].filter(s=>s.size>1);
   const poses=[{jaw:.688,smile:1},...[2.09,2.16,2.28,2.45,2.55].map(age=>
     hearthBarParty('booth',4,...hearthMeetings.bar[5],age,4).cast.find(a=>a.role==='rook').performance)];
   for(const pose of poses){
     const {p}=skin.pose([0,0,0,1],1,pose);
     if(pose.smile===1)for(const [i,j] of pairs.values())if(i!=null&&j!=null){
       offset=Math.max(offset,Math.abs(p[3*i+1]-p[3*j+1]));count++;
     }
     for(const seam of joins){
       const [first,...others]=seam.values();
       for(const i of others)gap=Math.max(gap,dist(p.slice(i*3,i*3+3),p.slice(first*3,first*3+3)));
     }
   }
   return {count,offset,gap,joins:joins.length};
 })()`);
 assert.ok(report.count>12&&report.offset<.004,JSON.stringify(report));
 assert.ok(report.joins>12&&report.gap<.00001,JSON.stringify(report));
});

test('Rook clears both jacket wings and the back collar during the turn and reply',()=>{
 const {run}=game({startFree:false});
 const count=run(`(()=>{
 ${triangleChecks}
 const skin=new DeckJointSkin(Landmarks.boothHead('rook')),coat=Landmarks.hearthCoat('rook',true);
 const panels=[];
 let checks=0;
 for(let i=coat.collarStart;i<coat.wingEnd;i+=3){
   if(i>=coat.collarEnd&&i<coat.wingStart)continue;
   const pts=[0,3,6].map(j=>coat.p.slice(3*i+j,3*i+j+3)),box=bounds(pts);
   if(box[3]<1.29)continue;
   panels.push({pts,box,group:(i<coat.collarEnd?'stand':'wing')+(pts[0][0]>0?'R':'L')});
 }
 if(!panels.length)throw Error('missing collar');
 const times=[0,.5,1,1.4,1.65,1.8,1.94,2.12,2.3,2.6,3,4,8,12];
 for(const t of times.concat([2.09,2.16,2.45,2.55])){
 const bar=checks<times.length?hearthBarParty('booth',t,'','',0,t):hearthBarParty('booth',4+t,...hearthMeetings.bar[5],t,4+t);
 const actor=bar.cast.find(a=>a.role==='rook');let base;
 renderer.mesh=(key,b,p,s,r,m)=>{
   if(key==='arrival uniform rook bar')base={p,s,r};
   if(!key.startsWith('arrival head'))return;
   const g=skin.pose(m.neck,1,m.performance),points=new Map();
   const at=i=>{
     const k=skin.rest.headFaces[i];
     if(!points.has(k)){
       const q=V.sub(mountToWorld(g.p.slice(3*i,3*i+3),p,r,s),base.p);
       points.set(k,base.r.map((ax,j)=>V.dot(q,ax)/base.s[j]));
     }
     return points.get(k);
   };
   for(let i=0;i<skin.rest.headFaces.length;i+=3){
     // Check the jaw and cheeks above the intentional neck seam.
     if([0,1,2].every(k=>skin.rest.p[3*(i+k)+1]<0))continue;
     const tri=[at(i),at(i+1),at(i+2)],box=bounds(tri);
     if(box[2]>1.46||box[3]<1.29)continue;
     for(const part of panels){
       const h=part.box;
       if(h[0]>box[1]||h[1]<box[0]||h[2]>box[3]||h[3]<box[2]||h[4]>box[5]||h[5]<box[4])continue;
       if(intersects(tri,part.pts)||intersects(part.pts,tri)){
         throw Error(part.group+' crosses Rook’s head on sample '+checks+' triangle '+i/3);
       }
     }
   }
   checks++;
 };
 arrivalActor(actor,bar.age);
 }
 return checks;
 })()`);
 assert.equal(count,18);
});

test('Kade clears the raised collar as the booth shot opens and she turns',()=>{
 const {run}=game({startFree:false});
 const counts=run(`(()=>{
   const jacket=Landmarks.hearthCoat('kade',true);
   const collar=new DeckJointSkin(jacket.stormCollar);
   const skin=new DeckJointSkin(Landmarks.boothHead('kade'));
   ${triangleChecks}
   // Check the front, its piping and the entire upper rim at the ear.
   const panels=[],weights=[];
   // The opposite wing is sewn into the jacket and stays in its frame.
   for(let i=0;i<jacket.p.length;i+=9){
     if(jacket.e[i/3]!==-4)continue;
     const pts=[0,3,6].map(j=>jacket.p.slice(i+j,i+j+3));
     const box=bounds(pts);
     if(box[3]>1.399)panels.push({pts,box});
   }
   const fixed=panels.length;
   if(!fixed)throw Error('missing far collar');
   let base,checks=0;
   renderer.mesh=(k,b,p,s,a,m)=>{
    if(k.startsWith('arrival uniform'))base={p,s,a};
    if(k==='arrival storm collar kade'){
      if(JSON.stringify(base)!==JSON.stringify({p,s,a}))throw Error('collar detached from jacket');
      weights.push(m.poseWeight);
      const coat=collar.pose([0,0,0,1],m.poseWeight);
      panels.length=fixed;
      for(let i=0;i<coat.p.length;i+=9){
        const pts=[0,3,6].map(j=>coat.p.slice(i+j,i+j+3));
        const box=bounds(pts);
        if(box[3]>1.399)panels.push({pts,box});
      }
    }
    if(!k.startsWith('arrival head'))return;
    const mesh=skin.pose(m.neck,1,m.performance),points=new Map();
    // Compare both meshes in the coat frame, including the anisotropic fit.
    const at=i=>{
      const id=hearthHeadFaces[i];
      if(!points.has(id)){
        const q=V.sub(mountToWorld(mesh.p.slice(3*i,3*i+3),p,a,s),base.p);
        points.set(id,base.a.map((axis,j)=>V.dot(q,axis)/base.s[j]));
      }
      return points.get(id);
    };
    checks++;
    for(let i=0;i<hearthHeadFaces.length;i+=3){
      const tri=[at(i),at(i+1),at(i+2)];
      const ear=[i,i+1,i+2].some(k=>Math.abs(skin.rest.p[k*3])>.080&&skin.rest.p[k*3+1]>.079);
      if(tri.every(p=>p[1]>1.49)||(!ear&&tri.every(p=>p[2]<0))||tri.every(p=>p[1]<1.34))continue;
      const box=bounds(tri);
      for(const part of panels){
        if(!ear&&part.box[5]<=0)continue;
        if([0,2,4].some(k=>part.box[k]>box[k+1]||part.box[k+1]<box[k]))continue;
        if(intersects(tri,part.pts)||intersects(part.pts,tri)){
          throw Error('Kade’s jaw touches the collar at triangle '+i/3+' on pose '+checks);
        }
      }
    }
   };
   for(const t of [0,.03,.06,.1,.2,.35,.4,.45,.5,.55,.6,.65,.7,.8,.9,1,1.35,1.9,2.4,2.6,3,4,11]){
     const actor=hearthBarParty('booth',t,'','',0,t).cast.find(a=>a.role==='kade');
     arrivalActor(actor,t);
   }
   for(const line of [2,5]){
     const actor=hearthBarParty('booth',4,...hearthMeetings.bar[line],2.2,4).cast.find(a=>a.role==='kade');
     arrivalActor(actor,4);
   }
   // The listening tilt a second into Rook's line brings her ear closest.
   for(const line of [1,2,3,4,5]){
     const actor=hearthBarParty('booth',4,...hearthMeetings.bar[line],1.05,5.05).cast.find(a=>a.role==='kade');
     arrivalActor(actor,5.05);
   }
   return [panels.length-fixed,checks,weights];
 })()`);
 const [pieces,poses,weights]=counts;
 assert.ok(pieces>1400&&poses===30&&weights.length===poses,JSON.stringify(counts));
 assert.equal(weights[0],0);
 assert.ok(weights[9]>0&&weights[9]<1&&weights[21]>.95);
});

test('the throat shadow tracks both chins as the pilots settle and turn',()=>{
 const {run}=game({startFree:false});
 const {error,motion}=run(`(()=>{
 const error={rook:0,kade:0},motion={rook:[],kade:[]};
 for(const t of [0,1.8,2.46,3.15,4,6.5,9]){
   const actors=hearthBarParty('booth',t,'','',0,t).cast;
   for(const a of actors.filter(a=>a.boothPortrait)){
     let coat;
     renderer.mesh=(key,build,pos,scale,basis,material)=>{
       if(key.startsWith('arrival uniform '))coat={pos,scale,basis,line:material.jawLine};
       if(!key.startsWith('arrival head '))return;
       const skin=new DeckJointSkin(build());
       const {p}=skin.pose(material.neck,1,material.performance);
       // Compare shadow anchors with the corresponding mesh vertices,
       // including head roll, counter-rotation and the jaw pose.
       const {line}=coat;
       if(t===4){
         // At the painted pose the stored light must cancel the live
         // shadow, including the high edge where the chin nearly touches.
         const shirt=Landmarks.hearthCoat(a.role,true);
         for(let j=0;j<shirt.e.length;j++)if(shirt.e[j]===-14){
           const light=boothJawLight(line,...shirt.p.slice(3*j,3*j+3));
           if(Math.abs(light/shirt.panelUV[3*j+2]-1)>.002)throw Error(a.role+' double shadow');
         }
       }
       for(const [id,start] of [[1169,3],[3317,6]]){
         const i=3*(skin.rest.headFaces||hearthHeadFaces).indexOf(id);
         const face=mountToWorld(p.slice(i,i+3),pos,basis,scale);
         const mark=mountToWorld(line.slice(start,start+3).map((x,i)=>x*coat.scale[i]),coat.pos,coat.basis,1);
         error[a.role]=Math.max(error[a.role],dist(face,mark));
       }
       motion[a.role].push(boothJawLight(line,0,1.363,.082));
     };
     arrivalActor(a,t);
   }
 }
 return {error,motion};
 })()`);
 for(const role of ['rook','kade']){
   assert.ok(error[role]<.002,JSON.stringify(error));
   const light=motion[role];
   assert.ok(Math.max(...light)-Math.min(...light)>.05,JSON.stringify(light));
   assert.ok(light.every(x=>x>=.60&&x<=1));
 }
});

test('ceramic shoulder caps share normals across the dome and keep the trim off the painted skin',()=>{
 const {run}=game({startFree:false});
 const result=run(`[-1,1].map(side=>{
   const plate=Landmarks.boothSleeve('sleeve','kade',side).plate,edges=new Map();
   let smooth=0,paint=0,rim=0;
   for(let k=0;k<plate.e.length;k++){
     const i=k*3,weight=plate.panelUV[i+2];
     if(plate.uv[k*2]==null){
       if(weight!==0)throw Error('Ceramic mapped onto a fitting');
       rim++;
       continue;
     }
     const n=plate.n.slice(i,i+3),id=plate.p.slice(i,i+3).join(',');
     if(edges.has(id)){
       if(V.dot(edges.get(id),n)<.9999)throw Error('Split normal at '+id);
       smooth++;
     }
     if(weight>.7)paint++;
     edges.set(id,n);
   }
   return {smooth,paint,rim};
 })`);
 for(const fit of result)assert.ok(fit.paint>0&&fit.smooth>0&&fit.rim>0,JSON.stringify(fit));
});

test('Kade’s shoulder plates clear the upper harness as she leans over the table',()=>{
 const {run}=game({startFree:false});
 const frames=run(`(()=>{
   const out=[];
   for(const t of [0,.8,1.5,2.5,4,6,8,11,15]){
     const actor=hearthBarParty('booth',t,'','',0,t).cast.find(a=>a.role==='kade');
     let coat;
     const clearances=[];
     renderer.mesh=(key,build,pos,scale,basis)=>{
       if(key==='arrival uniform kade bar')coat={m:build(),pos,scale,basis};
       if(!key.endsWith(' plate'))return;
       const side=key.includes('-1')?-1:1;
       const {p,e}=coat.m;
       let outer=0,inner=Infinity;
       for(let j=0;j<e.length;j++){
         if((e[j]===-5||e[j]===-6)&&p[3*j+1]>1.30)outer=Math.max(outer,side*p[3*j]);
       }
       // Undo the nonuniform stretch of the jacket, including the
       // shoulder lift. The plate moves in the upper arm's own frame.
       for(let j=0;j<build.p.length;j+=3){
         const vertex=mountToWorld(build.p.slice(j,j+3),pos,basis,scale);
         const v=V.sub(vertex,coat.pos);
         if(V.dot(v,coat.basis[1])/coat.scale[1]<1.30)continue;
         inner=Math.min(inner,side*V.dot(v,coat.basis[0])/coat.scale[0]);
       }
       clearances.push({t,side,inner,outer});
     };
     arrivalActor(actor,t);
     out.push(clearances);
   }
   return out;
 })()`);
 for(const pair of frames){
   assert.equal(pair.length,2);
   for(const fit of pair){
     assert.ok(fit.outer>.11&&fit.inner-fit.outer>.004&&fit.inner-fit.outer<.03,JSON.stringify(fit));
   }
 }
});

test('Booth fittings stay local to the two costume variants',()=>{
 const {run}=game({startFree:false});
 for(const role of ['kade','rook']){
   const testFit=run(`(()=>{
     const bar=Landmarks.hearthCoat('${role}',true),standard=Landmarks.hearthCoat('${role}');
     const count=(m,id)=>m.e.filter(x=>x===id).length;
     return [count(bar,-14),count(bar,-5),count(bar,-6),count(standard,-5),count(standard,-6)];
   })()`);
   const [neck,cloth,brass,otherCloth,otherBrass]=testFit;
   assert.ok(neck>0&&cloth>0&&brass>0,role);
   assert.equal(otherCloth+otherBrass,0);
 }
});

// Eight nearest skin samples at each MPFB joint in fit-crew-hands.py
// vertex order. Centroids approximate the axes of successive phalanges.
const fingerSamples=[
  [[1558,1483,1630,1639,1559,1638,1601,1593],[1551,1550,1554,1274,1549,1294,1295,1544],[830,838,811,814,808,770,885,835],[782,779,869,879,876,850,862,877]],
  [[1234,1230,1206,1259,1202,1204,1232,1237],[915,106,7,893,107,77,93,72],[186,927,183,185,82,60,909,83],[29,32,140,171,141,178,1082,55]],
  [[933,205,1093,358,1491,934,210,214],[359,347,237,1092,1109,296,267,329],[308,345,316,346,1108,354,1115,279],[247,221,361,224,351,332,363,352]],
  [[397,1247,972,1216,1356,1296,973,590],[533,547,488,460,459,529,478,539],[471,531,508,535,546,504,464,988],[413,553,416,524,555,563,525,544]],
  [[1231,1223,1011,588,1255,1224,1254,1226],[651,1023,582,1031,670,649,668,596],[727,700,1182,726,692,723,663,1178],[631,735,605,745,716,608,718,736]]
 ];

test('the five digit chains stay within the working curl through the mug grip',()=>{
 const {run}=game({startFree:false});
 const report=run(`(()=>{
 const groups=${JSON.stringify(fingerSamples)};
 return groups.map(finger=>{
  const max=[0,0,0];
  for(let step=0;step<=60;step++){
   const nodes=finger.map(ids=>[0,1,2].map(j=>ids.reduce((sum,i)=>sum+crewHandVertices[6*i+j]*(1-step/60)+crewCupHand[6*i+j]*step/60,0)/ids.length));
   const axis=nodes.map((p,i)=>V.unit(V.sub(p,nodes[i-1]||[0,0,0])));
   for(let j=0;j<3;j++)max[j]=Math.max(max[j],Math.acos(clamp(V.dot(axis[j],axis[j+1]),-1,1))*180/Math.PI);
  }
  return max;
 });
 })()`);
 for(const [i,angles] of report.entries()){
   const limits=i===0?[50,55,75]:[90,100,80];
   for(let j=0;j<3;j++)assert.ok(angles[j]<=limits[j],i+' '+JSON.stringify(angles));
 }
});

test('the fitted grip preserves all five fingertip lengths through half bend',()=>{
 const {run}=game({startFree:false});
 const report=run(`(()=>{
 const m=Landmarks.boothCupHand(),index=new Map(m.skinFaces.map((id,i)=>[id,i]));
 const skin=new DeckJointSkin(m),groups=${JSON.stringify(fingerSamples)};
 const metrics=groups.map(()=>({angles:[0,0,0],min:Infinity,max:0}));
 for(let step=0;step<=61;step++){
   const weight=step===61?0:step/60;
   const {p}=skin.pose([0,0,0,1],weight);
   if(step===61&&p.some((x,i)=>Math.abs(x-m.p[i])>1e-6))throw Error('Grip did not reopen');
   groups.forEach((finger,i)=>{
     const nodes=finger.map(ids=>[0,1,2].map(k=>ids.reduce((s,id)=>s+p[3*index.get(id)+k],0)/ids.length));
     const axis=nodes.map((p,i)=>V.unit(V.sub(p,nodes[i-1]||[0,0,0])));
     const sample=metrics[i],length=dist(nodes[3],nodes[2]);
     sample.min=Math.min(sample.min,length);
     sample.max=Math.max(sample.max,length);
     for(let j=0;j<3;j++)sample.angles[j]=Math.max(sample.angles[j],Math.acos(clamp(V.dot(axis[j],axis[j+1]),-1,1))*180/Math.PI);
   });
 }
 return metrics;
 })()`);
 for(const [i,{angles,min,max}] of report.entries()){
   const limits=i===0?[50,55,75]:[90,100,80];
   for(let j=0;j<3;j++)assert.ok(angles[j]<=limits[j],i+' '+JSON.stringify(angles));
   // The final two clusters follow the distal segment. A straight
   // interpolation pinched the middle one from 24 to 11 mm.
   const minimum=[.030,.020,.020,.020,.016][i];
   assert.ok(min>minimum&&max-min<(i===0?.001:.004),JSON.stringify({i,min,max}));
 }
});

test('nail beds and free edges stay bound to each digit through the grip and both crossed poses',()=>{
 const {run}=game({startFree:false});
 const {counts,far,errors}=run(`(()=>{
   const tips=${JSON.stringify(fingerSamples.map(chain=>chain[3]))};
   const centers=tips.map(ids=>[0,1,2].map(k=>ids.reduce((s,id)=>s+crewHandVertices[6*id+k],0)/ids.length));
   const counts=centers.map(()=>[0,0]);
   let far=0;
   for(let id=0;id<crewNails.length/2;id++){
     if(!crewNails[2*id])continue;
     const distances=centers.map(p=>Math.hypot(...p.map((v,k)=>v-crewHandVertices[6*id+k])));
     const d=Math.min(...distances),group=counts[distances.indexOf(d)];
     far=Math.max(far,d);
     if(crewNails[2*id]>127)group[0]++;
     if(crewNails[2*id+1]>31)group[1]++;
   }
   let errors=0;
   for(const mesh of [Landmarks.boothCupHand(),Landmarks.crossedHand(-1),Landmarks.crossedHand(1)]){
     const seen=new Set();
     for(let i=0;i<mesh.skinFaces.length;i++){
       const id=mesh.skinFaces[i];
       for(let k=0;k<2;k++){
         const value=mesh.c[3*i+1+k];
         if(!(value>=0&&value<=1))errors++;
         if(id<crewNails.length/2&&Math.abs(value-crewNails[2*id+k]/255)>1e-6)errors++;
       }
       seen.add(id);
     }
     for(let id=0;id<crewNails.length/2;id++)if(crewNails[2*id]&&!seen.has(id))errors++;
   }
   return {counts,far,errors};
 })()`);
 assert.equal(errors,0);
 assert.ok(far<=160,'each nail stays within 16 mm of the fingertip');
 for(const [bed,edge] of counts)assert.ok(bed>=4&&edge>=2);
});

test('the crossed hands keep the baked contact pose and rounded finger pads',()=>{
 const {run}=game({startFree:false});
 const result=run(`(()=>{
   const pts=[];
   for(let i=0;i<kadeLowerHand.length;i+=6)pts.push(kadeLowerHand.slice(i,i+3).map(x=>x/10));
   // Sample the last seven millimetres of each resting finger in its own lane.
   const thickness=[-31,0,22,44].map(x=>{
     const lane=pts.filter(p=>Math.abs(p[0]-x)<8);
     const end=Math.max(...lane.map(p=>p[2]));
     const y=lane.filter(p=>p[2]>=end-7).map(p=>p[1]);
     return Math.max(...y)-Math.min(...y);
   });
   const coverage=[[kadeUpperLight,kadeUpperHand],[kadeLowerLight,kadeLowerHand],[crewGripLight,crewCupHand]].map(([light,mesh])=>
     light.length*6===mesh.length&&
     light.every(x=>x>0&&x<=255)&&Math.min(...light)<175&&Math.max(...light)===255);
   let error=0,count=0,alignment=1,hover=0;
   for(let j=0;j<=240;j++){
     const forearms={};
     const t=j/60,actor=hearthBarParty('booth',t,'','',0,t).cast.find(a=>a.role==='kade');
     renderer.mesh=(key,b,p,s,a)=>{
       if(key.startsWith('arrival forearm kade')){
         const side=key.includes('kade-1')?-1:1;
         forearms[side]=a[1];
         if(t>=2.5&&j%15===0){
           let lowest=Infinity;
           for(let i=0;i<b.p.length;i+=3){
             const [x,y]=mountToWorld(b.p.slice(i,i+3),p,a,s);
             if(x<actor.tableEdge)lowest=Math.min(lowest,y);
           }
           hover=Math.max(hover,lowest-.780);
         }
       }
       if(!key.startsWith('resting hand crossed '))return;
       const side=key.endsWith('-1')?-1:1,pose=kadePalms[side];
       alignment=Math.min(alignment,-V.dot(forearms[side],a[2]));
       const axes=V.basis(pose.yaw,pose.pitch);
       const gap=dist(mountToWorld([0,0,.085],p,a,s),actor.grips(side));
       error=Math.max(error,gap,...a.map((v,i)=>dist(v,axes[i])));
       count++;
     };
     arrivalActor(actor,t);
   }
   return {thickness,coverage,error,count,alignment,hover};
 })()`);
 assert.ok(result.thickness.every(mm=>mm>8&&mm<17),JSON.stringify(result.thickness));
 assert.ok(result.coverage.every(Boolean));
 assert.equal(result.count,482);
 assert.ok(result.alignment>Math.cos(Math.PI/8),String(result.alignment));
 assert.ok(result.hover<.003,String(result.hover));
 assert.ok(result.error<.00001,String(result.error));
});

test('Kade’s fingertips settle individually as both arms slide across the table',()=>{
 const {run}=game({startFree:false});
 const frames=run(`(()=>{
   const groups=${JSON.stringify(fingerSamples)};
   const hands=[kadeUpperHand,kadeLowerHand].map((v,i)=>{
     const vertices=Array.from({length:v.length/6},(_,k)=>[(i?1:-1)*v[k*6],v[k*6+1],v[k*6+2]].map(x=>x*.0001));
     const fingers=groups.map(f=>f.map(ids=>[0,1,2].map(j=>ids.reduce((n,id)=>n+vertices[id][j],0)/ids.length)));
     return fingers.map(f=>{
       const axes=f.map((p,j)=>V.unit(V.sub(p,f[j-1]||[0,0,0])));
       const angles=axes.slice(1).map((a,j)=>Math.acos(clamp(V.dot(a,axes[j]),-1,1))*180/Math.PI);
       return {angles,pad:vertices.filter(p=>dist(p,f[3])<.014)};
     });
   });
   return [0,.75,1.46,1.78,2.02,2.28,2.48,4].map(t=>{
     const frame={};
     renderer.mesh=(key,b,p,s,a)=>{
       if(!key.startsWith('resting hand crossed '))return;
       const hand=key.endsWith('-1')?0:1;
       frame[hand]=hands[hand].map(({angles,pad})=>{
         const height=Math.min(...pad.map(q=>mountToWorld(q,p,a,s)[1]));
         return {angles,mm:(height-.780)*1000};
       });
     };
     arrivalActor(hearthBarParty('booth',t,'','',0,t).cast.find(a=>a.role==='kade'),t);
     return frame;
   });
 })()`);
 for(const frame of frames)for(const hand of [0,1]){
   for(const [i,{mm,angles}] of frame[hand].entries()){
     const detail=JSON.stringify({hand,i,mm,angles});
     // The upper thumb rests on the lower hand. The small finger
     // stops just above the table while the central pads bear weight.
     const limits=i===0?[50,55,75]:[90,100,80];
     assert.ok(angles.every((a,j)=>a<=limits[j]),detail);
     assert.ok(mm>=0&&mm<(hand?3:[32,5,3,3,12][i]),detail);
   }
 }
});

test('spine, neck, shoulders, hip, knee and ankle remain in range throughout the bar visit',()=>{
 const {run}=game({startFree:false});
 const result=run(`(()=>{
  const d=180/Math.PI,angle=(a,b)=>Math.acos(clamp(V.dot(a,b),-1,1))*d;
  let minHeight=1,maxHeel=0,poses=0;
  const boots={};
  for(const place of ['entrance','counter','aisle','booth']){
   for(let i=0;i<=60*(place==='entrance'?1:place==='counter'?16:place==='booth'?13:7);i++){
    const t=i/60;
    const speaker=place==='counter'?'Olin Marr':'Kade';
    const room=hearthBarParty(place,t,speaker,hearthCounterLines.concern[1],t,t);
    for(const actor of room.cast){
     const role=actor.role,bar=actor.boothPortrait?' bar':'',booth=actor.boothPortrait?' booth':'';
     const parts={};
     renderer.mesh=(k,build,pos,scale,basis)=>{parts[k]={pos,scale,basis}};
     arrivalActor(actor,t);
     const body=parts['arrival uniform '+role+bar].basis,head=parts['arrival head '+role+booth].basis,root=V.basis(actor.yaw);
     function check(key,v){
      const [low,high]=crewMotion[key];
      if(!Number.isFinite(v)||v<low-.05||v>high+.05)throw Error([role,place,t,key,v].join(' '));
     }
     check('spine',angle(body[1],root[1]));
     check('spineYaw',Math.atan2(V.dot(body[2],root[0]),V.dot(body[2],root[2]))*d);
     check('neckYaw',Math.atan2(V.dot(head[2],body[0]),V.dot(head[2],body[2]))*d);
     check('neckPitch',Math.asin(V.dot(head[2],body[1]))*d);
     check('neckRoll',Math.asin(V.dot(head[0],body[1]))*d);
     for(const s of [-1,1]){
      const part=k=>parts['arrival '+k+' '+role+s+bar];
      const thigh=part('thigh').basis,shin=part('shin').basis,boot=part('boot');
      const arm=parts['arrival sleeve '+role+s+booth].basis;
      check('hipSide',Math.asin(-s*V.dot(thigh[1],root[0]))*d);
      check('ankleSide',Math.asin(V.dot(shin[1],boot.basis[0]))*d);
      check('hip',Math.atan2(-V.dot(thigh[1],root[2]),V.dot(thigh[1],root[1]))*d);
      check('knee',angle(thigh[1],shin[1]));
      check('ankle',Math.atan2(V.dot(shin[1],boot.basis[2]),V.dot(shin[1],boot.basis[1]))*d);
      check('shoulder',Math.atan2(-V.dot(arm[1],body[2]),V.dot(arm[1],body[1]))*d);
      check('abduction',Math.asin(-s*V.dot(arm[1],body[0]))*d);
      const hand=parts['Marr hand '+s]||parts['resting hand '+s]||parts['resting hand crossed '+s]||parts['resting hand oak '+s]||parts['booth walking hand '+s]||parts['booth cup grip'];
      const fore=parts['arrival forearm '+role+s+(actor.barCollar&&s===1?' rolled':booth)].basis;
      const hinge=V.unit(V.cross(arm[1],fore[1])),axis=V.mul(fore[1],-1);
      check('elbow',angle(arm[1],fore[1]));
      check('shoulderRoll',angle(V.mul(arm[0],-1),hinge));
      // The family in the distance have rigid hands built into their cuffs.
      if(role!=='father'&&role!=='daughter'){
        const transverse=swingDeckBone([hand.basis[0],hand.basis[2]],axis)[0];
        check('wristBend',angle(axis,hand.basis[2]));
        check('wristSide',90-angle(axis,hand.basis[0]));
        check('forearmRoll',angle(V.mul(V.cross(axis,hinge),s),transverse));
      }
      if(role==='bartender'){
        boots[s]??=boot.pos;
        if(dist(boots[s],boot.pos)>1e-6)throw Error('boot slide');
        const palm=mountToWorld([0,0,.085],hand.pos,hand.basis,hand.scale);
        if(dist(palm,actor.grips(s))>1e-6)throw Error('palm missed counter');
      }
      const ankle=mountToWorld([0,-.405,0],part('shin').pos,shin,boot.scale);
      if(dist(ankle,boot.pos)>.001)throw Error([role,place,t,'ankle gap',dist(ankle,boot.pos)].join(' '));
      const toe=mountToWorld([0,-.128,.170],boot.pos,boot.basis,boot.scale);
      const heel=mountToWorld([0,-.128,-.052],boot.pos,boot.basis,boot.scale);
      minHeight=Math.min(minHeight,toe[1],heel[1]);
      maxHeel=Math.max(maxHeel,heel[1]-toe[1]);poses++;
    }
    }
   }
  }
  return {minHeight,maxHeel,poses};
 })()`);
 assert.ok(result.minHeight>0&&result.maxHeel>.05&&result.poses>25000,JSON.stringify(result));
});

test('neutral Hearth fittings keep shared geometry intact and stand on the same floor',()=>{
 const {run}=game({startFree:false});
 assert.throws(()=>run('hearthRestActor("unknown")'),/No neutral fitting/);
 const sample=run(`role=>{
   const actor=hearthRestActor(role);
   const original=role==='bartender'?Landmarks.deckHead(role):Landmarks.boothHead(role);
   const originalHead=original.p.slice(),originalHand=Landmarks.restingCrewHand(1);
   const before=originalHand.p.slice();
   function collect(){
     const parts=new Map();
     renderer.mesh=(name,build,pos,scale,basis,material)=>{
       if(!name.startsWith('fitting '))throw Error('Shared production key '+name);
       const m=typeof build==='function'?build():build;
       parts.set(name.slice(8),{m,pos,basis,scale,material});
     };
     arrivalActor(actor,0);
     return parts;
   }
   const first=collect(),again=collect();
   const find=key=>Array.from(first).find(([s])=>s.startsWith(key))[1];
   const head=find('arrival head '),a=find('arrival boot '+role+'-1'),b=find('arrival boot '+role+'1');
   const left=find('resting hand neutral '+role+'-1'),right=find('resting hand neutral '+role+'1');
   const same=(a,b)=>a.length===b.length&&a.every((x,i)=>x===b[i]);
   for(const [name,{m,pos,basis}] of first){
     const v=again.get(name);
     if(!same(m.p,v.m.p)||!same(m.n,v.m.n)||!same(v.pos,pos)||!same(v.basis.flat(),basis.flat()))throw Error('Unstable '+name);
     if(!m.p.every(Number.isFinite)||!m.n.every(Number.isFinite)||m.p.length!==m.n.length)throw Error('Invalid geometry '+name);
   }
   return {
     unchanged:same(originalHead,original.p)&&same(before,originalHand.p),
     jaw:head.material.jaw,
     forward:head.basis[2][2],
     level:Math.abs(a.pos[1]-b.pos[1])+Math.abs(a.pos[2]-b.pos[2]),
     symmetry:Math.abs(left.pos[0]+right.pos[0])+Math.abs(left.pos[1]-right.pos[1]),
     palm:left.basis[1][0]*right.basis[1][0],
     belowWaist:Math.max(left.pos[1],right.pos[1])<find('arrival trouser seat ').pos[1],
     crown:head.pos[1]+head.scale*head.m.p.reduce((v,q,i)=>i%3===1?Math.max(v,q):v,0)
   };
 }`);
 for(const role of ['rook','kade','bartender']){
   const s=sample(role);
   assert.ok(s.unchanged,role+' changed a source mesh');
   assert.equal(s.jaw,0);
   assert.ok(s.forward>.9999&&s.level<1e-6&&s.symmetry<1e-6,role+' standing alignment');
   assert.ok(s.palm<-.85&&s.belowWaist,role+' wrist frames');
   assert.ok(s.crown>1.68&&s.crown<1.84,role+' changed scale');
 }
});
