// Join the three vertices of each new cross-section to the previous
// one. Close the underside too, so bends remain visible in profile.
function joinSection(triangles,i){
 triangles.push([i-5,i-4,i-1],[i-5,i-1,i-2],[i-4,i-3,i],[i-4,i,i-1],
  [i-3,i-5,i-2],[i-3,i-2,i]);
}

// Follow the centre and width of each Marr 03 lock. The original
// cross-section has two shoulders, two high points and a flat back.
// Carry the outer fibres in that moving frame, including the roots
// inside the cap, so a turn cannot detach a tuft from its parent.
export function marrCurls(locks){
 const {vertices:points}=locks,sections=12,stride=4*sections;
 if(!points.length||points.length%stride)throw Error('Unexpected Marr curl sections');
 const parts=Array.from({length:8},(_,tone)=>({
  name:'Marr • outer curls '+tone,kind:'hair',layer:'hair',groom:'curl',tone,
  vertices:[],triangles:[]
 }));
 const {sin,cos,PI}=Math;
 let seed=71034;
 const random=()=>((seed=seed*16807%2147483647)/2147483647);
 for(let p=0;p<points.length;p+=stride){
  const [x,y,z]=points[p];
  const temple=Math.min(1,Math.abs(x)/59)*Math.max(0,Math.min(1,(1669-y)/53));
  const lift=(1.88+random()*4.12)*(1-temple*.53);
  const count=y>1668||z>54?5:3;
  const phase=random()*2*PI;
  for(let j=0;j<count;j++){
   const s=(j+random())/count-.5;
   const silver=random()<.08+temple*.41;
   const {vertices,triangles}=parts[silver?7:Math.floor(random()*7)];
   const width=(silver?.095:.13)+random()*.15;
   const rise=lift*(.56+.57*random());
   const shift=phase+random()*2;
   for(let k=0;k<sections;k++){
    const t=k/(sections-1),q=p+4*k;
    const [a,b,c,d]=points.slice(q,q+4);
    const f=sin(t*PI);
    const across=s+.31*sin(shift+t*5.3);
    const light=rise*f**.8+.45*sin(shift+t*11)*f;
    const normal=b.map((v,i)=>(v+c[i]-a[i]-d[i])*.5);
    const side=d.map((v,i)=>(v-a[i])*.5);
    const l=Math.hypot(...normal),r=Math.hypot(...side);
    const radius=width*(1-.88*t**3);
    for(const lane of [-1,0,1]){
     vertices.push(b.map((v,n)=>(v+c[n])*.5+
      side[n]*(across+lane*radius/r)+normal[n]*(light+(lane===0?.66:0)*radius)/l));
     if(k&&lane===1)joinSection(triangles,vertices.length-1);
    }
   }
  }
 }
 return parts;
}

// The front painting has three descending clusters over the forehead.
// Wind the short ends down over the rim and back up into the next
// cluster. Each lock starts on the second ring of Marr's fitted cap.
export function marrFringe(cap){
 const {cos,sin,PI}=Math;
 const groups=Array.from({length:8},(_,tone)=>({
  name:'Marr • fringe '+tone,kind:'hair',layer:'hair',groom:'curl',tone,
  vertices:[],triangles:[]
 }));
 for(let j=0;j<51;j++){
  const i=65+j,anchor=cap.vertices[i+181];
  const angle=(i-90)*2*PI/180;
  const side=sin(angle),front=cos(angle);
  const drop=4.6+2.6*cos(j*.45)+1.6*sin(j*1.2);
  const sweep=3.6+2.1*sin(j*1.19);
  for(let n=0;n<14;n++){
   const phase=sin(j*4.26+n*2.4);
   const {vertices,triangles}=groups[n===11||Math.abs(side)>.6&&n%5===1?7:(j*17+n)%7];
   const width=.18+.083*sin(n*5.2+j);
   for(let k=0;k<=14;k++){
    const t=k/14,u=(1.45*t+.17*phase)*PI;
    const across=(sweep+phase)*sin(u)+phase*2+5*t;
    const along=sin(PI*t);
    const y=anchor[1]+3-(drop+phase*2.1)*(1-cos(u))*.63+3.3*t*t;
    const height=(6.7+2.5*phase)*along+1.7*sin(u)-.69;
    const radius=width*(1-.86*t**3);
    for(const lane of [-1,0,1]){
     const a=across+lane*radius*sin(u),b=height+(lane===0?.7:0)*radius;
     vertices.push([anchor[0]+a*front+b*side,y+lane*radius*cos(u),anchor[2]-a*side+b*front]);
     if(k&&lane===1)joinSection(triangles,vertices.length-1);
    }
   }
  }
 }
 return groups;
}

