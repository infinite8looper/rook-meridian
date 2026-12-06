'use strict';

// Hi02 bounty1, in chart coordinates. The D18 leader and D17 wing use the same
// Hammerhead package. Original formation offsets point aft along positive Z.
registerFrontierPatrolSurvey('Omicron Gamma',
 ()=>!!p.crownBurialChart&&(p.slot==='free'||p.chapter>=13),[{
  key:'hi02/bounty1',name:'Crown warrant',fleet:'hunter',leaderLevel:18,closed:true,order:[1,2,3],
  zones:[[-7643,-28621,-76,8184],[-7420,-23503,46,11734],[-3390,-24579,-178,10371]],
  cruiseArrival:true,playerSlot:[0,-50,-105],wingOffsets:[[0,0,0],[-45,0,-14],[45,0,-14]],
  fitting:{hull:'Hammerhead',frame:7900,armor:2.565164,shield:10127,type:'Molecular',
   guns:[['Reaver Mk II',6]],turret:'Gunslinger Mk I Turret',mines:5}
 }]);
