'use strict';

const rift5Point=pos=>nativeWreckPoint('Omega-5',pos);
function chartedRift5(){return p.system==='Omega-5'&&!!p.rift5FieldSurvey&&chartedOuterWrecks()}
nativeWreckCharts['Omega-5'].place=(restore,arrival)=>{
 if(!p.rift5FieldSurvey&&(p.mission||p.port===sys().planet||restore&&p.loc&&!p.port&&!arrival))return;
 p.rift5FieldSurvey=1;
 world=world.filter(e=>e.kind!=='planet'&&(e.kind!=='rock'||!/^Asteroid \d+$/.test(e.name)));
};

const rift5MineCenter=[3632,0,2547],rift5IceCenter=[466,0,-346],rift5Clearing=[4174,0,5038];
const rift5MineAxes=riftRockBasis([0,-50,0]);
function rift5InMineBoundary(local){
 const d=V.sub(local,rift5MineCenter);
 return Math.hypot(V.dot(d,rift5MineAxes[0])/16000,d[1]/10000,V.dot(d,rift5MineAxes[2])/9000)<1;
}
// Five passage clearings, a small station berth and four encounter pockets.
const rift5IcePockets=[
 [-6063,0,-16065,500],[-9147,0,-15599,500],[17620,0,-4038,500],[-1329,0,17150,500],[-15997,0,8821,500],
 [11578,0,-4985,200],[-12894,0,-4670,600],[27062,0,6126,1000],[6307,0,-18414,600],[11338,0,19808,1000]
];
function rift5InIce(local){
 if(dist(local,rift5IceCenter)>=90000||rift5InMineBoundary(local))return false;
 const [x,y,z]=V.sub(local,[-7863,100,10593]);
 if(Math.hypot(x/1500,y/1000,z/1000)<1)return false;
 return !rift5IcePockets.some(pocket=>dist(local,pocket)<pocket[3]);
}
const rift5Stencils=[
 [[.6,.2,-.2],[35,10,20]],[[.2,.8,.3],[45,20,0]],[[.4,-.7,-.2],[15,90,120]],
 [[-.3,-.3,.8],[85,0,185]],[[-.2,-.1,-.6],[105,160,25]],[[.5,-.2,-.6],[75,30,70]],[[-.7,.4,-.4],[75,30,70]]
];
const rift5Stones=rift5Stencils.map(([offset,angles])=>({offset,axes:riftRockBasis(angles)}));
const rift5MineBlast={...retailGunDamage(3500),radius:200,warheadEnergy:0};
const rift5Fields=[
 {name:'Silent Front ice',pos:rift5IceCenter,r:90000,fill:1400,sizes:[90,60,60,30,90,60],ice:true,
  stones:[0,1,2,3,4,6].map(i=>rift5Stones[i]),contains:rift5InIce,driftSpeed:15,driftSpin:3},
 {name:'Silent Front',pos:rift5MineCenter,r:16000,fill:1300,sizes:[90,0,60,90,0,0,60],ice:true,
  stones:rift5Stones,contains:local=>rift5InMineBoundary(local)&&dist(local,rift5Clearing)>=6000,
  driftSpeed:.2,driftSpin:.3}
];

function drawRift5Chart(g,coord,w,h,zoom,zone){
 const sx=(w-52)*zoom/7400,sy=(h-78)*zoom/7400,mines=zone.kind==='minefield';
 const outline=(at,rx,rz,angle=0)=>{
  const [x,y]=coord({pos:rift5Point(at)});
  g.save();g.translate(x,y);g.scale(sx,sy);g.rotate(angle);
  g.moveTo(rx,0);g.ellipse(0,0,rx,rz,0,0,2*Math.PI);g.restore();
 };
 const mineEdge=()=>outline(rift5MineCenter,16000,9000,-50*Math.PI/180);
 g.save();g.beginPath();
 if(mines){mineEdge();outline(rift5Clearing,6000,6000)}
 else{
  outline(rift5IceCenter,90000,90000);mineEdge();
  outline([-7863,100,10593],1500,1000);
  for(const pocket of rift5IcePockets)outline(pocket,pocket[3],pocket[3]);
 }
 g.fillStyle=mines?'#ed685820':'#769e9a20';g.fill('evenodd');
 g.strokeStyle=mines?'#ed685888':'#769e9a88';g.setLineDash([4,4]);g.stroke();
 if(mines){
  const [x,y]=coord({pos:rift5Point(rift5Clearing)});g.font='10px ui-monospace,monospace';
  g.fillStyle='#eed8bc';g.fillText('Silent Front clearing',x-46,y-5);
 }
 g.restore();
}
