'use strict';
// Slate Reach, bench 03. Units are 2 cm. The solve uses the rim and hinge
// landmarks in docs/reference/slate-custody. The lid leans back 25 degrees.
const SlateCase=(()=>{
 const art='art/slate-customs-case.webp',W=1671,H=941,F=8186.157,D=75.14759;
 const aim=[0,-.339965,.48021],A=-.344942,E=-.530025,R=-.02916;
 const axes=V.basis(A,E,R),eye=V.sub(aim,V.mul(axes[2],D));

 function uv(p){
  const q=V.sub(p,eye),k=F/V.dot(q,axes[2]);
  return [.5+k*V.dot(q,axes[0])/W,.5-k*V.dot(q,axes[1])/H];
 }
 // Back-project a measured landmark onto a physical plane. This also lets
 // us measure the aperture without assuming the text bezel is axis aligned.
 function ray(u,v,n,d){
  const a=V.add(axes[2],V.add(V.mul(axes[0],(u-W/2)/F),V.mul(axes[1],(H/2-v)/F)));
  return V.add(eye,V.mul(a,(d-V.dot(eye,n))/V.dot(a,n)));
 }
 const top=(u,v,y=0)=>ray(u,v,[0,1,0],y);
 const lid=(u,v,h=0)=>ray(u,v,[0,-.47,1],3.12-h);
 const pane=(x,y,h=0)=>V.mix(V.mix(lid(586,107,h),lid(1342,202,h),x),
    V.mix(lid(565,198,h),lid(1324,296,h),x),y);
 const bench='art/slate-bench.webp',span=1.44,base=-1.44;
 function benchTexture(path=bench){
  const plate=Art.image(path);
  if(!plate)return null;
  const sheet=document.createElement('canvas'),g=sheet.getContext('2d');
  const w=sheet.width=plate.width,h=sheet.height=plate.height;
  g.drawImage(plate,0,0);
  // Two fixed lamps above a stationary case. Project the base footprint
  // into the bench's own UVs, including the rounded corner under the latch.
  for(const [offset,penumbra,alpha] of [[.83,44,.46],[-.32,25,.38],[0,7,.81]]){
   g.beginPath();
   for(let i=0;i<4;i++){
    const x=i===0||i===3?4.18:-4.18,z=i<2?2.43:-2.43;
    for(let j=0;j<=12;j++){
     const a=Math.PI*(i+j/12)*.5;
     const [u,v]=uv([x+.82*Math.cos(a)+offset,base,z+.82*Math.sin(a)-Math.abs(offset)*.52]);
     g.lineTo(w*(.5+(u-.5)/span),h*(.5+(v-.5)/span));
    }
   }
   g.closePath();g.filter='blur('+penumbra+'px)';g.fillStyle='rgba(5,3,4,'+alpha+')';g.fill();
  }
  return sheet;
 }
 const circle=(n,fn)=>Array.from({length:n},(_,i)=>fn(Math.cos(i*2*Math.PI/n),Math.sin(i*2*Math.PI/n),i));
 function mesh(part){
  const m={p:[],n:[],c:[],e:[],uv:[],surfaceAtlas:art};
  function face(a,b,c,tex){
   let normal=V.cross(V.sub(b,a),V.sub(c,a));
   if(V.len(normal)<1e-7)return;
   if(V.dot(normal,V.sub(eye,a))<0){
    [b,c]=[c,b];normal=V.mul(normal,-1);
    if(tex)tex=[tex[0],tex[2],tex[1]];
   }
   normal=V.unit(normal);
   for(const p of [a,b,c]){
    m.p.push(...p);m.n.push(...normal);m.c.push(.34,.25,.17);m.e.push(0);
    if(!tex){
     // Keep the lining grain above the crop on the raised lid.
     for(const t of uv(p))m.uv.push(t<0?-t:t>1?2-t:t);
    }
   }
   if(tex)for(const t of tex)m.uv.push(...t);
  }
  function quad(a,b,c,d){face(a,b,c);face(a,c,d)}
  function grid(nx,ny,fn,mapped=false){
   for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){
    const coords=[[i,j],[i+1,j],[i+1,j+1],[i,j+1]].map(([x,y])=>[x/nx,y/ny]);
    const [a,b,c,d]=coords.map(([x,y])=>fn(x,y));
    face(a,b,c,mapped?coords.slice(0,3):null);face(a,c,d,mapped?[coords[0],coords[2],coords[3]]:null);
   }
  }
  function join(a,b){
   for(let i=0;i<a.length;i++){
    const j=(i+1)%a.length;quad(a[i],a[j],b[j],b[i]);
   }
  }
  function disk(ring,center){
   for(let i=0;i<ring.length;i++)face(center,ring[i],ring[(i+1)%ring.length]);
  }
  function rounded(w,d,r,at){
   const path=[];
   for(let i=0;i<4;i++){
    const sx=i===0||i===3?1:-1,sy=i<2?1:-1;
    const corner=j=>[sx*(w/2-r)+r*Math.cos(j*Math.PI/16),sy*(d/2-r)+r*Math.sin(j*Math.PI/16)];
    for(let k=0;k<=8;k++)path.push(at(...corner(i*8+k)));
    const [x,y]=corner(i*8+8);
    for(let k=1;k<12;k++)path.push(at(i%2?x:x*(1-k/6),i%2?y*(1-k/6):y));
   }
   return path;
  }
  function sweep(rings){
   for(let i=1;i<rings.length;i++)join(rings[i-1],rings[i]);
  }
  function lathe(point,profile,n=24){
   sweep(profile.map(([d,r])=>circle(n,(c,s)=>point(d,r*c,r*s))));
  }
  if(part==='table'){
   m.surfaceAtlas='paper/slate-bench';
   grid(32,18,(x,y)=>top(((x-.5)*span+.5)*W,((y-.5)*span+.5)*H,base),true);
  }else if(part==='shell'){
   const lip=(t,h)=>rounded(10-2*t,6.5-2*t,.82-t,(x,z)=>[x,h,z]);
   sweep([lip(.12,-1.44),lip(.025,-1.36),lip(0,-1.29),lip(0,-.075),lip(.035,-.012),
    lip(.086,0),lip(.228,0),lip(.295,-.06),lip(.307,-.19),lip(.32,-.49)]);
   // The brass witness line and the damaged lip sit above the latch.
   const catchPlate=(z,k)=>rounded(1.96-k,1.19-k,.13,(x,y)=>[x,-.601+y,z]);
   const front=catchPlate(-3.39,.07);
   sweep([catchPlate(-3.18,0),catchPlate(-3.34,0),front]);disk(front,[0,-.601,-3.39]);
   lathe((x,y,z)=>[x,y-.365,z-3.45],[[-.82,.05],[-.8,.13],[-.49,.13],[-.46,.18],[.46,.18],[.5,.13],[.8,.13],[.82,.05]]);
   const rim=(w,d,z)=>rounded(w,d,.12,(x,y)=>[x,y-.718,z]);
   sweep([rim(1.49,.81,-3.41),rim(1.49,.81,-3.57),rim(1.3,.6,-3.57),rim(1.3,.6,-3.41)]);
  }else if(part==='lining'){
   // Compression at the key and rounded shoulders of the foam block.
   const pad=(k,h)=>rounded(9.38-2*k,5.9-2*k,.57,(x,z)=>[x,h,z]);
   sweep([pad(0,-.48),pad(0,-.31),pad(.04,-.23),pad(.13,-.188),pad(.23,-.17)]);
   grid(28,18,(u,v)=>{
    const x=(u-.5)*8.93,z=(v-.5)*5.44;
    const hole=Math.min(Math.hypot(x-2.13,z-.2)-1.08,Math.hypot(x-clamp(x,-2.7,1),z-.06*x+.14)-.31);
    return [x,-.17-.129*smoothStep(clamp(-hole*4,0,1)),z];
   });
  }else if(part==='lid'){
   const ring=(k,t)=>rounded(10.07-2*k,6.47-2*k,.72-k,(x,y)=>[x+.34,y+3.427,3.12+.47*(y+3.427)-t]);
   sweep([ring(.12,-.44),ring(0,-.31),ring(0,.045),ring(.06,.12),ring(.22,.12),ring(.29,.04),ring(.34,-.17)]);
   // Folded hinge strap spans the clearance between the two rolled lips.
   // Carry it behind the bosses so the bench cannot show through the pins.
   grid(34,4,(u,v)=>[(u-.5)*9.65+.14,-.32+.89*v,3.33+.18*v]);
   grid(60,23,(u,v)=>{
    const x=(u-.5)*9.43+.34,y=v*3.35+.49;
    return [x,y,3.25+.47*y+.063*Math.cos(8*x)*Math.cos(9*y)];
   });
   for(const x of [-2.8,2.61]){
    for(const j of [-1,1])lathe((d,y,z)=>[x+j*d,.075+y,3.19+z],[[.01,.15],[.045,.194],[.65,.194],[.71,.16],[.84,.16],[.85,0]]);
   }
   const bezel=(k,t)=>rounded(8.85-k,1.02-k,.22,(x,y)=>[x+.295,y+.9+x*.014,3.12+.47*(y+.9+x*.014)-t]);
   const front=bezel(.07,.041);
   sweep([bezel(0,-.31),bezel(0,.015),front]);disk(front,[.295,.9,3.5]);
   for(const [u,v] of [[557,125],[549,181],[1413,231],[1397,296],[1365,255]]){
    const r=u===1365?.194:.085;
    const p=lid(u,v,.064);
    lathe((d,x,y)=>V.add(p,[x,y+.47*d,.47*y-d]),[[0,r],[.043,r],[.067,.84*r],[.071,0]],16);
   }
  }else if(part==='crown'){
   // The insert crops the lid. A wider shot also sees its upper lining
   // and rim. Repeat clean padding and lacquer from inside the picture.
   const wave=(t,lo,hi)=>{const span=hi-lo,q=(((t-lo)%(2*span))+2*span)%(2*span);return lo+Math.min(q,2*span-q)};
   const pad=(u,v)=>{
    const y=v*4+2.3,r=.38,over=Math.max(0,y-6.3+r),half=4.67-r+Math.sqrt(Math.max(0,r*r-over*over)),x=(u-.5)*2*half+.34;
    return [x,y,3.225+.47*y+.063*Math.cos(8*x)*Math.cos(9*y)];
   };
   const swatch=([x,y])=>{const at=wave(y,1.85,2.65);return uv([wave(x,1.3,4.2),at,3.25+.47*at])};
   for(let i=0;i<60;i++)for(let j=0;j<36;j++){
    const [a,b,c,d]=[[i,j],[i+1,j],[i+1,j+1],[i,j+1]].map(([x,y])=>pad(x/60,y/36));
    face(a,b,c,[a,b,c].map(swatch));face(a,c,d,[a,c,d].map(swatch));
   }
   const ring=(k,t)=>rounded(10.09-2*k,6.49-2*k,.72-k,(x,y)=>[x+.34,y+3.427,3.115+.47*(y+3.427)-t]);
   const rims=[ring(.12,-.44),ring(0,-.31),ring(0,.045),ring(.06,.125),ring(.22,.125),ring(.29,.045),ring(.34,-.17)];
   const steel=(i,j)=>uv([wave(j*.19,-3,3),0,-3.19+.025*i]);
   for(let i=1;i<rims.length;i++)for(let j=0;j<rims[i].length;j++){
    const k=(j+1)%rims[i].length,a=rims[i-1][j],b=rims[i-1][k],c=rims[i][k],d=rims[i][j];
    if(Math.min(a[1],b[1])<2.3)continue;
    const [e,f,g,h]=[steel(i-1,j),steel(i-1,j+1),steel(i,j+1),steel(i,j)];
    face(a,b,c,[e,f,g]);face(a,c,d,[e,g,h]);
   }
  }else if(part==='key'){
   // Turned shank and ferrules. The key is one rigid object seated in the
   // lining. The wards and the negative space in the bow are through cuts.
   const shaft=(x,y,z)=>[x,y-.043,.057*x-.025+z];
   lathe(shaft,[[-3.05,0],[-3.05,.12],[-3,.204],[-2.95,.239],[-2.89,.246],[-2.85,.238],[-2.81,.208],
    [-2.78,.22],[-2.64,.224],[-1.7,.224],[-.8,.224],[.19,.224],[.52,.226],[.56,.299],[.60,.32],[.67,.32],
    [.696,.239],[.75,.239],[.78,.322],[.85,.322],[.89,.30],[.94,.213],[1.11,.18],[1.13,0]]);
   const wards=[[530,437],[686,455],[678,465],[658,463],[639,499],[622,497],[630,480],[605,477],
    [595,494],[576,492],[566,510],[544,507],[556,482],[577,484],[583,471],[552,467],[546,480],
    [536,479],[529,491],[508,489]];
   const bit=wards.map(([u,v])=>top(u,v,.066));
   join(bit,bit.map(([x,y,z])=>[x,y-.168,z]));
   // Split at the changes of tooth depth so no triangle spans an opening.
   const runs=[[0,1,2,3,6,7,10,11,14,15,18,19],[3,4,5,6],[7,8,9,10],[11,12,13,14],[15,16,17,18]];
   for(const run of runs){
    if(run.length===4){quad(...run.map(i=>bit[i]));continue}
    const root=run.slice(2).reverse().map(i=>bit[i]);
    for(let i=1;i<root.length;i++){
     const a=root[i-1],b=root[i];
     const spine=([x])=>[x,.066,.057*x-.065];
     quad(a,spine(a),spine(b),b);
    }
   }
   // Fit the slightly pear-shaped stamping by radii about the bore.
   const center=[1079,484],outline=[[1166,493],[1155,519],[1126,538],[1091,548],[1048,548],[1014,542],[983,531],[947,503],[904,489],
    [915,444],[954,439],[984,428],[1018,417],[1055,415],[1096,419],[1130,431],[1151,446],[1162,465]];
   const outer=[],inner=[];
   for(let i=0;i<outline.length;i++)for(let j=0;j<4;j++){
    const [u,v]=V.mix(outline[i],outline[(i+1)%outline.length],j/4);
    const a=Math.atan2((v-center[1]-.11*(u-center[0]))/.673,u-center[0]);
    outer.push(top(u,v,.104));inner.push(top(center[0]+54*Math.cos(a),center[1]+36.4*Math.sin(a)+5.94*Math.cos(a),.104));
   }
   const down=(r,h)=>r.map(([x,y,z])=>[x,y-h,z]);
   sweep([down(outer,.226),outer,inner,down(inner,.226)]);
  }else if(part==='display'){
   grid(12,3,(x,y)=>pane(x,y,.136),true);
  }
  return m;
 }
 return {mesh,uv,art,benchTexture,pane,axes,eye,aim,A,E,R,D,F,W,H,lid};
})();

