import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function survey(){
 const {run}=game();
 run(`p=newPilot('free');p.system='New York';spawnLocal();enterFlight();
 const gate=laneRoutePort('gate:Alaska'),from=slateSurveyPoint(55800,0,8000);
 const local=pos=>frostlineMinefieldPoint(pos),mined=pos=>insideFrostlineMines(local(pos));
 const fly=(start,end)=>{
  let at=start;
  for(let n=0;n<600;n++){
   const goal=frostlineCourse(at,end)||end;
   const next=V.mix(at,goal,Math.min(1,250/Math.max(.001,dist(at,goal))));
   if(mined(next)||mined(V.mix(at,next,.5)))throw Error("Outside clearance "+local(next));
   if(dist(next,end)<1)return true;
   at=next;
  }
  throw Error("Route stalled at "+local(at)+" to "+local(end));
 };`);
 return run;
}

test('Go To keeps the gate selected and uses the surveyed opening instead of a chord through the belt',()=>{
 const run=survey();
 assert.ok(run(`mined(V.mix(from,gate.pos,.4))&&!frostlineClear(local(from),local(gate.pos))`));
 run(`flight.pos=from.slice();focusId=gate.id;keyFlight('F2',{});
 const fix=autopilotObstacle(gate,flight);
 const selected=focusId===gate.id&&flight.auto===gate.id&&flight.autoMode==='goto';`);
 assert.ok(run('selected&&fix&&flight.orbitalDetour&&frostlineClear(local(from),local(fix))'));
 assert.ok(run('fly(from,gate.pos)&&fly(gate.pos,from)'));
 assert.ok(run('!frostlineCourse(frostlineLanePoint(6200),gate.pos)'));
 assert.ok(run('!frostlineCourse(frostlineLanePoint(6500),frostlineLanePoint(3100,570))'));
 assert.ok(run('dist(frostlineCourse(frostlineLanePoint(6500,500),from),frostlineLanePoint(10200))<.01'));
 assert.ok(run('!frostlineCourse(from,slateSurveyPoint(67800,0,22000))'),'retain an explicit target inside the belt');
 run('p.zone21Survey=0');
 assert.ok(run('!autopilotObstacle(gate,flight)'),'old unsurveyed saves keep their approach');
});

test('the nearest triggers cannot project through the ceiling, basin wall or outer boundary',()=>{
 const run=survey();
 run(`const c=Math.cos(frostlineLaneAngle),s=Math.sin(frostlineLaneAngle);
 // A former cell in the first bend triggered only eight metres from
 // this point even though it lies seven metres below the ceiling.
 flight.pos=slateSurveyPoint(71890+2547*s+711*c,618,15440+2547*c-711*s);
 updateFrostlineMines();
 const hazards=world.filter(e=>e.frostlineCell);
 const center=local(flight.pos);`);
 assert.ok(run('hazards.length>0&&!mined(flight.pos)&&hazards.every(e=>dist(e.pos,flight.pos)>e.trigger)'));
 assert.ok(run('!hazards.some(e=>e.fenceMine==="frost/199/1/48/1")'));
 assert.ok(run('insideFrostlineMines([center[0],633,center[2]])&&!insideFrostlineMines([center[0],633,center[2]],32)'));
 assert.ok(run('!insideFrostlineMines([80122,2010,12444],32)&&insideFrostlineMines([80122,2040,12444],32)'));
 assert.ok(run('!insideFrostlineMines([101625,0,2050],32)&&insideFrostlineMines([101590,0,2050],32)'));
});

test('the gate is reachable from both faces and from above and below the exclusion ellipsoid',()=>{
 const run=survey();
 assert.ok(run(`(()=>{
  for(let i=0;i<40;i++){
   const angle=i*2.4,r=1.13+.22*(i%5),height=9600*Math.sin(i*3.71);
   const point=slateSurveyPoint(81640+20000*r*Math.cos(angle),height,2050+30000*r*Math.sin(angle));
   fly(point,gate.pos);fly(gate.pos,point);
  }
  for(const y of [-27500,27500]){
   const point=slateSurveyPoint(80632,y,12299);
   fly(point,gate.pos);fly(gate.pos,point);
  }
  return true;
 })()`));
});

test('the lane display predicts vertical drift, respects the open basin and leaves the rest of Meridian clear',()=>{
 const run=survey();
 run(`const sample=(along,height,dy)=>{
  flight.pos=frostlineLanePoint(along,height);flight.vel=[0,dy,0];return frostlineLaneReading();
 }`);
 assert.match(run('sample(5000,0,0).label'),/625 m CLEAR/);
 for(const sign of [-1,1]){
  assert.equal(run('sample(5000,'+sign*500+','+sign*75+').warning'),true);
  assert.equal(run('sample(5000,'+sign*500+','+-sign*75+').warning'),false);
  assert.match(run('sample(5000,'+sign*800+',0).label'),/OFF COURSE/);
  assert.match(run('sample(800,'+sign*700+',0).label'),/OFF COURSE/);
  assert.match(run('sample(830,'+sign*500+','+sign*110+').label'),/TO EDGE/);
 }
 assert.equal(run('sample(800,0,0)'),null);
 assert.equal(run('sample(-6000,0,0)'),null);
 assert.equal(run('sample(20000,0,0)'),null);
 assert.equal(run("p.system='Alaska';sample(5000,0,0)"),null);
});

test('the helm counts down to the first edge and turns with the pilot, including inverted flight',()=>{
 const run=survey();
 run(`const drift=(height,dy)=>{
  flight.pos=frostlineLanePoint(5000,height);flight.vel=[0,dy,0];return frostlineLaneReading()
 };`);
 for(const sign of [-1,1]){
  const seconds=run('drift('+sign*500+','+sign*75+').seconds');
  assert.ok(Math.abs(seconds-125/75)<.005);
  assert.equal(run('Math.sign(frostlineHelmAngle(frostlineLaneReading().correction,V.basis(0,0,0)))'),sign);
  assert.equal(run('Math.sign(frostlineHelmAngle(frostlineLaneReading().correction,V.basis(0,0,Math.PI)))'),-sign);
  assert.equal(run('drift('+sign*500+','+-sign*75+').correction'),null);
  assert.equal(run('drift('+sign*800+',0).seconds'),null);
 }
 assert.equal(run('frostlineHelmAngle([0,0,10],V.basis(0,0,0))'),null);
});

test('a diagonal approach predicts the nearer side wall even if the roof would also be crossed',()=>{
 const run=survey();
 run(`const axis=frostlineLanePoint(5000),side=V.unit(V.sub(slateSurveyPoint(71890+Math.cos(frostlineLaneAngle),0,15440-Math.sin(frostlineLaneAngle)),frostlineLanePoint(0)));
 flight.pos=V.add(V.add(axis,V.mul(side,1150)),[0,490,0]);
 flight.vel=V.add(V.mul(side,100),[0,95,0]);
 const wall=frostlineLaneReading();`);
 assert.ok(Math.abs(run('wall.seconds')-1)<.005);
 assert.ok(run('V.dot(wall.correction,side)<-1249&&wall.correction[1]<-584'));
});
