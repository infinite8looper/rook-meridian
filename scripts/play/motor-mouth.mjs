import {game} from '../game-vm.mjs';
// Work in study millimetres. The two lip margins almost touch at rest.
// Classify along the actual skin edges from either side of the opening.
// A height test at the lip centre cuts across the curved seam at the sides.
export function lipMargins(role,verts,labels,indices,joints){
 const [x,y,z]=joints['face-13'],n=verts.length/10,head=labels.indexOf(labels.includes('head')?'head':'skin');
 const links=new Map(),upper=[],lower=[],side=new Int8Array(n),queue=[];
 for(let i=0;i<n;i++){
  const k=i*10;
  if(verts[k+9]!==head)continue;
  const u=verts.readInt16LE(k)*.1-x,h=verts.readInt16LE(k+2)*.1-y;
  if(Math.abs(u)>(role==='kade'?19:24)||Math.abs(h+2.5)>10||verts.readInt16LE(k+4)*.1<z-30)continue;
  links.set(i,[]);
  if(h>.75||h< -6){side[i]=h>.75?1:-1;queue.push(i)}
 }
 for(let j=0;j<indices.length;j+=3){
  const a=indices[j],b=indices[j+1],c=indices[j+2];
  links.get(a)?.push(b,c);links.get(b)?.push(c,a);links.get(c)?.push(a,b);
 }
 for(const i of queue)for(const k of links.get(i)){
  if(side[k]||!links.has(k))continue;
  side[k]=side[i];queue.push(k);
 }
 for(const [i] of links){
  if(!side[i])throw Error('Disconnected lip '+i);
  (side[i]>0?upper:lower).push(i);
 }
 return {upper,lower};
}

// Use the same CC0 MakeHuman source anatomy as the other speaking
// portraits. Fit in the actor's own millimetre frame, before posing.
// Entries are arch width scale, cutting edge height and enamel recession.
const seating={
 rook:[1.01,-4.9,4.1],kade:[.91,-5.1,6.4],
 clerk:[.96,-4.9,6.0],fitter:[1.02,-5.2,6.1],
 senet:[.91,-5.0,6.2],nell:[.94,-5.0,6.1]
};
let anatomy;
export function oralCavity(role,joints,emit){
 const [x,y,z]=joints['face-13'],[span,edge,depth]=seating[role];
 const {v,faces}=anatomy??=game()('({v:crewMouthVertices,faces:crewMouthFaces})');
 const surface=['mouth-upper','mouth-lower','mouth-tongue'];
 const parts=surface.map(()=>({})),points=[],tones=[];
 const sat=u=>Math.min(1,Math.max(0,u));
 for(let i=0;i<v.length;i+=13){
  const u=v[i]*.1,h=v[i+1]*.1-60,d=v[i+2]*.1-111.5,t=v[i+12];
  // Seat the lower incisors behind the cutting edge at rest. Keep
  // the root of the tongue back in the throat as the mandible opens.
  points.push([x+u*span,y+edge+h-(t===1?2:t===2?6+.31*Math.max(0,h+2):0),
   z-depth+d*span-(t===1?(role==='kade'?4:1.4):0)]);
  const front=sat(1+d/37),aperture=1-.76*sat((Math.abs(u)-9)/16);
  const lit=(.58+.42*sat((v[i+5]+150)/1100))*aperture;
  const color=t===2?[136,57,61]:t===1?[194,172,154]:[235,223,204];
  const dorsum=.34+.97*sat(1+(d+14)/18);
  const groove=1-.29*Math.exp(-u*u/6);
  const bounce=t===2?dorsum*groove:t===1?.22+.53*front:.47+.49*front;
  const shade=t===2?1:1-.57*sat(((t===1?-h:h)-2.1)/7);
  tones.push(color.map(c=>Math.round(c*lit*bounce*shade)));
 }
 for(let i=0;i<faces.length;i+=3){
  const idx=faces.slice(i,i+3),t=v[idx[0]*13+12];
  emit(surface[t],idx.flatMap(j=>points[j]),idx.flatMap(j=>tones[j]),parts[t],idx);
 }
 // Build the throat, cheek walls and gingiva separately from the teeth.
 function patch(label,cols,rows,point,color){
  const part={},vertices=[],colors=[];
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
   vertices.push(point(i/cols,j/rows));colors.push(color(i/cols,j/rows));
  }
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
   const k=j*(cols+1)+i;
   for(const idx of [[k,k+1,k+cols+2],[k,k+cols+2,k+cols+1]])
    emit(label,idx.flatMap(a=>vertices[a]),idx.flatMap(a=>colors[a]),part,idx);
  }
 }
 patch('mouth',32,10,(u,h)=>[x+(u-.5)*50*span,y-24+36*h,z-43+7*(2*u-1)**4],
  (u,h)=>[36-22*h,10-5*h,14-7*h]);
 // The mouth corners curve into the cheeks, in front of the molars.
 // Recede below the lower lip and follow the inside of the dental arch.
 for(const side of [-1,1]){
  patch('mouth',18,14,(u,h)=>{
   const drop=1-h;
   const front=(role==='kade'?11:8)+drop**3*12;
   return [x+side*span*(14+8*Math.sin(u*1.57)),y-23+29*h,
    z-front-(42-front)*u];
  },(u,h)=>[54,19,22].map(c=>c*(1-.68*u)*(.74+.26*Math.sin(h*Math.PI))));
 }
 for(const top of [false,true]){
  patch(top?'mouth-upper':'mouth-lower',36,5,(u,h)=>{
   const a=(u-.5)*3;
   return [x+25*span*Math.sin(a),y+edge+(top?8+9*h:-17+9*h),z-depth-(top?3:8)-27*span*(1-Math.cos(a))];
  },(u,h)=>[92,33,38].map(c=>c*(.71+.21*(top?1-h:h))));
 }
}