// The inset panel is driven by the signed docket. No saved credit amount
// or constellation of pending radio calls is inferred from the frame number.
function slateMessage(cue){
 const n=x=>num(Math.abs(x)),cash=x=>(x<0?'−':x>0?'+':'')+n(x)+' CR';
 const cleared=cue.advance+cue.prior;
 if(cue.page==='bonus')return ['ASHBY  /  '+n(cue.bounty)+' CR','ESCORT BONUS',cash(cue.bonus)];
 if(cue.page==='earned')return [cleared?'PREPAID  '+n(cleared)+' CR':'ESCORT  /  WARD','NET DEPOSIT',cash(cue.paid)];
 return ['SLATE 03  /  ASHBY','CONCORD • CLEARED',cash(cue.paid)];
}
function slateDisplayTexture(path){
 const sheet=document.createElement('canvas'),w=sheet.width=1024,h=sheet.height=128;
 const g=sheet.getContext('2d'),random=seeded('receiving-bay-glass');
 const lines=path.slice('paper/slate-auth/'.length).split('|');
 const gradient=g.createLinearGradient(0,0,w,42);
 for(const [t,c] of [[0,'#170e09'],[.17,'#392414'],[.29,'#231509'],[.55,'#26190b'],[.64,'#120e09'],[.85,'#291b10'],[1,'#100e09']])gradient.addColorStop(t,c);
 g.fillStyle=gradient;g.fillRect(0,0,w,h);
 for(let i=0;i<10500;i++){
  g.fillStyle=random()<.5?'#debc8e21':'#0703054a';
  g.fillRect(w*random(),h*random(),.8+random(),.6+1.2*random());
 }
 // Sample the diode matrix through smoked glass. Leave enough fill for
 // landscape phones to resolve the core of each character after filtering.
 g.fillStyle='#ffa632';g.shadowColor='#ff9d1a';g.shadowBlur=7;
 g.fillRect(627,21,2,86);
 function label(text,x,y,size,width){
  g.font='bold '+size+'px monospace';g.textBaseline='middle';
  g.fillStyle='#ee8e12';g.fillText(text,x,y,width);
  g.shadowBlur=2;g.fillStyle='#ffe7a1';g.fillText(text,x,y,width);g.shadowBlur=7;
 }
 label(lines[0],40,37,47,565);label(lines[1],40,92,47,565);label(lines[2],664,65,55,338);
 g.shadowBlur=0;g.fillStyle='#150b03a8';
 for(let x=0;x<w;x+=5)g.fillRect(x,0,1,h);
 for(let y=0;y<h;y+=5)g.fillRect(0,y,w,1);
 for(let i=0;i<62;i++){
  g.fillStyle=i%2?'#fbe3afd0':'#936436a1';
  g.fillRect(w*random(),h*random(),random()**5*7+1,random()+.6);
 }
 return sheet;
}

