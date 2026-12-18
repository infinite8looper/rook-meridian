// Mouth shapes drive the fitted jaw, lips and tongue separately. A recording can
// put a loud closure next to a quiet vowel, so amplitude alone cannot choose a pose.
// Columns: jaw hinge, lip rounding, lip spread, lip pressure, labiodental tuck, tongue tip.
const senetArticulation={
 SIL:[0,0,0,0,0,0],
 MBP:[0,0,0,.70,0,0], FV:[.11,0,.08,.03,.95,0],
 TH:[.23,0,0,0,0,.96], S:[.12,.05,.47,0,0,.39],
 CH:[.19,.47,0,0,0,.38], TD:[.17,0,.09,0,0,.88],
 L:[.26,0,.12,0,0,.94], KG:[.30,0,0,0,0,0],
 W:[.17,.96,0,0,0,0], R:[.25,.51,0,0,0,.09],
 EE:[.23,0,.86,0,0,0], EH:[.46,0,.56,0,0,0],
 AA:[.67,.04,.09,0,0,0], AE:[.62,0,.43,0,0,0],
 AO:[.48,.74,0,0,0,0], AH:[.39,0,.08,0,0,0],
};
const senetPhoneFamily={
 SIL:'SIL',M:'MBP',B:'MBP',P:'MBP',F:'FV',V:'FV',DH:'TH',TH:'TH',
 S:'S',Z:'S',CH:'CH',JH:'CH',SH:'CH',T:'TD',D:'TD',N:'TD',L:'L',
 K:'KG',G:'KG',NG:'KG',HH:'AH',W:'W',UW:'W',R:'R',ER:'R',
 IH:'EE',IY:'EE',EH:'EH',AE:'AE',AA:'AA',AO:'AO',AH:'AH',
 AY:'AA',AW:'AA',EY:'EH',OW:'AO'
};
const senetDiphthongEnd={AY:'EE',AW:'W',EY:'EE',OW:'W'};
function senetPhoneShape(index,time){
 const [at,phone]=senetDoorPhones[index],start=at*.01;
 const end=(senetDoorPhones[index+1]?.[0]??senetDoorSeconds*100)*.01;
 const first=senetArticulation[senetPhoneFamily[phone]],second=senetArticulation[senetDiphthongEnd[phone]];
 if(!second)return first;
 const shift=smoothStep(clamp(((time-start)/(end-start)-.24)/.64,0,1));
 return first.map((value,i)=>value+(second[i]-value)*shift);
}
function senetDoorPerformance(time,take){
 let index=0;
 while(index+1<senetDoorPhones.length&&senetDoorPhones[index+1][0]*.01<=time)index++;
 const shape=senetPhoneShape(index,time).slice();
 // Short overlaps anticipate consonants. Brief stops reach their target at
 // mid-phone; otherwise the mouth would never close during the B in 'nobody'.
 const boundary=i=>(senetDoorPhones[i]?.[0]??senetDoorSeconds*100)*.01;
 for(const neighbor of [index-1,index+1]){
  if(neighbor<0||neighbor>=senetDoorPhones.length)continue;
  const cut=boundary(Math.max(index,neighbor)),left=cut-boundary(Math.max(index,neighbor)-1);
  const right=boundary(Math.max(index,neighbor)+1)-cut;
  const radius=Math.min(.057,left*.48,right*.48);
  if(radius<=0||Math.abs(time-cut)>=radius)continue;
  const mix=.5*smoothStep(1-Math.abs(time-cut)/radius),other=senetPhoneShape(neighbor,time);
  for(let i=0;i<shape.length;i++)shape[i]+=(other[i]-shape[i])*mix;
 }
 const tail=smoothStep(clamp((senetDoorSeconds-time)/.14,0,1));
 const [jaw,round,spread,press,bite,tongue]=shape;
 const energy=recordedJaw(take,time);
 const blink=(at,down,up)=>time<at?smoothStep(clamp((time-at+down)/down,0,1)):1-smoothStep(clamp((time-at)/up,0,1));
 return {jaw:jaw*(.65+.35*energy)*tail,round:round*tail,spread:spread*tail,press:press*tail,
  bite:bite*tail,tongue:tongue*tail,blink:Math.max(blink(1.19,.070,.132),blink(5.42,.085,.152))};
}

