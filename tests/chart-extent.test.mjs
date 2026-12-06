import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

test('overview frames the pilot, recorded remote holes, wrecks and waypoints without revealing undiscovered fixes',()=>{
 const {run}=game();run(`arrive('Omega-5');chart.level='local';flight.pos=[0,0,0];p.visited=[p.system];
  const base=chartOverviewZoom();
  const wreck=add('wreck','Lost flight',[90000,0,-71000],{r:14});
  const hidden=chartOverviewZoom();
  rememberLocation(wreck,'Survey');const discovered=chartOverviewZoom();
  const farHole=add('hole','Remote passage',[-101000,0,2000],{r:30,destination:'Omega-11'});rememberLocation(farHole,'Survey');
  const gateZoom=chartOverviewZoom();farHole.dead=true;wreck.dead=true;
  const waypoint=add('waypoint','Home beacon',[-80000,0,-94000],{r:10});
  const markZoom=chartOverviewZoom();waypoint.dead=true;
  flight.pos=[600,0,-125000];const pilotZoom=chartOverviewZoom();chart.level='sector';`);
 assert.equal(run('base'),run('hidden'));assert.ok(run('discovered<hidden'));
 for(const [name,extent] of [['discovered',90000],['gateZoom',101000],['markZoom',94000],['pilotZoom',125000]]){
  assert.equal(run(name),3400/extent,name);
 }
 assert.equal(run('chartOverviewZoom()'),1);
});