function slateCamera(cue,aspect,still){
 const {aim,A,E,R,D,F,H,W}=SlateCase;
 const t=still?0:cue.elapsed;
 // Both endpoints were fitted against the casing and key, using a single
 // lens. Keep a continuous track when the pilot advances the conversation.
 const k=smoothStep(clamp(t/13,0,1))-.79*smoothStep(clamp((t-13)/10,0,1));
 const basis=V.basis(A+.033621*k,E+.000683*k,R+.013832*k);
 const subject=V.add(aim,[.063745*k,.120533*k,0]);
 const eye=V.sub(subject,V.mul(basis[2],D-10.822815*k));
 const fov=2*Math.atan(H/(2*F)*clamp(W/(H*aspect),1,1.14));
 return {eye,basis,fov,closeupDetail:true,serviceInspection:true};
}

function renderCustodyCase(cue){
 const r=renderer;
 if(!Art.image(SlateCase.art))return r.storyFrame('art/slate-receiving-deck.webp');
 const still=!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 const aspect=(r.canvas.clientWidth||16)/(r.canvas.clientHeight||9);
 const camera=slateCamera(cue,aspect,still);
 r.fog=null;r.spaceDust=null;
 r.begin(camera,null,'#19120d',prefs.quality);
 const message=slateMessage(cue).join('|');
 for(const [index,part] of ['table','lid','lining','shell','key','display'].entries()){
  const display=part==='display';
  r.mesh('slate-case-'+part+(display?message:''),()=>{
   const m=SlateCase.mesh(part);
   if(display)m.surfaceAtlas='paper/slate-auth/'+message;
   return m;
  },[0,0,0],1,V.basis(),r.gl&&['key','shell','lid'].includes(part)?43:30,'#ffffff',null,null,null,[0,index,0]);
 }
 const blink=still?0:Math.max(0,1-cue.age*1.75);
 r.glow(SlateCase.lid(1365,255,.145),'#6bff8d',.27+blink*.34);
 if(!still&&cue.age<.74){
  const t=smoothStep(cue.age/.74);
  r.glow(SlateCase.pane(t,.51,.16),'#ff993b',.61*Math.sin(Math.PI*t));
 }
 r.finish(true);
}