// The donor deltas use indexed vertices. Expand just the affected corners into
// the drawing buffer. Both renderers use this same position and normal sample.
class SenetFacePose {
 constructor(mesh){
  this.base=mesh.speechShape;
  const size=this.base.length, affected=new Set(),byIndex=new Set(),channels={};
  const width=mesh.faceFit[0],depth=mesh.faceFit[1];
  for(const [name,rows] of Object.entries(senetExpressionShapes)){
   const delta=[];
   for(let i=0;i<rows.length;i+=7){
    byIndex.add(rows[i]);
    delta.push(rows[i]*6,.0001*width*rows[i+1],.0001*rows[i+2],.0001*depth*rows[i+3],
     .001/width*rows[i+4],.001*rows[i+5],.001/depth*rows[i+6]);
   }
   channels[name]=Float32Array.from(delta);
  }
  this.channels=channels;
  this.expanded=[];
  for(let i=0;i<hearthHeadFaces.length;i++){
   const index=hearthHeadFaces[i];
   if(byIndex.has(index)){this.expanded.push(i*6,index*6);affected.add(i*6)}
  }
  this.tongue=[];
  for(let i=0;i<crewMouthFaces.length;i++){
   const source=crewMouthFaces[i]*13;
   if(crewMouthVertices[source+12]!==2)continue;
   const weight=smoothStep(clamp((crewMouthVertices[source+2]-.073*10000)/350,0,1));
   if(weight){const offset=(hearthHeadFaces.length+i)*6;this.tongue.push(offset,weight);affected.add(offset)}
  }
  this.jaw=[];
  for(let i=0;i<size;i+=6){
   if(this.base[i]||this.base[i+1]||this.base[i+2]||this.base[i+3]||this.base[i+4]||this.base[i+5]){
    this.jaw.push(i);affected.add(i);
   }
  }
  this.smile=mesh.smile;
  if(this.smile)for(let i=0;i<this.smile.length;i+=7)affected.add(this.smile[i]);
  this.active=Int32Array.from(affected);this.unique=new Float32Array(hearthHeadVertices.length/8*6);
  this.buffer=new Float32Array(size);
  this.weights={jaw:0,round:0,spread:0,press:0,bite:0,tongue:0,blink:0};
  if(this.smile)this.weights.smile=0;
  this.revision=0;
 }
 sample(pose){
  const {buffer,base,unique}=this;
  let changed=false;
  for(const name in this.weights){
   const value=pose[name]||0;
   if(this.weights[name]!==value){this.weights[name]=value;changed=true}
  }
  // A sustained closure or sentence break can span several render frames.
  if(!changed)return buffer;
  this.revision++;
  unique.fill(0);buffer.fill(0);
  for(const [name,rows] of Object.entries(this.channels)){
   const weight=pose[name];
   if(!weight)continue;
   for(let i=0;i<rows.length;i+=7)for(let k=0;k<6;k++)unique[rows[i]+k]+=weight*rows[i+k+1];
  }
  for(let i=0;i<this.expanded.length;i+=2){
   const at=this.expanded[i],source=this.expanded[i+1];
   for(let k=0;k<6;k++)buffer[at+k]=unique[source+k];
  }
  for(const at of this.jaw)for(let k=0;k<6;k++)buffer[at+k]+=pose.jaw*base[at+k];
  if(this.smile&&pose.smile)for(let i=0;i<this.smile.length;i+=7){
   const at=this.smile[i];
   for(let k=0;k<6;k++)buffer[at+k]+=pose.smile*this.smile[i+1+k];
  }
  if(pose.tongue)for(let i=0;i<this.tongue.length;i+=2){
   const at=this.tongue[i],w=pose.tongue*this.tongue[i+1];
   buffer[at+1]+=.0045*w;buffer[at+2]+=.006*w;
  }
  return buffer;
 }
}
