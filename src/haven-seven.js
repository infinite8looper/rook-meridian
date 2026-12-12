'use strict';

// Final fixes and Euler angles of the thirteen structural remains on the
// Veil-17 chart. Each row names something the pilot can recognise up close.
const havenRemains=[
 ['Customs watch','watch',[3259,0,-20866],[-15,0,0],'The booth faces the missing passenger bridge. The fixed seats are still bolted to the inspection floor.'],
 ['Mess deck','quarters',[2838,-300,-20816],[90,0,0],'A strip of outer wall came off with the corridor. Through the opening I could see the tables still set in their floor sockets.'],
 ['Night quarters','quarters',[3118,-100,-20419],[60,0,0],'The bunks are stacked two deep. The luggage cages opened toward the end of the corridor that tore away.'],
 ['Lift crew quarters','quarters',[2398,333,-20982],[-15,0,0],'The lift cable trunk runs right behind these berths. I would have traded for a bunk on the other side.'],
 ['Transit hotel','quarters',[3086,-200,-20885],[68,10,-18],'There is still a rail outside the room doors. A passenger could have followed it all the way to the shuttle.'],
 ['Transfer junction','junction',[3022,0,-20784],[-15,0,0],'Four lines of rivets meet at the crossing. The roof went with the bridge. The bracing stayed.'],
 ['Concourse span','span',[3026,500,-20928],[77,-15,-48],'I remember the windows along this span. They looked down on the tugs picking up their loads.'],
 ['Water tanks','tanks',[3543,0,-19958],[-15,0,0],'Four tanks share one feed manifold. The pipes are torn clean across where they entered the habitation drum.'],
 ['Freight lift bed','lift',[3006,0,-20943],[-15,0,0],'The two tracks are bent apart. The lift platform is still caught under one rail.'],
 ['Radiator bank','radiator',[2638,118,-20487],[-15,0,0],'The cooling pipes folded around the headers. Dark streaks mark the panels that burst first.'],
 ['Shutter frame','shutter',[3220,0,-20728],[-15,0,0],'Three leaves are folded against the jamb. There are hand cranks at both ends of the screw.'],
 ['Shuttle shutter','shutter',[3418,0,-20469],[-15,0,0],'I remember watching the amber stripes disappear above us. This door used to open all the way.'],
 ['Receiving hall','hall',[2919,300,-20855],[-70,0,0],'I could walk the line from the customs booth to the old bond desk from memory. The floor ends halfway there now.']
];
function havenSection(e){return havenRemains[e.havenSection-1]}
function havenNote(e){return havenSection(e)[4]}
function havenMesh(e){return Landmarks.havenRemnant(havenSection(e)[1],e.havenSection)}
// Conservative metre bounds keep distant pieces off the contact-tree build
// path until a ray, ship or camera is close to that part of the station.
const havenBounds={watch:24,quarters:36,span:48,junction:31,tanks:33,lift:27,radiator:20,shutter:20,hall:50};
function placeHavenRemains(restore,arrival){
 if(p.system!=='Sigma-17'||!chartedOuterWrecks())return;
 if(!p.havenSurvey&&restore&&p.loc&&!p.port&&!arrival)return;
 p.havenSurvey=true;
 for(const [index,[label,kind,pos,angles]] of havenRemains.entries()){
  const [pitch,yaw,roll]=angles.map(n=>n*Math.PI/180),name='Haven Seven · '+label;
  add('wreck',name,nativeWreckPoint(p.system,pos),{havenSection:index+1,entry:p.system+'/'+name,yaw,pitch,roll,scale:1,r:havenBounds[kind]});
 }
}
function inspectHavenSection(e){
 if(dist(e.pos,flight.pos)>e.r+700){notify('Approach the wreckage to read the section plates.');return}
 rememberLocation(e);observeContact(e,'Haven Seven structural survey');save();
 notify(havenNote(e),6500);
}
