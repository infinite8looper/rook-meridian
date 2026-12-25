'use strict';
// The evening Rook lands at Hearth is a wet one. Rain falls past the open side
// of the arcade and runs down the outside of the bar's tall panes.
const hearthRain=(()=>{
 const dry='art/horizon-capital.webp',wet='art/horizon-capital-rain.webp',tall=9,speed=8.6,drop=2.2;
 // It lasts from the landing until he takes the Waylark up to meet Ward, and a
 // save made in between comes back to it. Every later visit has its usual sky.
 function evening(){
  if(p?.port!=='Manhattan')return false;
  const m=p.mission;
  return !!p.recruitment||m?.source==='story'&&p.slot==='classic'&&m.index===0&&!m.step&&!m.meeting?.met;
 }
 const over=path=>path===dry&&evening()?wet:path,horizon=()=>over(dry);
 // The bar was painted twice from each spot, in the rain and on a clear night.
 const plate=path=>evening()?path:path.replace('.webp','-dry.webp');
 const blank=()=>({p:[],n:[],c:[],e:[]});
 // Each strip faces the bar along the negative X axis.
 function strip(m,x,y,z,long,wide,lean,tone,e){
  const a=[x,y,z-wide],b=[x,y,z+wide],c=[x,y+long,z+wide+lean],d=[x,y+long,z-wide+lean];
  for(const q of [a,b,c,a,c,d]){m.p.push(...q);m.n.push(-1,0,0);m.c.push(...tone);m.e.push(e)}
 }
 // Two periods stacked, so the sheet can slide down one period and repeat.
 function falling(){
  const m=blank(),random=seeded('Hearth evening rain');
  for(const [x,count,wide,shade] of [[12.5,190,.010,.95],[19,260,.017,.8],[30,300,.028,.68]])for(let i=0;i<count;i++){
   const y=tall*random(),z=-10+48*random(),long=.5+.8*random();
   for(const k of [0,1])strip(m,x,y+k*tall,z,long,wide,.10*long,[.60*shade,.74*shade,.93*shade],-1);
  }
  return m;
 }
 // Runs of water on the panes. They pass behind the stone at top and sill.
 function runs(){
  const m=blank(),random=seeded('Hearth bar glass');
  for(const bay of [12,19])for(let i=0;i<74;i++){
   const z=bay+(random()<.5?-1:1)*1.52+(random()*2-1)*1.38,y=.3+drop*random(),long=.05+.30*random()**2,wide=.0016+.0022*random();
   for(const k of [0,1])strip(m,-12.40,y+k*drop,z,long,wide,0,[.52,.70,.90],-2);
  }
  return m;
 }
 function night(){
  const {panes}=Landmarks.hearthBarRoom();
  return {...panes,c:Array.from(panes.c,(_,i)=>[.10,.29,.56][i%3])};
 }
 // The raised landing decks in the bar's paintings cross behind the shuttle
 // stands, with lamps along both edges and red beacons on the masts.
 function decks(){
  const m=blank(),faces=[[0,1,2],[1,2,0],[2,0,1]];
  const block=(at,half,tone,e=0)=>{for(const [a,b,c] of faces)for(const s of [-1,1]){
   const corner=(u,v)=>{const q=at.slice();q[a]+=s*half[a];q[b]+=u*half[b];q[c]+=v*half[c];return q},[p,q,w,x]=[corner(-1,-1),corner(1,-1),corner(1,1),corner(-1,1)],n=[0,0,0];n[a]=s;
   for(const k of s>0?[p,q,w,p,w,x]:[p,w,q,p,x,w]){m.p.push(...k);m.n.push(...n);m.c.push(...tone);m.e.push(e)}
  }};
  const iron=[.075,.105,.15],amber=[1,.42,.10],red=[1,.10,.06];
  for(const [x,y,from,to,bay] of [[66,12.5,-96,90,13],[84,18.5,-120,60,17]]){
   block([x,y,(from+to)/2],[2.6,.55,(to-from)/2],iron);block([x-2.7,y+1.25,(from+to)/2],[.07,.06,(to-from)/2],iron);
   for(let z=from;z<=to;z+=bay){block([x,y/2,z],[.75,y/2,.75],iron);block([x,y-1.4,z],[2.2,.35,1.5],iron)}
   for(let z=from+1;z<to;z+=2.6)block([x-2.75,y+.10,z],[.06,.13,.62],amber,.42);
   for(let z=from+bay/2;z<to;z+=bay*2){block([x,y+3.2,z],[.12,3.0,.12],iron);block([x,y+6.4,z],[.22,.22,.22],red,.6)}
  }
  return m;
 }
 // A later evening can be wet too, and a painted room brings its own glass.
 function draw(r,clock,rain=evening(),panes=true,at=[0,-.3,0],turn=0){
  r.mesh('Hearth raised landing decks',decks,at,1,V.basis(turn),17);
  if(rain)r.mesh('Hearth falling rain',falling,[0,-.3-(clock*speed)%tall,0],1,V.basis(),25);
  if(r.gl||!panes)return;
  // The software glass has no moving water of its own, and its tint is thin.
  // Looking straight out from the last pane, one thickness is enough.
  if(r.cam.eye[0]<-13.3)r.mesh('Hearth night glass',night,V.add(hearthBarOrigin,[.03,0,0]),1,V.basis(),25);
  if(rain)r.mesh('Hearth water on the glass',runs,[0,-(clock*.16)%drop,0],1,V.basis(),25);
 }
 return {plate,horizon,over,evening,draw};
})();
