'use strict';

// Waystation Nine, defense grid. The last second of the approach is replayed
// at half speed. Origin is the center of the cruiser at impact. Keep the
// recording independent of the current system, contact list and effect pool.
function renderHomewardIsar(cue){
 const r=renderer,t=Math.max(0,cue.age),since=t-2.15;
 const dt=since*.5,age=Math.max(0,dt),center=V.mul(isarVector,dt*3.4);
 const yaw=Math.atan2(isarVector[0],isarVector[2]),pitch=Math.asin(isarVector[1]),basis=V.basis(yaw,pitch);
 const local=(x,y,z)=>mountToWorld([x,y,z],[0,0,0],basis,1);
 const eye=local(125,21,17);
 // A fixed tracking camera, with a slight delay before it widens its field
 // to follow the two pieces. The world and the horizon stay fixed in space.
 const widen=smoothStep(clamp((since-.14)/3.6,0,1));
 const aim=V.add(V.mul(center,.72),local(0,3.2-2*widen,-1-widen));
 const aspect=(r.canvas.clientWidth||r.canvas.width||1280)/(r.canvas.clientHeight||r.canvas.height||720);
 const camera=lookAt(eye,aim,2*Math.atan((.434+.165*widen)/Math.min(1.94,aspect)));
 const blasts=[];
 const burstAt=(delay,x,y,z,size,id)=>{
  const pos=V.add(local(x,y,z),V.mul(isarVector,delay*3.4));
  const event=havenBlast(delay,pos,size,id,dt);
  if(event)blasts.push(event);
 };
 burstAt(0,16,9,-2,33,3);
 burstAt(0,7,12,-15,26,7);
 burstAt(.41,9,3,9,18,1);
 burstAt(1.36,10,2,-23,13,5);
 camera.blastLight=detonationLight(blasts,eye);
 const key=V.unit(local(-.12,.74,-.42)),fill=V.unit(local(.53,-.27,.62));
 const hull={weight:1,ambient:[.054,.071,.093],rays:[
  {axis:key,rgb:[1.08,.9,.75]},{axis:fill,rgb:[.11,.19,.29]}]};
 if(!r.gl){
  hull.ambient=hull.ambient.map(Math.sqrt);
  for(const ray of hull.rays)ray.rgb=ray.rgb.map(v=>Math.sqrt(v)*.77);
 }
 const globe={weight:1,ambient:[.045,.067,.10],rays:[{axis:key,rgb:[.27,.43,.49]}]};
 r.fog=null;r.spaceDust=null;r.projectorContacts=null;r.projectorContact=null;r.canvasBody=null;r.riftDetail=null;
 r.begin(camera,'art/sky-liberty.webp','#99c4ee',prefs.quality,null,null,.17,
  {sample:pos=>V.len(pos)>1200?globe:hull},t);
 const hearth=planetSurfacePath({name:'Manhattan',texture:'terran'},'New York');
 r.mesh('large-planet',()=>sphereMesh(144,96),mountToWorld([-2550,-9420,4500],eye,lookAt(eye,[0,0,0]).basis,1),
  9000,V.basis(.1+t*.0008,.88),1,'#89b6d9',hearth);
 // Canvas needs the orbital surface pass before the close-up hull pass.
 // Left in the depth raster, the sphere would be painted as plain metal.
 if(!r.gl&&r.faces?.at(-1)?.mode===1)drawCanvasGlobe(r,r.faces.pop());

 if(dt<0){
  drawShip(35,center,22,basis,null,.8,r,false,false,t);
  // Reconstruct the five Vigil tracks, terminating them on the upper deck
  // instead of carrying the torpedoes through the armor to the model origin.
  for(const [i,slot] of isarStrikeSlots.entries()){
   const span=isarImpact-isarVolleyStart-i*.16;
   const offset=V.add(slot,[0,135-120*dt/(isarImpact-18),-310+1050*dt/(isarImpact-18)]);
   const target=i===0?local(4,13,-15):local(10,6,(i-2)*4);
   const direction=V.unit(V.sub(offset,target));
   const head=V.add(center,V.mix(target,offset,-dt/span));
   const tail=V.add(head,V.mul(direction,16));
   r.mesh('flying-missile-torpedo',()=>missileBody('torpedo'),head,.28,lookAt(head,V.add(center,target)).basis);
   r.beam(tail,head,'#ffa95c',.48);r.glow(head,'#ffedd4',2.35);
   r.beam(V.add(tail,V.mul(direction,14)),tail,'#a4502a',.12);
   for(let j=0;j<6;j++){
    const distance=4+3*j;
    const vapor=V.add(head,V.mul(direction,distance));
    r.card('vent-smoke/'+((i+j)%3),vapor,.74+.16*distance,i+2*j-.5*t,1,.29-.04*j);
   }
  }
 }else{
  // The grid camera briefly saturates at the bridge and the armor seam.
  // Both flares sit in front of the metal rather than behind its depth mask.
  if(age<.46){
   const flash=(1-age/.46)**3;
   r.glow(local(10,15,-15),'#fff1cf',71*flash);
   r.glow(local(19,10,-1),'#ffc38c',91*flash);
  }
  // Keep the bridge and aerials present through the flash. Rotate about
  // the sheared base and carry the cruiser's forward velocity into the ejecta.
  const root=[0,10,-14],spin=V.basis(yaw+.16*age,pitch+.23*age,-.47*age);
  const broken=V.add(center,local(-5*age,5.2*age,-5.5*age));
  const offset=V.sub(local(...root),mountToWorld(root,[0,0,0],spin,1));
  r.mesh('isar-bridge',()=>homewardIsarSection(0),V.add(broken,offset),22,spin);
  for(const side of [-1,1]){
   const pivot=local(0,0,side*21);
   const velocity=V.add(V.mul(isarVector,3.4),local(side*1.1,-side*1.8,side*3.8));
   const section=at=>{
    const axes=V.basis(yaw-side*at*.047,pitch-side*at*.062,side*at*.12);
    const pos=V.add(V.mul(velocity,at),V.sub(pivot,V.mul(axes[2],side*21)));
    return {pos,axes};
   };
   const {pos,axes}=section(age);
   r.mesh('isar-evidence-'+side,()=>homewardIsarSection(side),pos,22,axes);
   // The ruptured pressure lines vent into vacuum. Each puff coasts away
   // from its point of release, not along a fixed screen-space plume.
   for(let i=0;i<8;i++){
    const free=age-i*.24;if(free<=0)continue;
    const when=section(i*.24);
    const nozzle=V.add(when.pos,V.mul(when.axes[0],6+Math.sin(i)*2));
    const vent=mountToWorld([7+i%3,8+Math.cos(i)*2,-side*3],V.add(nozzle,V.mul(velocity,free)),when.axes,free);
    r.card('vent-smoke/'+(i%3),vent,4+free*9,side*(i*1.76+free*.23),side,
     .43*Math.min(1,free*5)*Math.exp(-.62*free));
   }
   const hot=V.add(pos,V.mul(axes[0],11));
   r.glow(hot,'#ff6d29',(12+Math.cos(t*14+side)*1.4)*Math.exp(-age*.37));
  }
  renderDetonations(r,blasts);
 }
 r.finish(true);
}

