'use strict';
// Rook leaves Marr's counter for the last table. Her patrol badge tells him
// who the woman by the window is before either of them speaks.
const patrolBadge=(()=>{
 const atlas='paper/patrol-badge',high=.050,wide=.040;
 // A shield with clipped shoulders, drawn in the units of its own face.
 const edge=[[0,1],[.42,.90],[.92,.94],[1,.42],[.93,-.12],[.68,-.58],[.34,-.86],[0,-1],[-.34,-.86],[-.68,-.58],[-.93,-.12],[-1,.42],[-.92,.94],[-.42,.90]];
 function build(){
  const m={p:[],n:[],c:[],e:[],uv:[],closedSolids:true,surfaceAtlas:atlas};
  const face=(a,b,c,tone,mapped)=>{
   const n=V.unit(V.cross(V.sub(b,a),V.sub(c,a)));
   for(const q of [a,b,c]){
    m.p.push(...q);m.n.push(...n);m.c.push(...tone);m.e.push(0);
    m.uv.push(...mapped?[.5-.48*q[0]/wide,.5-.48*q[1]/high]:[-1,-1]);
   }
  };
  const at=([x,y],inset,z)=>[x*(wide-inset),y*(high-inset),z],brass=[.60,.43,.20];
  for(let i=0;i<edge.length;i++){
   const a=edge[i],b=edge[(i+1)%edge.length];
   face([0,0,.0052],at(b,.002,.0040),at(a,.002,.0040),[1,1,1],true);
   for(const [p,q,r] of [[at(a,0,0),at(a,.002,.0040),at(b,0,0)],[at(b,0,0),at(a,.002,.0040),at(b,.002,.0040)]])face(p,r,q,brass,false);
  }
  return m;
 }
 // Large struck letters survive a phone screen. The wear is in the enamel.
 function paper(){
  const sheet=document.createElement('canvas'),w=sheet.width=512,h=sheet.height=640,g=sheet.getContext('2d'),random=seeded('Hearth patrol badge');
  const metal=g.createLinearGradient(0,0,w,h);
  for(const [t,c] of [[0,'#f3d9a0'],[.35,'#c49547'],[.6,'#e6c27c'],[1,'#8a6129']])metal.addColorStop(t,c);
  g.fillStyle=metal;g.fillRect(0,0,w,h);
  const shield=s=>{g.beginPath();edge.forEach(([x,y],i)=>g[i?'lineTo':'moveTo'](w/2+x*s*w*.48,h/2-y*s*h*.48));g.closePath()};
  shield(.88);g.fillStyle='#142c4e';g.fill();g.lineWidth=5;g.strokeStyle='#5f431c';g.stroke();
  g.fillStyle='#f0d291';g.beginPath();
  for(let i=0;i<10;i++){const a=Math.PI*(i/5-.5),r=i%2?31:78;g[i?'lineTo':'moveTo'](256+r*Math.cos(a),448+r*Math.sin(a))}
  g.fill();
  g.fillStyle=metal;g.fillRect(14,214,484,128);g.strokeRect(14,214,484,128);
  g.textAlign='center';g.textBaseline='middle';
  g.fillStyle='#1b1710';g.font='bold 112px Arial Narrow, Arial, sans-serif';g.fillText('PATROL',256,283,452);
  g.fillStyle='#f0d291';g.font='bold 80px Arial Narrow, Arial, sans-serif';g.fillText('HEARTH',256,156,360);
  for(let i=0;i<900;i++){g.fillStyle=random()<.5?'#fff3':'#0003';g.fillRect(w*random(),h*random(),1+3*random(),1)}
  return sheet;
 }
 const chest=[-.098,1.475];
 // It rides the same rib cage as the pin she wears at the reunion.
 function draw(actor,r=renderer){
  const pin=windowBooth.pinned(actor,chest,'badge');
  r.mesh('Hearth patrol badge',build,pin.pos,1,pin.axes,30);
  return pin;
 }
 return {atlas,build,paper,draw,chest};
})();
const barAisle=(()=>{
 const {smooth,swell}=windowBooth.acting,ankle=.115,speaker='The last table';
 const from=[-16.72,0,15.55],to=[-15.72,0,20.02],walk=5.0,cut=4.35;
 const patrons=[{role:'porter',at:[-14.35,14.53],yaw:.04,phase:.37},{role:'guard',at:[-14.72,16.04],yaw:-3.10,phase:.71},{role:'clerk',at:[-14.30,12.24],yaw:-3.02,phase:.19}];
 const crowd=patrons.map(({role})=>role);
 // Kade watches her cup until his steps reach the table.
 const waiting={shot:'kade',look:{kade:[[0,'mug'],[2.2,'door'],[3.0,'mug'],[4.4,'aisle']]},nod:{kade:[[5.4,5.8,6.0,6.6,-.05]]},brow:{kade:[[4.6,5.0,7,9,.35]]}};
 const shots={walk:{eye:[-16.95,1.52,12.75],aim:[-15.0,1.08,18.6],fov:.74},badge:{eye:[-15.10,1.20,20.0],aim:[-14.02,.975,19.72],fov:.53}};
 function rook(t){
  const distance=dist(from,to),k=smoothStep(clamp(t/walk,0,1)),yaw=Math.atan2(to[0]-from[0],to[2]-from[2]);
  return {role:'rook',phase:.83,fitted:motorCast.standing('rook'),pos:V.mix(from,to,k),yaw,along:distance*k,distance,strides:6,body:[0,-.035,0],look:windowBooth.marks.kade};
 }
 function patron({role,at:[x,z],yaw,phase},clock){
  const basis=V.basis(yaw),spot=q=>mountToWorld(q,[x,0,z],basis,1),turn=q=>worldWeaponAxis(q,basis),lift=swell([[2,3.1,4.9,6.3,1]],(clock+phase*19)%13);
  return {role,phase,fitted:motorCast.standing(role),pos:[x,0,z],yaw,press:0,feet:[spot([-.13,ankle,.34]),spot([.12,ankle,.40])],
   hands:side=>({wrist:spot([side*.135,.812,.335]),fingers:turn([-side*.62,.02,.78]),palm:turn([-side*.12,-1,0]),weight:1}),
   marks:{belt:spot([0,.60,.02]),chest:[yaw+.03*Math.sin(clock*.3+phase*9),-.20+.006*Math.sin(clock*1.4+phase*7),0],neck:[0,0,0],arms:[-1,1].map(side=>({elbow:spot([side*.245,.82,.13])})),
    head:[yaw+.10*Math.sin(clock*.23+phase*11),-.26+.20*lift+.02*Math.sin(clock*.8+phase*5),0]},look:spot([0,1.15,1.4]),brow:0,smile:0,jaw:0};
 }
 function party(t,clock,still=false){
  const shot=still||t>=cut?'badge':'walk',{eye,fov}=shots[shot],surface=renderer.canvas;
  // On a phone the captions fill the lower third and the task note runs past
  // the middle of the top edge. Her eyes fit in the gap beside the note.
  const aim=V.add(shots[shot].aim,surface?.clientHeight<560?{walk:[0,-.16,0],badge:[0,-.01,.17]}[shot]:[0,0,0]);
  windowBooth.cues[speaker]??=waiting;windowBooth.marks.aisle??=V.add(to,[0,1.24,-.10]);
  const kade=windowBooth.party({line:speaker,speaker,lineAge:t,turnAge:t,clock},true).cast.find(a=>a.role==='kade');
  const aspect=surface?.clientWidth/Math.max(1,surface?.clientHeight)||16/9,framing=Math.max(1,Math.min(1.46,1.6/aspect));
  const push=still?0:shot==='walk'?.10*smoothStep(clamp(t/cut,0,1)):.05*(1-Math.exp(-(t-cut)/4));
  const camera=Object.assign(lookAt(V.mix(eye,aim,push),aim,2*Math.atan(Math.tan(fov/2)*framing)),{enclosedWorkroom:true,boothLight:1,closeupDetail:true});
  return {shot,kade,cast:[kade,rook(still?walk:t),...patrons.map(who=>patron(who,clock)).slice(0,renderer.gl?3:2)],camera};
 }
 function render(view){
  const stage=party(view.age,view.clock,!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  renderHearthArrival(hearthArrivalEnd,{cast:[],place:'booth',age:view.clock,lamps:hearthBarLamps(true,false),camera:stage.camera,dress(){
   for(const a of stage.cast)if(a.fitted){a.eye=stage.camera.eye;motorCast.draw(a,view.clock,renderer)}
   patrolBadge.draw(stage.kade);
  }});
 }
 function preload(){windowBooth.preload(false);motorCast.preload(['rook',...crowd])}
 const ready=()=>windowBooth.ready(false)&&['rook',...crowd].every(role=>motorCast.has(role));
 return {party,render,preload,ready,shots,patrons,cut,walk};
})();
