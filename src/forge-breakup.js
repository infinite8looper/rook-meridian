'use strict';

// The same timestamp that withdraws the service heads drives the six
// ruptures. Only one copy of each section is uploaded across all slips.
function forgeShellAvailable(sortie){
 return sortie&&!sortie.legacyStrike&&chartedForge()&&shipMesh(39).forgeCuts;
}
function forgeRuptures(sortie,eye){
 if(!sortie?.releasedAt||!forgeShellAvailable(sortie))return null;
 let effects=null;
 for(const [slot,berth] of loadedPrototypeBerths()){
  const release=sortie.releasedAt['prototype'+slot];
  if(release==null)continue;
  const age=sortie.clock-release;
  if(age<0||age>=3.8)continue;
  const range=dist(eye,berth.hull);
  if(range>14000)continue;
  const turn=berth.orientation[1]?Math.PI:0;
  (effects??=[]).push({type:'detonation',age,ttl:3.5,size:99,slot,pos:berth.hull,axes:V.basis(turn,0,turn),range});
 }
 return effects;
}
function forgeShellPiece(index){
 const source=shipMesh(39),cuts=source.forgeCuts,a=cuts[index],b=cuts[index+1];
 const piece={surfaceTexture:source.surfaceTexture};
 for(const key of ['p','c','n'])piece[key]=source[key].slice(a,b);
 piece.e=source.e.slice(a/3,b/3);
 return piece;
}
// The blade and its joining ribs are contiguous in the ship builder.
// Turn the blade around its own centre of mass after the hot roots part.
// The two vanes facing the deck are caught by the clamps and burn up first.
function forgePiecePose(effect,index){
 const {slot,age,axes,pos}=effect;
 const arm=Math.floor((index-1)/2),rib=index>0&&index%2===0;
 const angle=Math.PI*.5+arm*(2*Math.PI/5);
 const outward=[Math.cos(angle),Math.sin(angle),0];
 const release=index?.085+.044*((arm*3+slot)%5):0;
 const t=Math.max(0,age-release),deck=index&&outward[1]<-.3;
 const span=rib?.83:!index?1.92:deck?1.27:2.25+.16*((slot+arm)%3);
 if(t>=span)return null;
 const fade=smoothStep(clamp((t/span-.30)/.70,0,1));
 if(!index||rib)return {pos,axes,fade,t};
 const speed=deck?3:arm===0?48:21+4*((slot+arm)%3);
 const drift=t-.11*(1-Math.exp(-t/.11));
 const lift=V.add(V.mul(outward,drift*speed),[0,0,drift*(deck?2:arm===0?-4:-24)]);
 const spin=drift*(deck?.034:arm===0?.22:.46),pivot=V.add(V.mul(outward,.72),[0,0,-.51]);
 const pose=V.basis(spin*outward[0],spin*outward[1],spin*Math.sin(slot+arm)*1.55);
 const offset=V.sub(pivot,mountToWorld(pivot,[0,0,0],pose,1));
 return {pos:mountToWorld(V.add(lift,V.mul(offset,48)),pos,axes,1),
  axes:pose.map(v=>mountToWorld(v,[0,0,0],axes,1)),fade,t};
}
function drawForgeRupture(r,effect){
 const {slot,age,pos,axes,range}=effect;
 const at=v=>mountToWorld(v,pos,axes,1);
 const close=range<1900,near=range<750;
 for(let i=0;i<11;i++){
  const part=forgePiecePose(effect,i);
  if(!part)continue;
  // Signal components are local time, incandescence, loss of material
  // and the part type. No per-frame vertex rewrites or scaled-down ships.
  const heat=(1-Math.exp(-part.t*11))*(1-part.fade*.65);
  r.mesh('forge-fan-'+i,()=>forgeShellPiece(i),part.pos,48,part.axes,
   {mode:0,signal:[part.t,heat,part.fade,!i?-2:i%2?-3:-4],opacity:1-part.fade});
 }
 const pulse=Math.exp(-age*2.45);
 if(age<1.9)r.glow(pos,'#ffbe69',Math.max(5,range*.021)*pulse+102*pulse);
 if(!close)return;
 // Stagger the vents along the keel. Each jet sheds hot metal on a
 // ballistic path. A local seed keeps the same trajectories on Continue.
 const roll=seeded('forge rupture '+slot);
 for(let i=0;i<10;i++){
  const theta=Math.PI*.5+2*Math.PI*(i%5)/5;
  const x=Math.cos(theta),y=Math.sin(theta);
  const root=[x*18,y*18,(i<5?-31:-5)+roll()*12];
  const t=age-.048*i;
  if(t<=0)break;
  if(t<1.25){
   const s=(1-t/1.25)*(1+.18*Math.sin(22*t+i*5));
   const nozzle=at(root);
   r.glow(nozzle,'#ff7024',43*s);r.glow(nozzle,'#ffebbc',9*s);
  }
  for(let k=0;k<24;k++){
   const life=.39+roll()**2*2.40,elapsed=t-roll()*.49;
   const thrust=22+roll()*83,lateral=(roll()-.5)*145;
   const velocity=[x*thrust-y*lateral,y*thrust+x*lateral,(roll()-.46)*176];
   const width=.103+.36*roll()**4,twist=roll()*7;
   if(elapsed<0||elapsed>=life||(!near&&k%3))continue;
   const end=at(V.add(root,V.mul(velocity,elapsed)));
   const energy=1-elapsed/life;
   if(energy>.38&&k%2===1)r.glow(end,'#ff9948',6*energy);
   if(k%6===0){
    r.mesh('forge-shale',Landmarks.blastPlate,end,(.65+width*5)*smoothStep(clamp(energy*4,0,1)),V.basis(twist+t*1.7,t*2,twist+t*1.4));
    r.glow(end,'#ff7024',energy*3.4);
   }
   const tail=at(V.add(root,V.mul(velocity,Math.max(0,elapsed-.093*energy))));
   r.beam(end,tail,energy>.8?'#fff0bd':energy>.48?'#ffae43':'#c1532a',width*energy);
  }
 }
}
