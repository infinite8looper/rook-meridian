'use strict';
// One set of expressions for everybody in the fitted cast. The studies were
// sculpted from portraits that frown, and their smiles drew the upper lip off
// the teeth. This measures each face from its own eyes and lips, settles it to
// rest, and lays down the same smile, brow and jaw for every actor. All
// distances are millimetres from the middle of the lips or from an eye.
const castFace=(()=>{
 const bell=x=>Math.exp(-x*x),ease=(n,a,b)=>smoothStep(clamp((n-a)/(b-a),0,1));
 // What each study needs to reach a face at rest. `raise` lifts the whole brow
 // and `knit` draws its inner ends down and together, so a negative value opens
 // a frown. `lid` is how far the upper lid settles over the iris.
 const rest={rook:{raise:.30,knit:-.70,lid:.10},kade:{raise:.12,knit:-.38,lid:.26},
  ward:{raise:.1,knit:-.45,lid:0},doctor:{raise:.1,knit:-.5,lid:0},marr:{raise:.2,knit:-.6,lid:0},officer:{raise:.1,knit:-.3,lid:0},voss:{raise:.1,knit:-.3,lid:0}};
 // How much of a full raise and a full frown one point of the brow takes.
 // x runs from the eye to the temple and y up from the eye.
 function brow(x,y){
  const band=ease(y,-1,9)*(1-ease(y,24,44));
  return {raise:4.6*band*(1-ease(x,16,34))*(.72+.28*ease(x,-14,8)),knit:band*bell((x+18)/15)};
 }
 // A full frown, for one point of weight one. The skin shader has the same pair.
 const frown=[-.0022,-.0036];
 function fit(data,role){
  const {xyz,finish,orbits,meta,mouth,uv=data.mesh?.uv}=data,old=data.expression,lip=meta.joints?.['face-13'];
  if(!old||!orbits||!lip||data.faced)return data;
  data.faced=true;
  const settle=rest[role]||{raise:0,knit:0,lid:0},[right,left]=orbits.map(o=>o.center);
  const middle=(right[0]+left[0])/2,half=(right[0]-left[0])*500;
  // The corner of the mouth is where the first smile pulled hardest.
  let most=0,corner=22;
  for(let j=0;j<xyz.length;j+=3){
   const y=(xyz[j+1]-lip[1])*1000,pull=Math.abs(old[j]);
   if(pull>most&&y>-8&&y<5){most=pull;corner=Math.abs(xyz[j]-lip[0])*1000+1}
  }
  corner=clamp(corner,17,27);
  for(let i=0,j=0;i<finish.length;i++,j+=3){
   if(!old[j]&&!old[j+1]&&!old[j+2]&&finish[i]!==2)continue;
   const u=(xyz[j]-lip[0])*1000,y=(xyz[j+1]-lip[1])*1000,z=(xyz[j+2]-lip[2])*1000,a=Math.abs(u),side=Math.sign(u)||1;
   const front=ease(z,-62,-24);
   if(xyz[j+1]>1.609){
    const x=(xyz[j]-middle)*1000,s=Math.sign(x)||1,e=s>0?right:left,h=(xyz[j+1]-e[1])*1000;
    const {raise,knit}=brow(Math.abs(x)-half,h),f=ease(z,-66,-30);
    // Settle the sculpted face first. The moving brow starts from there.
    xyz[j]+=s*settle.knit*knit*f*frown[0];
    xyz[j+1]+=settle.raise*raise*f*.001+settle.knit*knit*f*frown[1];
    old[j]=0;old[j+1]=raise*f*.001;old[j+2]=knit*f;
    continue;
   }
   // The corners travel out and up along the cheek, and the lips between
   // them stretch without parting. The cheeks rise behind the corners.
   const t=a/corner,reach=t<1?t*t:bell((a-corner)/13),tall=bell((y+1)/17),cheek=bell((a-corner-9)/17)*bell((y-27)/17);
   old[j]=side*(4.4*(t<1?t*(.35+.65*t):reach)*tall+.8*cheek)*front*.001;
   old[j+1]=(4.3*reach*tall+2.6*cheek)*front*.001;
   // An opening jaw leaves the corners behind. The lips between them hang in a
   // curve instead of a slot.
   if(mouth[i]>0&&a<corner+6&&Math.abs(y)<20&&front>0&&(!uv||uv[2*i]>=0||finish[i]===2)){
    const was=1-ease(a,corner-13,corner+3),now=Math.max(0,1-(a/(corner+2))**2)**.8,near=1-ease(Math.abs(y+3),8,19);
    if(was>.02)mouth[i]*=1+(Math.min(1,now/was)-1)*near*front;
   }
  }
  data.lidRest=settle.lid;
  return data;
 }
 const noise=k=>{const v=Math.sin(k*127.1+3.7)*43758.5453;return v-Math.floor(v)};
 // What an actor's cue means for the muscles. A lowered brow is mostly drawn
 // together. People talk with the jaw half closed, however loud the vowel.
 function perform(actor,time){
  const cue=actor.brow||0,low=Math.max(0,-cue),wide=actor.jaw||0,turn=Math.floor(time/3.9);
  return {brow:cue<0?-.25*low:.75*cue,knit:(actor.knit||0)+.8*low,
   jaw:wide<.35?wide:.35+.25*(1-Math.exp((.35-wide)/.25)),
   // Nobody blinks on a metronome. Each interval holds one blink, some early
   // and some late.
   blinkPhase:time-turn*3.9-1.9*noise(turn)};
 }
 // People sit still for a few seconds and then resettle. The three values run
 // from -1 to 1 for the turn, the lean and the tilt of the trunk.
 function posture(time,phase=0){
  const t=time/5.6+phase*13,turn=Math.floor(t),u=clamp((t-turn-.68)/.32,0,1),k=u*u*(3-2*u);
  return [0,1,2].map(i=>{const at=n=>2*noise(n*3+i+phase*97)-1;return at(turn)+(at(turn+1)-at(turn))*k});
 }
 return {posture,perform,fit,brow,rest,frown};
})();
