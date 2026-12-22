'use strict';
// Milo's night lighter. All dimensions are Broadback hull units, with +Z
// toward the windscreen. The receiver turns on a bearing between two fixed
// whips. The original roof lamps, weapons and thrust sockets stay in place.
const rellBearing=[0,.539,1.267];
function buildRellLighter({mesh,box,tube,quad},part,compact=false){
 const m=mesh(),steel='#777670',iron='#494846',soot='#24262a',brass='#b48956',nickel='#c0ad91',paint='#dfd2b6';
 const plate=(p,size,c,e=0)=>box(m,p,size,c,e);
 const pipe=(a,b,r,c,end=r,e=0)=>tube(m,a,b,r,end,c,compact?5:9,e);
 m.canvasDepth=m.canvasAssembly=true;
 m.materialScale=2.5;m.surfaceTexture='art/material-hull.webp';
 if(part==='head'){
  pipe([0,-.008,0],[0,.028,0],.054,iron,.047);
  pipe([0,.044,-.071],[0,.044,.065],.034,nickel,.037);
  pipe([0,.044,.06],[0,.044,.073],.04,soot);
  pipe([0,.044,.072],[0,.044,.077],.029,'#80d5de',.025,.47);
  if(!compact){
   for(const z of [-.062,-.047,.035])pipe([0,.044,z],[0,.044,z+.009],.038,steel);
   plate([0,.075,-.005],[.029,.014,.063],brass);
   pipe([0,.044,-.074],[0,.044,-.069],.017,iron);
  }
  return m;
 }
 // Bridge radio rack and boots. Forward feet straddle the centre seam
 // without hiding either of the existing grab handles at x = +/- .105.
 plate([0,.494,1.268],[.153,.047,.219],iron);
 plate([0,.517,1.268],[.145,.014,.204],steel);
 pipe([0,.516,1.267],rellBearing,.066,brass,.06);
 for(const side of [-1,1]){
  const x=side*.149,top=side<0?.895:.735;
  plate([x,.488,1.308],[.069,.047,.119],iron);
  pipe([x,.502,1.306],[x,.556,1.306],.023,brass,.016);
  pipe([x,.55,1.306],[x,top,1.306],.009,iron,.0038);
  if(!compact){
   pipe([x,.559,1.306],[x,.61,1.306],.012,nickel,.007);
   pipe([x,top-.031,1.306],[x,top+.002,1.306],.0055,nickel);
   pipe([x,.503,1.353],[side*.065,.501,1.353],.009,brass);
  }
 }
 // Follow the two triangles of the sloping back of the cab. The bevel
 // becomes steeper toward the corners. A flat label would slice into it.
 function rear(x,z,h=0){
  const v=(z-.71)/.36,u=Math.abs(x);
  return [x,.323+.174*v-(u<.221*v?u*.020/.221:.020*v+(u-.221*v)*.083/.245)+h,z];
 }
 const hatch=[[-.10,.803],[-.125,.832],[-.125,.962],[-.097,.998],[.097,.998],[.125,.962],[.125,.832],[.10,.803]];
 for(let i=0;i<hatch.length;i++){
  const a=hatch[i],b=hatch[(i+1)%hatch.length];
  pipe(rear(...a,.006),rear(...b,.006),.009,i%3?steel:brass);
 }
 if(!compact){
  for(const x of [-.08,.08])pipe(rear(x,.904),rear(x,.904,.033),.011,iron);
  pipe(rear(-.087,.904,.032),rear(.087,.904,.032),.009,nickel);
 }
 // Hatch, dark heat exchangers and a pair of removable line guards.
 // Keep the space in front of the second grille clear under the gun.
 for(const [z,d] of [[-.985,.377],[-.135,.471]]){
  plate([0,.231,z],[.402,.026,d],iron);
  plate([0,.245,z],[.366,.008,d-.028],soot);
  const n=compact?5:16;
  for(let i=0;i<n;i++){
   const a=z+(i+.5-n/2)*(d-.04)/n;
   plate([0,.251,a],[.36,.009,compact?.023:.009],i%3?iron:steel);
  }
  if(!compact)for(let i=-4;i<=4;i++)plate([i*.04,.253,z],[.004,.008,d-.02],iron);
 }
 for(const [z,d] of [[-.588,.36],[-1.593,.296]]){
  plate([0,.234,z],[.377,.031,d],iron);
  for(const side of [-1,1]){
   plate([side*.088,.251,z],[.167,.014,d-.042],steel);
   if(!compact){
    plate([side*.084,.26,z],[.132,.008,d-.083],'#605e58');
    for(const end of [-1,1])plate([side*.151,.266,z+end*(d/2-.051)],[.024,.016,.041],nickel);
   }
  }
 }
 const random=seeded('Milo Rell / night lighter');
 for(const s of [-1,1]){
  const x=s*.222;
  pipe([x,.24,-1.656],[x,.225,.568],.019,'#816245');
  for(const z of [-1.55,-1.17,-.81,-.38,.105,.515])plate([x,.231,z],[.064,.066,.036],iron);
  if(!compact){
   for(let i=0;i<9;i++){
    const z=-1.61+i*.251;
    plate([s*.287,.209,z],[.071,.047,.244],i===7?'#886c4d':i%2?'#565652':'#4e5050');
    plate([s*.281,.234,z-.068],[.029,.008,.026],i===5||i===8?'#f4b460':nickel,i===5||i===8?.6:0);
   }
  }
  // Numbered, independently opening freight doors. A faded M/R stencil
  // sits entirely on one leaf, leaving the join and original count bars.
  for(let bay=0;bay<4;bay++){
   const z=-.975+bay*.59;
   const face=(u,v,h=.008)=>[s*(1.001+h),.035+v,z+s*u];
   const inner=[s*.73,.035,z];
   const stripe=(u,v,w,h,ink,depth)=>quad(m,face(u,v,depth),face(u+w,v,depth),face(u+w,v+h,depth),face(u,v+h,depth),ink,0,inner);
   const start=s>0?-.175:.047,ink=bay?paint:iron;
   for(const u of [0,.046,.074])stripe(start+u,-.033,.011,.058,ink);
   stripe(start+.011,-.009,.011,.023,ink);stripe(start+.035,-.009,.011,.023,ink);
   stripe(start+.022,-.022,.013,.025,ink);
   for(const v of [-.007,.015])stripe(start+.085,v,.033,.01,ink);
   stripe(start+.118,-.002,.01,.022,ink);stripe(start+.104,-.018,.013,.011,ink);stripe(start+.117,-.033,.011,.015,ink);
   plate([s*1.024,.117,z-.217],[.025,.071,.035],iron);
   plate([s*1.038,.117,z-.217],[.009,.05,.027],'#ffc16c',1.2);
   if(compact)continue;
   for(const edge of [-1,1]){
    const end=z+edge*.224;
    for(const a of [-.144,.144])plate([s*.73+a,.267,end],[.041,.007,.03],brass);
    for(let i=0;i<8;i++){
     const u=edge*(.019+.158*random()),v=-.115+.212*random();
     stripe(u,v,.003+.016*random(),.004,i%2?iron:nickel,.01);
    }
   }
   const c=s*.73;
   for(let i=0;i<17;i++){
    const a=c+(random()-.5)*.401,b=z+(random()-.5)*.34;
    quad(m,[a,.248,b],[a+.003,.248,b+.003],[a+.022,.248,b+.002],[a+.013,.248,b-.003],i%2?nickel:iron,0,inner);
   }
   for(const d of [-.191,.085,.184]){
    pipe([s*.955,-.225,z+d],[s*.955,-.225,z+d+.012],.056,d>0?brass:steel);
   }
  }
  if(!compact){
   // The two halves of fin() are not coplanar. Follow the diagonal of
   // its triangulation so the seams and chipped paint hug either face.
   const a=[s*.75,.18,-.66],b=[s*.85,.55,-1.2],c=[s*.88,.51,-1.68],d=[s*.75,.18,-1.56];
   for(const side of [-1,1]){
    const fin=(u,v)=>V.add(V.add(a,[side*.038,0,0]),u<v?
     V.add(V.mul(V.sub(b,a),v),V.mul(V.sub(c,b),u)):
     V.add(V.mul(V.sub(d,a),u),V.mul(V.sub(c,d),v)));
    const seam=(u,v,w,h,ink)=>{
     const x=u+w,y=v+h;
     // Split any long seam at the diagonal; a chord could be buried
     // in the fin on one face and cast a floating sliver on the other.
     const piece=(a,b,c,d)=>{
      const start=fin(a,b),inside=V.sub(start,[side*.04,0,0]);
      quad(m,start,fin(c,b),fin(c,d),fin(a,d),ink,0,inside);
     };
     if(v<u&&y>x){piece(u,v,x,u);piece(u,u,x,y)}
     else if(u<v&&x>y){piece(u,v,v,y);piece(v,v,x,y)}
     else piece(u,v,x,y);
    };
    for(const u of [.225,.573,.893])seam(u,.058,.007,.942,iron);
    seam(.004,.183,.99,.013,iron);
    seam(.455,.282,.154,.122,steel);
    for(let i=0;i<31;i++)seam(.942*random(),.975*random(),.012+.036*random(),.009,i%5?nickel:iron);
   }
   // Ribbed ventilators on the rear bulkhead, between the drive cans.
   plate([s*.073,.042,-1.98],[.128,.103,.021],soot);
   for(let i=0;i<7;i++)plate([s*(.021+i*.017),.042,-1.991],[.008,.084,.012],steel);
   plate([s*.096,-.039,-1.985],[.063,.014,.018],'#ffac50',.63);
  }
  // The nozzle sleeve has no caps across the flame. Its inner lips land
  // on engine()'s outer contour, just outside the 0.73-radius throat.
  const point=(t,r,z)=>[s*.4446+.203*r*Math.cos(t),.065+.203*r*Math.sin(t),-1.98+.203*z];
  const count=compact?10:20;
  for(let i=0;i<count;i++){
   const a=2*Math.PI*(i+.028)/count,b=2*Math.PI*(i+.972)/count;
   const rim=[[.775,-.125],[.788,-.17],[.91,-.154],[1.026,.109],[.992,.219]];
   for(let j=0;j<4;j++)quad(m,point(a,...rim[j]),point(b,...rim[j]),point(b,...rim[j+1]),point(a,...rim[j+1]),[soot,steel,i%4?nickel:brass,iron][j]);
  }
 }
 return m;
}
function drawRellLighter(r,body,pos,scale,basis,clock,cached){
 const range=dist(r.cam.eye,pos)/scale;
 if(range>144)return;
 const compact=r.gl===null||range>32;
 const render=(part,at,axes)=>r.mesh('rell-'+part+(compact?'-compact':''),()=>Models.rellLighter(part,compact),at,scale,axes,0);
 const mount=v=>mountToWorld(v,pos,basis,scale);
 render('rack',pos,basis);
 const s=body.witnessRole==='lighter'?witnessAssignment()?.witness:null;
 const tx=s?.voiceUntil>s?.age&&witnessRadio[s.lastCall]?.[0]==='Milo Rell';
 const link=s?.link,receiving=link?.seconds>0&&!link.seal&&!s.ending;
 // The motor free-runs through a signal loss or handover to local traffic.
 // Only the lamp changes with the radio state.
 const t=clock,turn=.64*Math.sin(t*.84);
 const axes=V.basis(turn).map(v=>mountToWorld(v,[0,0,0],basis,1));
 render('head',mount(rellBearing),axes);
 if(tx||receiving){
  r.glow(mount([0,.538,1.102]),receiving?'#82e4ef':'#ffb452',scale*(.131+.052*Math.sin(t*18)));
 }
 if(range<50&&s?.hits>0){
  const aft=cached.exhaust[0];
  r.glow(mount([aft.x,aft.y+.132,aft.z]),'#ff6938',scale*(.24+.121*Math.sin(t*29)));
 }
}
