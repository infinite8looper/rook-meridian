'use strict';
// Recoverable recording shells contain the much smaller spools which
// appear in Ena's playback deck. Keep their colour and stripe consistent.
function buildCarbonHardware(part,{mesh,tube,box,quad,shade,grow}){
 const m=mesh(),iron='#3c4347',copper='#b56b40',silver='#a89e90',ivory='#e1cc9e',
  gold='#df7827',rubber='#1c2026',rng=grow(713);
 const rod=(a,b,r,c,n=8,e=0)=>tube(m,a,b,r,r,c,n,e);
 if(part==='sample'){
  const ring=(x,d,r,c,e)=>rod([x-d/2,0,0],[x+d/2,0,0],r,c,32,e);
  ring(0,3.91,1.01,iron);ring(0,3.06,1.09,copper);ring(0,1.66,1.124,ivory);
  for(let i=0;i<64;i++){
   const p=(j,k)=>{const a=j*Math.PI/32;return [.39*Math.sin(a)+k*.177,1.139*Math.sin(a),-1.139*Math.cos(a)]};
   quad(m,p(i,1),p(i+1,1),p(i+1,-1),p(i,-1),shade(gold,.88+rng()*.23),0,[0,0,0]);
  }
  for(const s of [-1,1]){
   for(const [x,d,r,col] of [[.86,.046,1.13,iron],[1.43,.26,1.227,silver],[1.65,.12,1.18,rubber],
    [1.97,.18,1.16,iron],[2.1,.092,.89,silver],[2.177,.075,.71,rubber]])
    ring(x*s,d,r,col);
   for(let i=0;i<4;i++)ring(s*(1.61+i*.089),.055,1.127,rubber);
   for(let j=0;j<12;j++){
    const a=Math.PI*j/6;
    const mount=r=>[s*1.43,r*Math.cos(a),r*Math.sin(a)];
    rod(mount(1.19),mount(1.26),.071,iron,6);
   }
   ring(2.23*s,.054,.42,'#ffb250',.78);
   for(const k of [-1,1]){
    box(m,[1.43*s,1.255*k,0],[.33,.27,.41],iron);
    rod([1.43*s,1.32*k,0],[1.43*s,1.58*k,0],.086,silver);
   }
  }
  for(const k of [-1,1])rod([-1.47,k*1.58,0],[1.47,k*1.58,0],.093,silver);
  box(m,[0,1.22,0],[1.22,.232,.81],iron);
  for(let j=0;j<5;j++)box(m,[(j-2)*.21,1.266,-.417],[.118,.069,.032],gold,.62);
 }else if(part==='hatch'){
  // +X faces the camera. Front edge rests on the hinge, rear lip
  // oscillates as a single rigid panel. Local origin at the hinge axis.
  box(m,[.024,0,-1.01],[.089,1.92,2.02],'#c6b49c');
  box(m,[.067,0,-1.01],[.024,1.81,1.94],'#dfccad');
  for(const y of [-.76,.76])for(const z of [-1.814,-.21]){
   if(y<0&&z<-1)continue;
   rod([.072,y,z],[.099,y,z],.093,iron,8);
   rod([.095,y,z],[.126,y,z],.055,silver,6);
  }
  for(let i=0;i<78;i++){
   const z=-.07-1.88*rng(),y=1.78*rng()-.89;
   box(m,[.082,y,z],[.008,.004+.013*rng(),.014+rng()**6*.14],rng()<.6?silver:ivory);
  }
 }else if(part==='seal'){
  box(m,[0,0,-1.01],[.086,2.028,2.124],rubber);
  for(const y of [-.75,.75])rod([.08,y-.166,0],[.08,y+.166,0],.081,silver);
  for(let i=0;i<6;i++){
   box(m,[.051,-.802+i*.116,-1.954],[.023,.086,.108],gold,.83);
  }
 }
 if(part==='hatch'||part==='seal'){
  // Span the single ceramic tile aft of the medical marking.
  for(let i=2;i<m.p.length;i+=3)m.p[i]*=.89;
 }
 m.canvasDepth=true;m.materialScale=.41;
 return m;
}
function drawAcousticSample(r,pos,basis,t,n){
 r.mesh('carbon-sample',()=>Landmarks.carbonHardware('sample'),pos,1,basis,r.gl?0:8,'#ffffff','art/material-hull.webp');
 for(const s of [-1,1])r.glow(mountToWorld([2.28*s,0,0],pos,basis,1),'#ffa741',.65+Math.max(0,Math.sin(t*4+n))**6);
}
