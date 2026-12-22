// Use actual construction boundaries to move the tool groups rigidly.
// The same meshes remain untouched in the baseline frame.
export const lamp=[-.147,1.526,.021];
export function arrange(run){
 const ranges={};
 let tools;
 run(`hook=>{
  const original=buildLanternWorkshop;
  buildLanternWorkshop=kit=>original(hook(kit));
 }`)(kit=>{
  tools=kit;
  const proxy={...kit};
  for(const id of ['panel','tube'])proxy[id]=(m,p,...args)=>{
   const [x,y,z]=p,mark=k=>ranges[k]??=m.p.length;
   if(x===.99&&y===.779)mark('slab');
   if(x===-1.41&&y===.396)mark('legs');
   if(x===.47&&y===.85)mark('stem');
   if(x===-.54&&y===.841)mark('bridge');
   if(x===.47&&z<-.15)mark('grip');
   // Observe both generations of the handle without altering the live
   // scene that supplies game.png.
   if(x>.42&&x<.66&&Math.abs(y-1.027)<1e-7&&Math.abs(z+.073)<1e-7){
    mark('grip');mark('sideHandle');
   }
   if(x===-.52&&y===.961)mark('dial');
   if(x===.76&&y===.82)mark('sockets');
   if(x===.82&&y===.832)mark('tray');
   if(x===-1.18&&y===.82)mark('mug');
   if(x===.94&&y===3.08)mark('shade');
   if(x===-2.45&&y===.766)mark('desk');
   return kit[id](m,p,...args);
  };
  return proxy;
 });
 function dress(mesh,custom){
  const p=mesh.p.slice();
  function move(start,end,delta){
   const a=ranges[start],b=ranges[end];
   if(!(a<b))throw Error('Check construction boundaries '+JSON.stringify(ranges));
   for(let j=a;j<b;j++)p[j]=delta?p[j]+delta[j%3]:0;
  }
  // A cutaway below the raised knee preserves the front fascia.
  if(!(ranges.slab<ranges.legs))throw Error('Missing bench edge');
  for(let j=ranges.slab+2;j<ranges.legs;j+=3)p[j]=.66+(p[j]-.66)*(.164/.88);
  move('stem','bridge',custom?null:[-.218,0,-.013]);
  if(!custom&&ranges.sideHandle!==undefined){
   // Reproduce the first pin only in the legacy study.
   const pin=tools.mesh(),a=ranges.grip;
   tools.tube(pin,[.47,1.067-.04,-.073-.079],[.47,1.067-.04,-.073+.079],.014,.015,'#6c7878',22);
   mesh={...mesh};
   for(const field of ['p','c','n','e']){
    const target=field==='p'?p:mesh[field]=mesh[field].slice();
    const from=field==='e'?a/3:a,to=field==='e'?ranges.dial/3:ranges.dial;
    if(pin[field].length>to-from)throw Error('Check original press pin dimensions');
    for(let j=from;j<to;j++)target[j]=pin[field][j-from]??0;
   }
  }
  move('grip','dial',custom?null:[-.218,0,-.013]);
  for(let j=ranges.dial;j<ranges.sockets;j+=3){
   p[j]+=.136;p[j+1]-=.031;
  }
  move('sockets','tray',[-.096,0,.161]);
  move('tray','mug',[-.368,0,.355]);
  move('mug','shade',[.534,0,-.034]);
  move('shade','desk',null);
  return {...mesh,p,fixtureRanges:{cup:[ranges.mug,ranges.shade],base:[ranges.bridge,ranges.grip]}};
 }
 function taskLight(){
  const m=tools.mesh(),gold='#c18c4d',iron='#473326';
  const rod=(a,b,r,color=iron,e=0)=>tools.tube(m,a,b,r,r,color,16,e);
  const turn=(h,H,r,R,color,e=0)=>tools.tube(m,[0,h,0],[0,H,0],r,R,color,80,e);
  const sections=[[-.076,.121],[-.073,.123],[-.071,.12],[-.063,.117],[-.043,.112],[-.021,.100],[0,.082],[.008,.075],[.011,.076],[.015,.075],[.017,.069],[.032,.046],[.034,.038],[.041,.038],[.043,.032]];
  for(let i=1;i<sections.length;i++){
   const [h,r]=sections[i-1],[H,R]=sections[i];
   turn(h,H,r,R,[1,8,9,12].includes(i)?gold:'#94603c',.025);
  }
  turn(-.079,-.076,.113,.117,'#ff992d',.18);
  turn(-.081,-.079,.092,.107,'#ffa13b',.42);
  turn(-.084,-.081,.033,.079,'#ffd283',.76);
  for(let i=0;i<24;i++){
   const t=i*Math.PI/12,x=Math.cos(t),z=Math.sin(t);
   rod([.113*x,-.055,.113*z],[.118*x,-.055,.118*z],.0028,gold);
  }
  for(let i=0;i<5;i++)turn(.042+.004*i,.046+.004*i,.03,.03+i%2*.003,i%2?iron:gold);
  const end=[.199,.011,-.066],far=[.383,-.447,-.537];
  for(const d of [-.018,.018]){
   rod([0,.058,d],[.199,.011,-.066+d],.008,gold);
   rod([.199,.011,-.066+d],[.383,-.447,-.537+d],.012,iron);
  }
  rod(end,far,.008,gold);
  for(const [x,y,z] of [end,far]){
   for(const [d,r,c] of [[.032,.022,iron],[.034,.017,gold],[.039,.008,iron]])rod([x,y,z-d],[x,y,z+d],r,c);
  }
  return m;
 }
 return {dress,custom:make=>make(tools),taskLight,hardware:()=>fittings(tools,true),crib:()=>fittings(tools,false)};
}

