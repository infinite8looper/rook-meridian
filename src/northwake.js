'use strict';

// Iw02's eastern rock bases, western orbital junction and four openings all
// share one translation. The northern base retains its existing game berth.
registerNativeWrecks('Hudson',{offset:[-18146,50,22391],orientStations:true,legacyPort:'Atka',ports:[
 ['Barrow Base',17972,-21771,0],['Dawson Base',17081,13626,0],['Atka',-21825,848,0],
 ['gate:Hamburg',1294,36378,20],['gate:Texas',-2052,-36423,160],['hole:Texas',-16196,-26617,180],['hole:Bering',25719,16622,90]
],lanes:[
 {from:'gate:Hamburg',to:'Atka',rings:[[28,33868],[-3743,27384],[-7514,20901],[-11285,14418],[-15055,7935],[-18826,1452]]},
 {from:'gate:Texas',to:'Atka',rings:[[-2939,-34062],[-6165,-27292],[-9392,-20521],[-12618,-13751],[-15845,-6980],[-19071,-210]]}
],place(){
 Object.assign(laneRoutePort('Atka'),{uninhabited:true,texture:'ice',r:2000,scale:2000,spin:0,avoidRadius:northwakeAtmosphere.lethalRadius});
 for(const e of world)if(e.kind==='hole')e.chartedFold=true;
 world=world.filter(e=>e.kind!=='rock'||!/^Asteroid \d+$/.test(e.name));
}},[]);

frontierBatteries.Hudson={chart:chartedOuterWrecks,anchor:[['Barrow Base',[17972,0,-21771]]],groups:[
 {name:'Verdant Rest watch',faction:'Xenos',armor:13,guns:2,fixes:[[17959,0,-20338],[16496,0,-21068],[19632,0,-21095]]},
 {name:'Indigo Rest watch',faction:'Liberty Rogues',armor:13,guns:2,fixes:[[15699,0,12222],[18732,0,12042],[18791,0,14369]]}
]};

const northwakePoint=pos=>nativeWreckPoint('Hudson',pos);
function chartedNorthwake(){return p.system==='Hudson'&&chartedOuterWrecks()}
nativeWreckCharts.Hudson.primary={name:'Northwake primary',pos:northwakePoint([0,0,0]),radius:2000,atmosphere:5000,
 lethalCenter:northwakePoint([-4,0,-13]),lethalRadius:5000,color:'#8c97fe'};
const northwakeAtmosphere={name:'Atka',pos:northwakePoint([-21825,0,848]),lethalRadius:2075,damage:2000000};

// All three retail asteroid files omit a lootable zone. Use their own
// static stencils and keep the dynamic rocks barren as well.
nativeWreckCharts.Hudson.rockFields={chart:chartedNorthwake,fields:[
 {field:'Sitka Field',center:[-18455,0,-24229],axes:[15000,9000,15000],cells:[400,1650,.5],stencil:[[0,30],[1,10],[2,30],[4,10],[5,30]],
  spheres:[[-16192,-26592,500],[-24844,-13855,600]],cut:[-11005,-17136,155,520,520,38020]},
 {field:'Kenai Field',center:[21129,0,-18668],axes:[12000,10000,20000],yaw:40,cells:[400,1500,.4],stencil:[[0,10],[1,10],[2,60],[3,30],[4,10],[5,60]],
  spheres:[[17970,-21765,500]]},
 {field:'Wrangell Field',center:[19979,0,19320],axes:[15000,10000,20000],yaw:-40,cells:[400,1500,.4],stencil:[[0,10],[1,60],[2,30],[4,30],[5,60]],
  spheres:[[17084,13618,500],[25722,16625,500]]}
].map(({center,yaw=0,spheres,cut,...field})=>{
 const gaps={clear:spheres.map(([x,z,r])=>({pos:northwakePoint([x,0,z]),r})),cuts:[]};
 if(cut){
  const [x,z,yaw,w,h,l]=cut;
  gaps.cuts.push({pos:northwakePoint([x,0,z]),basis:V.basis(yaw*Math.PI/180),half:[w/2,h/2,l/2]});
 }
 // insideMining applies the inverse yaw to each point to recover its local axes.
 return {...field,pos:northwakePoint(center),angle:-yaw,rock:'ore',mobile:[10,150,15,3],excluded:(pos,r)=>furnaceClearing(gaps,pos,r)};
})};