// Reserve space for the visible tips. Measured on horizontal scanlines
// through the crown, temples and nape in the six portrait silhouettes.
// The forehead has little clearance. Avoid pushing the fringe through it.
export function curlFit([x,y,z]){
 const fade=(a,b)=>{const u=Math.min(1,Math.max(0,(y-a)/(b-a)));return u*u*(3-2*u)};
 const top=fade(1652,1691),nape=fade(1561,1523),band=fade(1682,1727);
 const width=1-.060*top-.15*nape;
 const back=fade(1707,1650)*fade(1559,1630);
 const dz=z>15?.019*fade(1646,1696):.035*back+.054*nape-.042*band;
 return templeFit([.55+(x-.55)*width+top*1.1,y-2.35*band+3*nape,15+(z-15)*(1-dz)]);
}
// Recede toward the sideburn measured in the two profiles. Move the
// temple out over the skull at the same time, preserving the edge.
function templeFit([x,y,z]){
 const a=Math.abs(x-.55);
 const ease=t=>{const u=Math.min(1,Math.max(t,0));return u*u*(3-2*u)};
 const shift=32*ease((y-1580)/54)*ease((1685-y)/26)*ease((a-33)/18);
 const t=shift*Math.min(1,Math.max(0,(z-18)/62));
 return [x+Math.sign(x-.55)*.148*t,y,z-t];
}

export function marrTemples(cap){
 const {sin,cos,PI}=Math;
 const parts=Array.from({length:8},(_,tone)=>({
  name:'Marr • silver temples '+tone,kind:'hair',layer:'hair',groom:'curl',tone,
  vertices:[],triangles:[]
 }));
 for(const side of [-1,1])for(let j=0;j<30;j++)for(let n=0;n<24;n++){
  const i=90+side*(21+j*.56),col=Math.floor(i),u=i-col;
  const row=2+n%5;
  const a=cap.vertices[row*181+col],b=cap.vertices[row*181+col+1];
  const [x,y,z]=a.map((v,k)=>v*(1-u)+b[k]*u);
  const phase=side*j*4.22+n*2.3999;
  const {vertices,triangles}=parts[n%4===1||j%7===1&&n%3===1?7:(n+j*5)%7];
  const wave=2.4+sin(phase)*1.6;
  const reach=6.2+cos(phase)*4.7;
  const drop=10+5.2*sin(phase*4.39);
  const width=.14+.066*cos(phase*3.12);
  for(let k=0;k<=12;k++){
   const t=k/12,f=sin(PI*t);
   const p=x+side*(-1.45+f*(3.6+.94*sin(phase))+.55*t);
   const h=y+t*(-drop+sin(phase+t*5)*wave);
   const q=z+reach*t+wave*sin(phase+7*t);
   const r=width*(1-.93*t**3);
   for(const lane of [-1,0,1]){
    vertices.push([p+(lane===0?.65*r:0)*side,h+lane*r*.37,q+lane*r]);
    if(k&&lane===1)joinSection(triangles,vertices.length-1);
   }
  }
 }
 return parts;
}