function fittings({mesh,tube,box},seat){
 const m=mesh(),gold='#7c674f',steel='#74695a',iron='#40352f',black='#2c2320',leather='#644332';
 const rod=(a,b,r,c=steel,sides=12)=>tube(m,a,b,r,r,c,sides);
 function jack(a,b,r){
  const at=t=>a.map((v,k)=>v+t*(b[k]-v));
  rod(a,b,r,steel);
  rod(a,at(.58),r*1.55,iron);
  for(const t of [0,.08,.14,.50,.56,.93])rod(at(t),at(t+.027),r*1.76,gold);
 }
 if(seat){
  // The stamped cheek carries a paired damper, flex hose and lugs.
  const z=.302;
  for(const [x,y] of [[-.258,.53],[-.242,.725],[-.108,.303],[-.04,.10]]){
   rod([x,y,.244],[x,y,.338],.0263,iron);
   rod([x,y,.338],[x,y,.342],.017,gold,8);
   rod([x-.007,y,.342],[x+.007,y,.342],.0015,black);
  }
  jack([-.27,.124,z],[-.243,.539,z],.019);
  for(let i=0;i<2;i++){
   const l=-.239+.059*i;
   jack([l,.099,z+.03],[l+.079,.302,z+.03],.014);
   rod([l+.079,.302,.247],[l+.079,.302,z+.035],.019,iron);
  }
  const path=[[-.242,.748],[-.28,.724],[-.299,.626],[-.337,.449],[-.365,.239],[-.371,.101],[-.296,.042],[-.133,.062],[-.051,.119],[.104,.114]];
  for(let i=1;i<path.length;i++){
   const a=[...path[i-1],z+.025],b=[...path[i],z+.025];
   rod(a,b,.012,black);
   rod(a,a.map((x,k)=>x+(b[k]-x)*.13),.017,gold);
  }
  for(let j=0;j<8;j++){
   const x=-.303+j*.088;
   rod([x,.067,.246],[x,.067,.274],.009,steel,8);
  }
  for(const t of [-.111,.111]){
   // Saddle straps stand just clear of the worn leather.
   const a=[-.165,.814,t],b=[-.006,.35,t],at=h=>a.map((x,k)=>x+h*(b[k]-x));
   for(let j=1;j<=16;j++)for(const z of [-.023,.023]){
    const pt=q=>at(q).map((x,k)=>k===2?x+z:x);
    rod(pt((j-1)/16),pt(j/16),.003,leather);
   }
   for(const h of [.27,.57]){
    const [x,y]=at(h);
    for(const dy of [0,.041])rod([x,y+dy,t-.031],[x,y+dy,t+.031],.004,steel);
    for(const dz of [-.031,.031])rod([x,y,t+dz],[x,y+.041,t+dz],.004,steel);
   }
  }
 }else{
  // The jig closes the gap under the seat. Both cams have grease
  // cups and the front stretcher carries a series of machine bolts.
  box(m,[-.304,.844,.186],[.694,.046,.119],iron);
  for(let j=0;j<10;j++){
   const x=-.624+.071*j;
   rod([x,.847,.243],[x,.847,.25],.012,black);
   rod([x,.847,.25],[x,.847,.256],.0081,steel,6);
   if(j%3===1)rod([x,.866,.194],[x,.885,.194],.015,gold);
  }
  box(m,[-.384,.854,.296],[.061,.067,.045],iron);
  jack([-.465,.862,.189],[-.191,.923,.186],.014);
  // Multibank bottles, pipe unions and crib drawers at the rear wall.
  box(m,[.971,1.404,-1.335],[1.424,.066,.258],iron);
  box(m,[.971,1.427,-1.202],[1.424,.021,.014],steel);
  for(let i=0;i<12;i++){
   const x=.333+.116*i,z=-1.335;
   for(let j=0;j<4;j++){
    const y=.55+.236*j;
    box(m,[x,y,z],[.113,.231,.214],j%2?iron:black);
    box(m,[x,y,z+.114],[.104,.212,.014],j%3?'#694a34':iron);
    box(m,[x,y+.05,z+.125],[.064,.021,.013],gold);
    rod([x-.019,y-.036,z+.124],[x+.019,y-.036,z+.124],.006,steel);
   }
   const y=1.437,H=y+.058+.026*((7*i)%5),r=.028+.006*(i%3);
   tube(m,[x,y,z],[x,H,z],r,r,[gold,iron,steel][i%3],28);
   tube(m,[x,H,z],[x,H+.024,z],r,.021,steel,28);
   for(const h of [y+.013,H-.036])rod([x,h,z],[x,h+.011,z],r+.004,black);
   rod([x,H+.023,z],[x,H+.063,z],.019,black);
   rod([x,H+.049,z],[x,H+.054,z],.024,gold);
  }
  for(let j=0;j<5;j++){
   const x=.18+.073*j;
   jack([x,1.03,-1.71],[x,2.19,-1.71],.022);
  }
 }
 return m;
}
