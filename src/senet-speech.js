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
 SIL:'SIL',Y:'EE',UH:'AO',M:'MBP',B:'MBP',P:'MBP',F:'FV',V:'FV',DH:'TH',TH:'TH',
 S:'S',Z:'S',CH:'CH',JH:'CH',SH:'CH',ZH:'CH',T:'TD',D:'TD',N:'TD',L:'L',
 K:'KG',G:'KG',NG:'KG',HH:'AH',W:'W',UW:'W',R:'R',ER:'R',
 IH:'EE',IY:'EE',EH:'EH',AE:'AE',AA:'AA',AO:'AO',AH:'AH',
 AY:'AA',AW:'AA',EY:'EH',OW:'AO',OY:'AO'
};
const senetDiphthongEnd={AY:'EE',AW:'W',EY:'EE',OW:'W',OY:'EE'};
function senetPhoneShape(index,time,phones=senetDoorPhones,seconds=senetDoorSeconds,jawDelay=0){
 const [at,phone]=phones[index],start=at*.01;
 const end=(phones[index+1]?.[0]??seconds*100)*.01;
 const first=senetArticulation[senetPhoneFamily[phone]],second=senetArticulation[senetDiphthongEnd[phone]];
 if(!second)return first;
 const glide=t=>smoothStep(clamp(((t-start)/(end-start)-.24)/.64,0,1));
 const lips=glide(time),jaw=jawDelay?glide(time-jawDelay):lips;
 return first.map((value,i)=>value+(second[i]-value)*(i===0?jaw:lips));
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

// Integrate neighbouring phones over a short interval. The lips anticipate
// the next sound while the heavier jaw follows through the end of a vowel.
// Compute from clip time alone so a skipped frame or resumed take lands on
// the same expression. Keep short lip closures legible between open vowels.
function boothArticulation({phones,seconds},time,energy){
 const shape=[0,0,0,0,0,0];
 let closure=0,jawSeal=0;
 const ramp=t=>smoothStep(clamp(t,0,1));
 const weight=(at,radius)=>ramp(.5+(at-time-.016)/(2*radius));
 for(let i=0;i<phones.length;i++){
  const [start,phone]=phones[i],a=start*.01,b=(phones[i+1]?.[0]??seconds*100)*.01;
  if(b<time-.09||phone==='SIL')continue;
  if(a>time+.12)break;
  const lips=weight(b,.068)-weight(a,.068);
  // The booth actors have a tighter resting lip seal. Give the open
  // vowel portion of each phone more hinge travel before blending.
  // Consonants, rounded glides and complete lip closures keep their timing.
  // A glide changes shape inside a single phone. Sample along it
  // rather than applying the current pose to its entire duration.
  const steps=senetDiphthongEnd[phone]?6:1;
  // In a closing diphthong the lips anticipate the glide before
  // the mandible follows. Otherwise the end of an M can mask almost
  // the entire open part of "mouth". Keep the lips on clip time.
  const delay=Math.min(.044,(b-a)*.29);
  for(let j=0;j<steps;j++){
   const start=a+j*(b-a)/steps,end=a+(j+1)*(b-a)/steps;
   const target=senetPhoneShape(i,(start+end)*.5,phones,seconds,delay);
   const opening=target[0],vowel=ramp((opening-.30)/.26);
   shape[0]+=(weight(end,.10)-weight(start,.10))*(opening+.255*vowel);
   const lipWeight=steps===1?lips:weight(end,.068)-weight(start,.068);
   for(let k=1;k<shape.length;k++)shape[k]+=lipWeight*target[k];
  }
  if(senetPhoneFamily[phone]==='MBP'){
   const shut=ramp((time-a+.075)/.075);
   closure=Math.max(closure,shut*ramp((b-time+.044)/.063));
   // The heavier jaw starts to close a few milliseconds before the lips.
   jawSeal=Math.max(jawSeal,ramp((time-a+.084)/.084)*ramp((b-time+.078)/.101));
  }
 }
 const [jaw,round,spread,press,bite,tongue]=shape;
 const fade=ramp(time/.065)*ramp((seconds-time)/.085),part=fade*(1-closure);
 // The upper lip lifts away from the fixed incisors as the jaw drops.
 // Relax that pull on rounded sounds and release it for a lip closure.
 const opening=jaw*(.65+.35*energy)*fade*(1-jawSeal);
 const lipRaise=ramp(opening/.58)*(.83+.17*spread)*(1-.68*round)*(1-.81*bite)*part;
 return {jaw:opening,lipRaise,round:round*part,spread:spread*part,
   press:Math.max(press,.70*closure)*fade,bite:bite*part,tongue:tongue*part};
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
  this.boothPortrait=mesh.boothPortrait;
  this.channels=channels;
  const faces=mesh.headFaces||hearthHeadFaces,mouth=mesh.mouthFaces||crewMouthFaces;
  const edges=mesh.faceEdges,baseCount=hearthHeadVertices.length/8;
  this.midpoints=[];
  if(edges)for(let i=0;i<edges.length;i+=2){
   const a=edges[i],b=edges[i+1],id=baseCount+i/2;
   if(byIndex.has(a)||byIndex.has(b)){
    byIndex.add(id);this.midpoints.push(id*6,a*6,b*6);
   }
  }
  this.expanded=[];
  for(let i=0;i<faces.length;i++){
   const index=faces[i];
   if(byIndex.has(index)){this.expanded.push(i*6,index*6);affected.add(i*6)}
  }
  this.tongue=[];
  for(let i=0;i<mouth.length;i++){
   const source=mouth[i]*13;
   if(crewMouthVertices[source+12]!==2)continue;
   const weight=smoothStep(clamp((crewMouthVertices[source+2]-.073*10000)/350,0,1));
   if(weight){const offset=(faces.length+i)*6;this.tongue.push(offset,weight);affected.add(offset)}
  }
  this.jaw=[];
  for(let i=0;i<size;i+=6){
   if(this.base[i]||this.base[i+1]||this.base[i+2]||this.base[i+3]||this.base[i+4]||this.base[i+5]){
    this.jaw.push(i);affected.add(i);
   }
  }
  this.fitted=['smile','brow','lipRaise'].filter(name=>mesh[name]).map(name=>[name,mesh[name]]);
  for(const [,rows] of this.fitted)for(let i=0;i<rows.length;i+=7)affected.add(rows[i]);
  this.lashBlink=mesh.lashBlink;
  if(this.lashBlink)for(let i=0;i<this.lashBlink.length;i+=7)affected.add(this.lashBlink[i]);
  this.active=Int32Array.from(affected);this.unique=new Float32Array((baseCount+(edges?.length||0)/2)*6);
  this.buffer=new Float32Array(size);
  this.weights={jaw:0,round:0,spread:0,press:0,bite:0,tongue:0,blink:0};
  for(const [name] of this.fitted)this.weights[name]=0;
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
   let weight=pose[name];
   if(!weight)continue;
   if(name==='blink'&&this.boothPortrait){
     // The neutral aperture is wider than the donor’s. As Rook
     // smiles the lower lid rises, shortening the closing stroke.
     weight*=this.boothPortrait===1?1.34-.235*(pose.smile||0):1.32;
   }
   if(name==='blink'&&this.lashBlink){
     const lashes=this.lashBlink;
     for(let i=0;i<lashes.length;i+=7)for(let k=0;k<3;k++)buffer[lashes[i]+k]=weight*lashes[i+k+1];
   }
   for(let i=0;i<rows.length;i+=7)for(let k=0;k<6;k++)unique[rows[i]+k]+=weight*rows[i+k+1];
  }
  for(let i=0;i<this.midpoints.length;i+=3){
   const at=this.midpoints[i],a=this.midpoints[i+1],b=this.midpoints[i+2];
   for(let k=0;k<6;k++)unique[at+k]=.5*(unique[a+k]+unique[b+k]);
  }
  for(let i=0;i<this.expanded.length;i+=2){
   const at=this.expanded[i],source=this.expanded[i+1];
   for(let k=0;k<6;k++)buffer[at+k]=unique[source+k];
  }
  for(const at of this.jaw)for(let k=0;k<6;k++)buffer[at+k]+=pose.jaw*base[at+k];
  for(const [name,rows] of this.fitted)if(pose[name])for(let i=0;i<rows.length;i+=7){
   const at=rows[i];
   for(let k=0;k<6;k++)buffer[at+k]+=pose[name]*rows[i+1+k];
  }
  if(pose.tongue)for(let i=0;i<this.tongue.length;i+=2){
   const at=this.tongue[i],w=pose.tongue*this.tongue[i+1];
   buffer[at+1]+=.0045*w;buffer[at+2]+=.006*w;
  }
  return buffer;
 }
}
