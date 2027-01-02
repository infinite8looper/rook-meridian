import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function berth(){
 const spoken=[];
 const {run,context,updateFlightHud}=game({startFree:false,spoken});
 context.refreshOrders=updateFlightHud;
 run(`Math.random=seeded('automatic berth');showHome();p=newPilot('classic');
 Object.assign(p,{system:'Omega-3',chapter:4,rank:9,senetPanels:'aboard',riftSurvey:1,digRingLost:true});
 p.mission={source:'story',index:4,step:ClassicStory[4].steps.findIndex(st=>st.quillRoom==='darkroom'),n:0,system:p.system,quillRevision:1,escapeCollar:true};
 spawnLocal();enterFlight();
 const wick=laneRoutePort('Wick Sound Survey Station'),glass=laneRoutePort('Freeport 1');
 const notes=[];notify=line=>notes.push(line);
 const orders=()=>{refreshOrders();return $('#objectivebox').innerHTML};
 const park=port=>{focusId=port.id;flight.pos=berthFrame(port).exit.slice()};`);
 return {run,spoken};
}

test('Wick Sound answers with a beacon and leaves the radio to the crew',()=>{
 const {run,spoken}=berth();
 run("park(wick);hail()");
 assert.match(run('notes.at(-1)'),/automatic beacon only/);
 run("maneuver('dock',wick)");
 assert.ok(run("mode==='approach'&&flight.sequence.port===wick"));
 assert.match(run('orders()'),/Automatic alignment/);
 assert.match(run('flight.sequence.t=flight.sequence.duration-.25;orders()'),/Docking beacon locked/);
 assert.deepEqual(spoken,[]);
});

test('Continue keeps Wick instructions in Orders without a stale spoken dock command',()=>{
 const {run,spoken}=berth();
 run("park(wick);save();startPilot('classic')");
 assert.match(run('orders()'),/Dock at Wick Sound.*\[2\]/);
 assert.match(run('notes.at(-1)'),/Flight log restored.*Wick Sound/);
 assert.deepEqual(spoken,[]);
});

test('the abandoned survey dock launches without a controller',()=>{
 const {run,spoken}=berth();
 run("park(wick);stationTransition('launch',wick,()=>{})");
 assert.match(run('orders()'),/Automatic launch/);
 assert.deepEqual(spoken,[]);
});

test('Glass Anchor keeps its staffed approach and clearance calls',()=>{
 const {run,spoken}=berth();
 run("park(glass);maneuver('dock',glass)");
 assert.match(run('orders()'),/Port control aligning the ship/);
 assert.deepEqual(spoken.map(entry=>entry.speaker),[run('glass.name'),'Lane control']);
 assert.equal(spoken.at(-1).line,run('VoiceBank.clearance.station'));
});
