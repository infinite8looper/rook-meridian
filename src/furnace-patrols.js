'use strict';

// Retail BW04 cylinder centres, bearings, lengths and path-label order. A negative
// entry traverses an already surveyed cylinder in the opposite direction.
const furnaceRoutes=[
 {key:'bw04/corsairs1',name:'Cobbler run',fleet:'corsair',closed:true,order:[1, 2, 3],
  zones:[[-25612, 3783, -177, 13598], [-24119, 1188, 24, 9170], [-23701, 8007, -29, 5980]]},
 {key:'bw04/corsairs2',name:'Ember circuit',fleet:'corsair',closed:true,order:[1, 2, 3, 4, 5],
  zones:[[-26950, 6806, -155, 8467], [-23792, 1927, 102, 10165], [-19509, 2833, -19, 4153], [-17386, 9984, 28, 11811], [-19981, 12867, -113, 11761]]},
 {key:'bw04/bounty2',name:'Cinder loop',fleet:'hunter',closed:true,order:[1, 2, 3, 4, 5, -1],
  zones:[[-16875, -13368, -26, 5988], [-22351, -1331, -24, 20464], [-21290, 10055, 69, 11043], [-17648, 7152, -163, 10256], [-18677, -4217, 176, 12968]]},
 {key:'bw04/bounty1',name:'Tin warrant',fleet:'hunter',closed:true,order:[1, 2, 3, 4],
  zones:[[-17061, -9349, -13, 13820], [-22042, -6504, -139, 10273], [-24116, -12289, 146, 4616], [-19173, -15182, 105, 7551]]},
 {key:'bw04/bounty3',name:'Long receipt',fleet:'hunter',closed:true,order:[1, 2, 3, 4, 5, 6, -2, -1],
  zones:[[-14741, -18035, 159, 6595], [-11295, -22413, 120, 5244], [-5614, -25941, 123, 8138], [6753, -27002, 83, 18087], [16051, -23059, 7, 5573], [3666, -22008, -98, 25696]]},
 {key:'bw04/hessians6',name:'Copper latch',fleet:'hessian',closed:true,order:[1, 2, 3],
  zones:[[-27316, 3195, -12, 12634], [-25687, 9230, 93, 5971], [-24324, 3060, -165, 12497]]},
 {key:'bw04/hessians7',name:'Ash watch',fleet:'hessian',closed:true,order:[1, 2, 3, 4],
  zones:[[-20925, -4007, 105, 11502], [-15821, -2252, -8, 6597], [-14242, 8835, 15, 16152], [-19183, 6959, -144, 23874]]},
 {key:'bw04/hessians8',name:'Spare wick',fleet:'hessian',closed:false,order:[1],
  zones:[[-21025, -9206, 142, 17790]]},
 {key:'bw04/hessians9',name:'Cutters’ return',fleet:'hessian',closed:true,order:[1, 2, 3, 4, -1],
  zones:[[-6331, -28015, -80, 6846], [-7234, -25850, 58, 5824], [-8914, -22783, -70, 8823], [-11359, -24363, 151, 7059]]},
 {key:'bw04/hessians10',name:'Low window',fleet:'hessian',closed:true,order:[1, 2, 3],
  zones:[[-4076, -26482, -16, 4902], [2403, -24261, 91, 14349], [3061, -26621, -109, 13775]]},
 {key:'bw04/hessians11',name:'Knife hinge',fleet:'hessian',closed:true,order:[1, 2, 3],
  zones:[[17225, -22384, -123, 7676], [9988, -24409, -89, 8051], [13200, -22319, 74, 15026]]},
 {key:'bw04/daumann2',name:'Kiln perimeter',fleet:'furnace',closed:false,order:[1, 2],
  zones:[[-17572, -4282, -10, 22061], [-15801, 11575, 36, 12344]]},
 {key:'bw04/daumann3',name:'Long shift',fleet:'furnace',closed:true,order:[1, 2, 3, 4, 5, 6, 7, 8],
  zones:[[-15446, -11879, 7, 8633], [-17058, -1418, -19, 13056], [-17122, 8697, 28, 8887], [-15014, 15136, 1, 5000], [-17309, 13968, -147, 8711], [-21472, 1578, -168, 17818], [-21419, -11275, 156, 9065], [-17642, -15699, 99, 3863]]}
].map(route=>chartPatrolRoute({...route,cruiseArrival:true,leaderLevel:route.fleet==='furnace'?12:13},furnacePoint));

// Packet legs run from the base to a fold. Hush freight lists the incoming direction first on the original chart.
const furnacePackets=[
 {id:'bw04/hessians1',name:'Hush freight',fold:'hole:Omega-41',order:[-1],zones:[[-25555,3745,-177,11834]]},
 {id:'bw04/hessians2',name:'Black salt run',fold:'hole:Omega-5',order:[1],zones:[[-26634,-5203,-165,4760]]},
 {id:'bw04/hessians3',name:'Crowfoot freight',fold:'hole:Omega-7',order:[1],zones:[[-25110,-8076,172,10585]]},
 {id:'bw04/hessians4',name:'Widow freight',fold:'hole:Dresden',order:[1,2,3],
  zones:[[-23083,-10428,160,16043],[-15764,-21979,131,12150],[4177,-23213,80,31274]]},
 {id:'bw04/hessians5',name:'Slate freight',fold:'hole:Stuttgart',order:[1,2,3,4],
  zones:[[-23093,-10371,160,16036],[-15783,-21940,132,12175],[-9164,-27571,128,5212],[-5462,-28882,80,3323]]}
].map(route=>({...route,hub:'Freital Base',segments:chartPatrolRoute(route,furnacePoint).legs}));

const furnaceRouteByKey=new Map(furnaceRoutes.map(r=>[r.key,r]));
// The company flies at difficulty twelve. The hunters and outlaw wings fly
// at thirteen, with supporting pilots one level lower in both formations.
function furnacePatrolFitting(fleet,place){
 if(fleet==='furnace')return place?saffronFittings.company:{
  hull:'Falcon',frame:6200,armor:2.192448,shield:2107,type:'Graviton',guns:[['Heavy Flashpoint',4],['Adv. Flashpoint',1]],mines:20,noDisruptor:true};
 if(fleet==='hunter'){
  const spec=place?saffronFittings.hunter:{hull:'Hammerhead',frame:7900,armor:1.368900,shield:5404,type:'Molecular',
   guns:[['Reaver Mk I',2],['Winchester Mk II',2],['Reaver Mk I',2]],mines:5};
  return {...spec,turret:'Gunslinger Mk I Turret'};
 }
 return {...saffronFittings[fleet],turret:fleet==='corsair'?'Angelito Mk I Turret':'Natter Turret'};
}