// The campaign wreck separates whole triangles by centroid. At this range
// that exposes the far side through long hull plates. Clip those plates at
// the actual break instead. The renderer caches both rigid sections.
function homewardIsarSection(side){
 const source=Models.ship(35),{p,n,c,e}=source;
 const out={p:[],n:[],c:[],e:[],surfaceTexture:source.surfaceTexture,materialScale:source.materialScale};
 for(let i=0;i<p.length;i+=9){
  // The bridge and its aerials were sheared away by the lead torpedo.
  const bridge=p[i+1]+p[i+4]+p[i+7]>1.02&&p[i+2]<-.3&&p[i+2]>-1.1;
  if(bridge!==(side===0))continue;
  if(side*p[i+2]<0&&side*p[i+5]<0&&side*p[i+8]<0)continue;
  const polygon=[];
  for(let j=0;j<3;j++){
   const a=i+j*3,b=i+((j+1)%3)*3,z=side*p[a+2],w=side*p[b+2];
   if(z>=0)polygon.push([p[a],p[a+1],p[a+2]]);
   if(z*w<0){
    const u=z/(z-w);
    polygon.push([p[a]+u*(p[b]-p[a]),p[a+1]+u*(p[b+1]-p[a+1]),0]);
   }
  }
  for(let j=2;j<polygon.length;j++)for(const v of [polygon[0],polygon[j-1],polygon[j]]){
   const soot=.23+.77*smoothStep(clamp(Math.abs(v[2])/.54,0,1));
   out.p.push(...v);out.n.push(n[i],n[i+1],n[i+2]);
   out.c.push(c[i]*soot,c[i+1]*soot,c[i+2]*soot);
   out.e.push(e[i/3]*.085);
  }
 }
 if(!side)return out;
 // Crush the edges of the exposed decks into a blackened bulkhead.
 // Alternating strips of emissive metal trace the ripped interior ribs.
 const ring=(i,s)=>{
  const a=Math.PI*i/24,profile=v=>Math.sign(v)*Math.abs(v)**.54;
  const x=profile(Math.cos(a)),y=profile(Math.sin(a));
  return [x*.72*s,.016+y*(.273-.092*Math.abs(x)**3)*s,
   side*(.055*(1-s)-.065*s*Math.sin(37*a)**2)];
 };
 const face=(a,b,d,hot)=>{
  const normal=V.unit(V.cross(V.sub(b,a),V.sub(d,a)));
  const flip=normal[2]*side>0,axis=flip?V.mul(normal,-1):normal;
  for(const v of flip?[a,d,b]:[a,b,d]){
   out.p.push(...v);out.n.push(...axis);
   out.c.push(...(hot?[.92,.24,.068]:[.19,.15,.12]));out.e.push(hot?.84:0);
  }
 };
 for(let i=0;i<48;i++){
  face([0,.016,.055*side],ring(i,.74),ring(i+1,.74),false);
  face(ring(i,.74),ring(i,1),ring(i+1,1),i%5===1);
  face(ring(i,.74),ring(i+1,1),ring(i+1,.74),i%7===3);
 }
 return out;
}
