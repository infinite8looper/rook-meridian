import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from './helpers/legacy-game.mjs';

function lantern(){
 const run=game();
 run(`p.system='Magellan';spawnLocal();enterFlight();
 const port=laneRoutePort('Mactan Base');
 function visit(t,basis=V.basis()){
   const parts=[],lights=[],clouds=[];
   visitLanternMine(port,{
    mesh(key,build,pos,scale,axes){parts.push({key,mesh:build(),at:V.sub(pos,port.pos),scale,axes})},
    glow(pos,color,size){lights.push({at:V.sub(pos,port.pos),color,size})},
    card(path,pos,size){clouds.push({at:V.sub(pos,port.pos),size,path})}
   },basis,t);
   return {parts,lights,clouds,get:key=>parts.find(p=>p.key===key)};
 }`);
 return run;
}

test('the cut clears all four separators, the flight corridor and the pressure door',()=>{
 const run=lantern();
 run(`const seen=visit(0),ice=seen.get('lantern-ice-core'),works=seen.get('lantern-mining-works');
 const ahead=[0,0,1],surface=(x,y)=>ice.scale*meshContact(ice.mesh,[x/ice.scale,(y-ice.at[1])/ice.scale,-2],ahead,4).distance-2*ice.scale+ice.at[2];`);
 for(const y of [26,36,47,53]){
  assert.ok(run(`[-42,-22,-2,18].every(x=>surface(x,${y})>-76)`));
 }
 for(const y of [-7,0,7])assert.ok(run(`[-14,0,14].every(x=>!meshContact(works.mesh,[x,${y},-270],ahead,142)&&surface(x,${y})>-128)`));
 assert.ok(run(`[-80,-60,-40,40,60,80].every(x=>surface(x,-42)<-76)`));
 assert.ok(run(`ice.mesh.p.every(Number.isFinite)&&ice.mesh.n.every(Number.isFinite)&&ice.mesh===visit(8).get(ice.key).mesh`));
});

test('paired drive wheels take up the cage travel on the correct side and the crown and guides clear each other',()=>{
 const run=lantern();
 run(`const works=Landmarks.lanternWorks(),at=t=>visit(t).get('lantern-ore-lift');
 const y=at(0).mesh.p.filter((_,i)=>i%3===1);
 const rope=x=>[12,54,89].every(h=>meshContact(works,[x,h,-139],[0,0,1],3)&&meshContact(works,[x,h,-122],[0,0,-1],2));
 const rails=x=>[12,54,89].every(h=>meshContact(works,[x,h,-139],[0,0,1],4));`);
 assert.ok(run('rope(-47.5)&&rope(-38.5)&&rails(-50)&&rails(-36)'));
 assert.ok(run('at(0).at[1]+Math.min(...y)>5.5&&at(20).at[1]+Math.max(...y)<93'));
 assert.deepEqual(Array.from(run('[0,11,20,30.5,38].map(t=>at(t).at[1])')),[10,49,88,49,10]);
 assert.ok(run(`[0,5,11,18,20,26,30.5,36,38].every(t=>{
   const frame=visit(t),wheels=frame.parts.filter(p=>p.key==='lantern-head-sheave');
   const lift=frame.get('lantern-ore-lift'),angle=(lift.at[1]-10)/6;
   return wheels.length===2&&wheels.every(({mesh,at,axes},i)=>mesh===works.headSheave&&
    dist(at,[-47.5+9*i,99,-130])<1e-8&&dist(axes[2],[0,-Math.sin(angle),Math.cos(angle)])<1e-8);
  })`));
});

test('the physical lens and its reflection follow the returning count, dark gaps and sustained acknowledgment',()=>{
 const run=lantern();
 run(`p=newPilot('classic');p.system='Magellan';p.chapter=3;
 const home={homeAge:0,signalAt:0};
 p.mission={source:'story',index:3,step:allStory()[3].steps.findIndex(s=>s.refugeRoom==='lantern'),system:p.system,outlaw:{ice:home}};
 function lamp(age,expected){
   home.homeAge=age;
   const seen=visit(12),on=seen.get('lantern-signal-on'),off=seen.get('lantern-signal-off');
   const lens=on||off,reflection=seen.lights.find(l=>l.color==='#78ffb7');
   return !!on===expected&&!!off!==expected&&!!reflection===expected&&
    dist(lens.at,[-43,97,-136.7])<.001&&(!on||dist(lens.at,reflection.at)<1);
 }`);
 assert.ok(run('lamp(.15,true)&&lamp(.55,false)&&lamp(3.6,true)&&lamp(4.3,false)'));
 assert.ok(run("p.lanternMissing=['cutter1'];lamp(2.9,true)&&lamp(3.6,false)"));
 assert.ok(run('home.replyAt=5;lamp(5.1,false)&&lamp(6.7,true)&&lamp(7.15,false)'));
});

test('both pressure valves discharge into clear air and move with the station, independently of gallery damage',()=>{
 const run=lantern();
 run(`const a=visit(0),b=visit(.25),basis=V.basis(.45,.17,-.3),c=visit(0,basis);
 p.lanternGalleryBurned=true;const fire=visit(0);`);
 assert.ok(run("a.clouds.length>0&&a.clouds.every(c=>c.path.startsWith('vent-smoke/')&&c.at[1]>56)"));
 assert.ok(run("[-2,18].every(x=>a.clouds.some(c=>dist(c.at,[x,56.5,-88])<.01))"));
 assert.ok(run('a.clouds.every((p,i)=>dist(p.at,b.clouds[i].at)>1&&dist(mountToWorld(p.at,[0,0,0],basis,1),c.clouds[i].at)<1e-8)'));
 assert.ok(run("!a.lights.some(l=>l.color==='#ff9536')&&fire.lights.filter(l=>l.color==='#ff9536').length===2"));
});
