'use strict';

function chartedLens(){return p.system==='Galileo'&&chartedOuterWrecks()}
const lensPoint=pos=>nativeWreckPoint('Galileo',pos);
// Each shelter is [x, z, radius]. Station shelters replace the radiation
// dose inside the fog cut. The smaller vignette cuts clear only the rock.
const lensClouds=[
 {name:'Kiln Ash',center:[-28163,0,-34703],axes:[15000,15000,20000],yaw:-90,visibility:1600,
  berth:[-43364,-33661,500],folds:[[-43012,-41995,500],[-42340,-28761,500]],vignettes:[[-17913,-27703,600]]},
 {name:'Courier Veil',center:[-12196,0,11142],axes:[20000,15000,20000],yaw:0,visibility:2000,
  berth:[-20278,22268,500],folds:[[-16739,24605,500]],vignettes:[[-3423,20268,600],[-11045,-3719,600],[-10937,10245,600]]},
 {name:'Warden Bank',center:[31297,0,-23857],axes:[20000,15000,25000],yaw:-90,visibility:2000,
  folds:[],vignettes:[[13032,-30383,600]]}
];
const lensShelter=([x,z,r])=>({pos:lensPoint([x,0,z]),r,edge:.2});
nativeWreckCharts.Galileo.rockFields={chart:chartedLens,fields:lensClouds.map(c=>{
 const cuts=[...(c.berth?[c.berth]:[]),...c.folds,...c.vignettes].map(lensShelter);
 return {field:c.name+' fragments',pos:lensPoint(c.center),axes:c.axes.map(n=>n-2000),angle:-c.yaw,
  cells:[400,1300,.3],rock:'ore',stencil:[[0,10],[1,10],[2,10],[3,30],[4,30],[5,60]],mobile:[20,150,40,3],
  excluded:(pos,r)=>cuts.some(cut=>dist(pos,cut.pos)<cut.r+r)};
})};
function placeLensClouds(){
 for(const cloud of lensClouds){
  const angle=-cloud.yaw*Math.PI/180;
  const bounds={name:cloud.name,pos:lensPoint(cloud.center),axes:cloud.axes,r:Math.max(...cloud.axes),cos:Math.cos(angle),sin:Math.sin(angle)};
  const berth=cloud.berth&&lensShelter(cloud.berth),cuts=cloud.folds.map(lensShelter);
  if(berth)cuts.push(berth);
  hazardZones.push({...bounds,kind:'nebula',asterCloud:cloud.name,banks:asterCloudBanks({...cloud,bitRadius:8000,movingFraction:.5},bounds),
   color:'#1e1e1e',visibility:cloud.visibility,cloudScatter:true,pockets:[],exclusions:cuts},
   {...bounds,kind:'radiation',dose:.6,exclusions:berth?[berth]:[]},
   {...bounds,kind:'sensor interference',loss:.7,hiddenChart:true});
  if(berth)hazardZones.push({...berth,name:cloud.name+' berth shielding',kind:'radiation',dose:.0012});
 }
}
