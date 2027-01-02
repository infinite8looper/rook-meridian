#!/usr/bin/env node
// Runs a chapter 12 fight without a browser and prints the CPU time per simulation
// step and a hash of everything in flight at the end. `colony` is the fight over
// Juniper Beacon, `lair` the way back from the lair with about 50 hostile ships.
// Two checkouts with the same hash played the same fight.
//
//   node scripts/play/compare-fight.mjs [--repo <checkout>] [--fight colony|lair] [--seconds 60] [--state state.json]
//
// Nobody flies the ship and its hull is kept up. Random numbers are seeded, so a
// run repeats exactly. --state writes the hashed state, to see what differs.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {parseArgs} from 'node:util';
import {fileURLToPath, pathToFileURL} from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const {values: opt} = parseArgs({options: {
  repo: {type: 'string', default: path.resolve(here, '..', '..')},
  fight: {type: 'string', default: 'colony'},
  seconds: {type: 'string', default: '60'},
  state: {type: 'string'},
}});
const seconds = Number(opt.seconds);
if (!(seconds >= 1)) throw Error('--seconds needs a number of at least 1');
if (!['colony', 'lair'].includes(opt.fight)) throw Error('--fight is colony or lair');
const {game} = await import(pathToFileURL(path.resolve(opt.repo, 'scripts/play/seed-chapter.mjs')));
const seed = fs.readFileSync(path.join(here, 'compare-fight-' + opt.fight + '.json'), 'utf8');
const {run} = game({startFree: false});
run(`{let s=12345;Math.random=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296}}
 localStorage.setItem(slotKey('classic'),JSON.stringify(JSON.parse(${JSON.stringify(seed)}).pilot));startPilot('classic')`);
if (run('mode') !== 'flight') throw Error('The seed did not open in flight');
run('globalThis.stepFight=n=>{for(let i=0;i<n;i++){p.hull=Math.max(p.hull,200);updateFlight(1/30)}}');

const cpu = () => process.cpuUsage().user / 1e3;
const start = cpu();
let worst = 0;
for (let second = 1; second <= seconds; second++) {
  const before = cpu();
  run('stepFight(30)');
  const step = (cpu() - before) / 30;
  worst = Math.max(worst, step);
  if (second % 10 === 0) console.log(second + ' s · ' + step.toFixed(1) + ' ms a step · hostiles ' + run('expeditionHostiles().length') + ' · objects ' + run('world.length'));
}
const mean = (cpu() - start) / seconds / 30;
// An object that appears twice is written once. That also breaks reference loops.
const state = run(`(()=>{const seen=new Set();return JSON.stringify([flight,p.hull,p.shield,world,bolts,Math.random(),expeditionState().heard,worldClock],
 (key,value)=>{if(value&&typeof value==='object'){if(seen.has(value))return '~';seen.add(value)}return value})})()`);
if (opt.state) fs.writeFileSync(opt.state, state);
console.log('mean ' + mean.toFixed(1) + ' ms a step · worst second ' + worst.toFixed(1) + ' ms · state ' + crypto.createHash('sha1').update(state).digest('hex').slice(0, 12));
