// Rebuild this short visual review from source. No recorded frames or
// existing pilots are necessary. Run from the repository root.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {existsSync,mkdirSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {game,portableFormat} from './seed-chapter.mjs';
import {opposingInterchange} from './aster-interchange.mjs';
import {reviewStarts} from './review-starts.mjs';

const output=process.argv[2];
assert.ok(output&&!existsSync(output),'Supply a new directory for the private review.');
const root=resolve(output),site=join(root,'site');
mkdirSync(root,{recursive:true});
execFileSync(process.execPath,['scripts/build.mjs','--output',site],{stdio:'inherit'});

function dock(name,file){
 const {run}=game();
 run(`Math.random=seeded('Cranes');mountViewer=renderWorld=overlayFlight=resizeOverlay=renderPortVista=()=>{};
  arrive('Colorado');dockAt(laneRoutePort('${name}'));
  if(chairAvailable())doAction('chair:book');
  save();doAction('slot:'+p.slot)`);
 assert.equal(run('p.port'),name);
 if(name==='Pueblo Station')assert.equal(run('p.chairRun.phase'),'booked');
 else assert.ok(run('dockVista.plan.surface&&!harborAirRoutes[dockVista.plan.horizon]'));
 const pilot=JSON.parse(run('localStorage.getItem(slotKey(p.slot))'));
 const path=join(root,file+'.json');
 writeFileSync(path,JSON.stringify({format:portableFormat,pilot})+'\n',{flag:'wx'});
 return path;
}
const station=dock('Pueblo Station','station'),surface=dock('Denver','surface');
opposingInterchange(false,root);
const starts=[
 {id:'inspectbay',title:'Verdant Reach · Inspect ship',file:station,action:['apron','aproninspect'],
  note:'Turn the ship and zoom in on a fitting. The hangar should stay behind it as you turn.'},
 {id:'departures',title:'Verdant Reach · Departures',file:station,action:['apron'],
  note:'Watch the rail for a minute. Follow a nozzle as the ship turns away.'},
 {id:'surfacepass',title:'Surface dock · Passing lighter',file:surface,action:['apron'],
  note:'Watch the window for one full pass, up to 79 seconds. The engine stream should move even while the ship holds a steady course.'},
 {id:'highpass',title:'Aster · Crossing traffic',file:join(root,'above.json'),
  note:'Press F5 to see your own engines. Watch the lower convoy pass. In clear space leave formation and cut the engines with Z.'}
];
writeFileSync(join(root,'starts.json'),JSON.stringify(starts,null,2)+'\n',{flag:'wx'});
await reviewStarts(site,starts);
console.log('Serve '+site+' and open review-starts.html or review-landscape.html.');
