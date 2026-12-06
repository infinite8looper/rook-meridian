'use strict';
// Retail Bw08 uses the existing Verdant survey coordinates. The D10 wing
// and its D11 leader share each faction's physical loadout.
const verdantPatrolFittings={
 hunter:{...saffronFittings.hunter,turret:'Gunslinger Mk I Turret'},
 outcast:{hull:'Stiletto',frame:4900,armor:1.17,shield:2884,type:'Positron',
  guns:[['Dragoon Type 3',3],['Dragoon Type 2',2]],turret:'Dragoon Type 1 Turret',launcher:'Javelin',missiles:8,mines:20}
};
registerFrontierPatrolSurvey('Tau-23',()=>p.verdantSurvey&&(p.slot==='free'||p.chapter>=13),[
 {key:'bw08/bounty1',name:'Eastern passage patrol',fleet:'hunter',closed:true,order:[1, 2, 3, 4, 5, 6],
  zones:[[19092, 5743, -120, 10669], [10882, -1985, -145, 12418], [10484, -10840, 140, 9896], [16945, -14265, 84, 6589], [21924, -9173, 20, 10058], [23672, 2003, 0, 12888]]},
 {key:'bw08/outcasts3',name:'Indigo approach patrol',fleet:'outcast',closed:false,order:[1, 2],
  zones:[[11128, -9724, -128, 13932], [2719, -15082, -109, 6247]]},
 {key:'bw08/outcasts4',name:'Verdant construction patrol',fleet:'outcast',closed:true,order:[1, 2, 3, 4, -1],
  zones:[[10631, -95, -42, 16686], [5092, 13692, 0, 15132], [-5004, 22085, -85, 20299], [-4983, 14476, 130, 26375]]},
 {key:'bw08/outcasts5',name:'Verdant mining patrol',fleet:'outcast',closed:true,order:[1, 2, 3, 4, 5, -2, -1],
  zones:[[16165, 2205, 3, 17355], [14916, 13014, -38, 5398], [13168, 17910, -2, 5514], [11024, 20792, -86, 4087], [11107, 17994, 144, 7228]]}
].map(route=>({...route,leaderLevel:11,cruiseArrival:true,playerSlot:[0,-50,-105],
 wingOffsets:[[0,0,0],[-45,0,-14],[45,0,-14],[-90,0,-26]],fitting:verdantPatrolFittings[route.fleet]})));
