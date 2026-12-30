#!/usr/bin/env node
// Chapter-start pilot saves for "The Hollow Choir" (slot `classic`), so that
// chapters can be played in parallel by the campaign driver.
//
// Every seed is a SEEDED checkpoint: the shipped game scripts run in a node:vm
// context (only the DOM is stubbed) and the preceding chapters are advanced
// with the game's own runtime handlers, using the walkthrough of the test
// "classic campaign completes every objective through runtime handlers" in
// tests/game-campaign-walkthrough.test.mjs. That walkthrough is read from the test file at run time
// and is not copied here, so the two cannot drift apart. Nothing is flown, and
// the pilot cannot be hit while it runs. A seed is never a played checkpoint.
//
//   node scripts/play/seed-chapter.mjs --out <dir> [--chapters 2,3,...] [--verify start|play|none] [--reuse-capture] [--timeout-ms n]
//
// --verify start (default) loads each seed through the game's slot action and accepts the chapter's first mission
// through the walkthrough's handlers; --verify play also runs the whole chapter from the seed. Each vm run is
// limited by --timeout-ms (default one hour; the full walkthrough needs about three minutes of CPU).
//
// Output per chapter N (2..13), in <dir>:
//   chapter-NN-seed.json            portable pilot file ({format,pilot}), story interval's net-worth gate met
//   chapter-NN-seed.ungated.json    the same pilot before the net-worth grant (dispatch may still be locked)
//   chapter-NN-seed.meta.json       how it was made, pilot summary, verification results
//   walkthrough-spoken-lines.json   every line the handlers passed to say() / AudioDeck.speak(), by chapter
//   walkthrough-capture.json        the raw captured records; --reuse-capture rebuilds the files above from it
// To use a seed in a browser, store JSON.stringify(seed.pilot) under the
// localStorage key in the meta file (`sirius.pilot.3.classic`) before the
// campaign slot is opened, or load the file with "Restore pilot".
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {cloudCard} from '../game-vm.mjs';
import { fileURLToPath } from 'node:url';

export const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const inRepo = file => path.join(repoRoot, file);
export const portableFormat = 'rook-meridian-pilot-3';
const walkthroughTest = "test(campaign+' campaign completes every objective through runtime handlers'";

let parsed = null;
// The script list and the input.js cut are the ones the test harness uses.
function shippedScripts() {
  if (parsed) return parsed;
  const html = fs.readFileSync(inRepo('index.html'), 'utf8');
  parsed = Array.from(html.matchAll(/<script src="([^"]+)"/g), ([, file]) => {
    let code = fs.readFileSync(inRepo(file), 'utf8');
    if (file.endsWith('/input.js')) code = code.slice(0, code.indexOf('try{renderer=new SpaceRenderer'));
    return new vm.Script(code, { filename: file });
  });
  return parsed;
}

// The shipped game in a vm context. Storage is a real in-memory key store, so
// the game's own save() and startPilot() read and write it. Dialogue reaching
// say() or AudioDeck.speak() is appended to `spoken`.
export function game({ storage = new Map(), spoken = null, startFree = true } = {}) {
  const nodes = new Map(), noop = () => {}, pen = new Proxy({}, { get: (_,key) => key==='createLinearGradient'||key==='createRadialGradient' ? () => ({addColorStop:noop}) : noop, set: () => true });
  function node() {
    const attributes = new Map(), children = [];
    // A live list keeps its rows between frames, so rows are really held here.
    const insertBefore = (row, next) => {
      row?.remove?.(); const at = children.indexOf(next); children.splice(at < 0 ? children.length : at, 0, row);
      if (row) row.remove = () => { const i = children.indexOf(row); if (i >= 0) children.splice(i, 1); };
      return row;
    };
    return { style: { setProperty: noop }, classList: { add: noop, remove: noop, contains: () => false, toggle: noop }, dataset: {}, children, get lastChild() { return children.at(-1) ?? null; }, insertBefore, innerHTML: '', textContent: '',
      clientWidth: 1280, clientHeight: 800, width: 1280, height: 800, isConnected: true, addEventListener: noop, appendChild: row => insertBefore(row, null),
      setAttribute: (key,value) => { attributes.set(key,String(value)); },
      getAttribute: key => attributes.get(key) ?? null, removeAttribute: key => { attributes.delete(key); },
      querySelector: selector => selector === '[data-helm-throttle]' ? {nextElementSibling:node()} : node(), querySelectorAll: () => [], getContext: () => pen, remove: noop, focus: noop, scrollTop: 0 };
  }
  const document = { baseURI: 'http://localhost/', querySelector: s => { if (!nodes.has(s)) nodes.set(s, node()); return nodes.get(s); }, querySelectorAll: () => [],
    getElementById: s => document.querySelector('#' + s), documentElement: node(), body: node(), createElement: () => node(), addEventListener: noop, hidden: false, activeElement: null };
  const localStorage = { getItem: key => storage.has(key) ? storage.get(key) : null, setItem: (key, value) => { storage.set(key, String(value)); }, removeItem: key => { storage.delete(key); } };
  const context = vm.createContext({ console, URL, document, innerWidth: document.documentElement.clientWidth, innerHeight: document.documentElement.clientHeight, localStorage, navigator: { getGamepads: () => [] }, Image: class { complete = false }, setTimeout: noop, clearTimeout: noop,
    requestAnimationFrame: noop, addEventListener: noop, devicePixelRatio: 1, __spoken: spoken || [] });
  for (const script of shippedScripts()) script.runInContext(context);
  const run = (code, timeout = 60000) => vm.runInContext(code, context, { timeout });
  // Keep the real HUD updater available for individual control checks.
  const updateFlightHud = run('updateHUD');
  run(`var __chapter=-1,__via=null;
 AudioDeck={setSystem(){},cue(){},stopVoice(){},playConversation(){},stopConversation(){},setVolume(){},setMusic(){},setVoice(){},setVoiceFallback(){},isSpeaking(){return false},tick(){},unlock(){},
  speak(line,speaker=''){__spoken.push({chapterIndex:__chapter,via:__via?'say':'speak',priority:__via?__via.priority:null,speaker:String(speaker),line:String(line),mode,missionIndex:p?.mission?.index??null,step:p?.mission?.step??null,caption:null})}};
 {const shippedSay=say;say=function(line,speaker,priority=0){const n=__spoken.length;__via={priority};try{return shippedSay.apply(this,arguments)}finally{__via=null;if(__spoken.length>n&&radio)__spoken.at(-1).caption=radio.time}}}
 showHUD=()=>{};updateHUD=()=>{};notify=()=>{};
 // The control a mission offers, and proof that the order plate carries it. An
 // attacker, a hazard, a scene or a passage may take its place meanwhile.
 var offeredOrder=()=>{const c=flight.order?.control;if(c&&mode==='flight'&&!flightBroadcastName()){
   const t=currentTask(),press=t&&taskControl(t.action,'keyboard')?.press;
   if(press!==c.action&&!t?.contact&&t?.state!=='danger'&&!transitTask())throw Error('The plate hides '+c.label+' behind '+t?.action.verb+' '+t?.action.object)}
  return {hidden:!c,textContent:c?c.label:'',dataset:{action:c?c.action:''}}};
 renderer={cam:{eye:[0,5,-15],basis:V.basis(),fov:1.05},lens:[1,.6],canvas:{},project(q){return {x:.5+q[0]/2000,y:.5-q[1]/2000,z:q[2]+15}},cache:new Map(),begin(c){this.cam=c},mesh(){},beam(){},glow(){},card:${cloudCard},finish(){}};
 ${startFree ? "p=newPilot('free');spawnLocal();enterFlight();" : ''}`);
  return { run, storage, context, updateFlightHud };
}

// The walkthrough source, taken verbatim from the test file.
export function walkthroughSource(slot='classic') {
  if (!['classic','register'].includes(slot)) throw Error('Unknown campaign '+slot);
  const file = 'tests/game-campaign-walkthrough.test.mjs', text = fs.readFileSync(inRepo(file), 'utf8');
  const at = text.indexOf(walkthroughTest);
  if (at < 0) throw Error('Walkthrough test not found in ' + file);
  const open = text.indexOf('run(`', at) + 5, close = text.indexOf("`);assert.equal(run('p.chapter'),13)", open);
  if (open < 5 || close < 0) throw Error('Walkthrough body not found in ' + file);
  const body = text.slice(open, close);
  // The body is a template literal in the test. It is used as plain text, which
  // is only the same thing while it has no escapes and one substitution.
  if (body.includes('`') || body.includes('\\') || body.split('${').length !== 2 || !body.includes("newPilot('${campaign}')")) throw Error('Walkthrough body has changed shape');
  return { file, line: text.slice(0, at).split('\n').length, body: body.replace('${campaign}', () => slot) };
}
function replaceOnce(text, from, to) {
  if (text.split(from).length !== 2) throw Error('Walkthrough no longer contains exactly one: ' + from);
  return text.replace(from, () => to);
}
// from/to are chapter indexes. `fresh` starts a new pilot as the test does;
// otherwise the pilot already loaded in the context continues. `headOnly`
// stops after the chapter's first mission has been accepted.
function walkthroughCode({ from, to, fresh, headOnly, hook }) {
  let code = walkthroughSource().body;
  code = replaceOnce(code, "p=newPilot('classic');", fresh ? "p=newPilot('classic');" : '');
  code = replaceOnce(code, 'for(let chapter=0;chapter<allStory().length;chapter++){', `for(let chapter=${from};chapter<${to};chapter++){__chapter=chapter;${hook || ''}`);
  code = replaceOnce(code, 'let guard=0;', `${headOnly ? 'if(true)break;' : ''}let guard=0;`);
  return code;
}

const summary = `(()=>{const base=newPilot('classic'),gunName=i=>U.guns[i]?.name??null;
 return {slot:p.slot,chapterIndex:p.chapter,chapterNumber:p.chapter+1,chapterTitle:allStory()[p.chapter]?.title??null,chapterSystem:allStory()[p.chapter]?.system??null,
  system:p.system,port:p.port,dockedInSpace:!p.port,mission:p.mission?{source:p.mission.source,index:p.mission.index,step:p.mission.step}:null,
  ship:{index:p.ship,name:U.ships[p.ship].name},credits:p.credits,netWorth:pilotWorth(),rank:p.rank,storyWork:p.storyWork??null,
  equipment:{gun:gunName(p.gun),mounts:(p.mounts||[]).map(gunName),gunsOwned:p.gunOwned.map(gunName),secondary:U.secondaries[p.secondary]?.name??null,
   launchersOwned:(p.launcherOwned||[]).map(i=>U.secondaries[i]?.name??null),hardware:p.hardware,hardwareOwned:p.hardwareOwned,upgrades:p.up,
   missiles:p.missiles,mines:p.mines,countermeasures:p.cm,nanobots:p.bots,batteries:p.bats},
  hull:p.hull,shield:p.shield,cargo:p.cargo,reputation:p.rep??null,contractsCompleted:p.contracts,visited:p.visited,campaignPorts:p.campaignPorts??[],
  logEntries:p.log.length,storyFlags:Object.keys(p).filter(k=>!(k in base)).sort()}})()`;

function parseArgs(argv) {
  const options = { out: null, chapters: null, verify: 'start', timeout: 3600000, reuse: false };
  for (let i = 0; i < argv.length; i++) {
    const flag = argv[i], value = () => { if (argv[i + 1] == null) throw Error('Missing value for ' + flag); return argv[++i]; };
    if (flag === '--out') options.out = path.resolve(value());
    else if (flag === '--chapters') options.chapters = value().split(',').map(Number);
    else if (flag === '--verify') options.verify = value();
    else if (flag === '--timeout-ms') options.timeout = Number(value());
    else if (flag === '--reuse-capture') options.reuse = true;
    else throw Error('Unknown argument ' + flag);
  }
  if (!options.out) throw Error('Usage: node scripts/play/seed-chapter.mjs --out <dir> [--chapters 2,3] [--verify start|play|none]');
  if (!['start', 'play', 'none'].includes(options.verify)) throw Error('--verify takes start, play or none');
  if (options.out.startsWith(repoRoot + path.sep) || options.out === repoRoot) throw Error('Write seeds outside the repository');
  return options;
}

// Loads a stored pilot through the game's own path: the slot button action,
// which calls startPilot() and Registry.pilot() on the stored record.
function loadStored(pilotJson) {
  const g = game({ storage: new Map([['sirius.pilot.3.classic', pilotJson]]) });
  // The dealer's ship viewer builds a WebGL renderer, which the DOM stub cannot supply.
  g.run(`mountViewer=()=>{};doAction('slot:classic')`);
  return g;
}

function verifySeed(number, pilotJson, ungatedJson, expected, mode, timeout) {
  const index = number - 1, result = { level: mode, checks: [] };
  const check = (name, pass, detail) => { result.checks.push({ name, pass: !!pass, detail }); if (!pass) result.failed = true; };
  // A. The record is one the game accepts, and the game's load path restores it.
  let g = loadStored(pilotJson);
  const stored = JSON.parse(pilotJson);
  check('stored key is the game slot key', g.run(`slotKey('classic')`) === 'sirius.pilot.3.classic', g.run(`slotKey('classic')`));
  g.context.__record = pilotJson;
  check('validPilotRecord accepts the pilot', g.run('validPilotRecord(JSON.parse(__record))') === true);
  check('portable file is under the Restore pilot size limit', JSON.stringify({ format: portableFormat, pilot: stored }).length < 1000000);
  const loaded = JSON.parse(g.run(`JSON.stringify(${summary})`));
  check('loaded chapter is ' + number, loaded.chapterNumber === number, loaded.chapterNumber);
  check('loaded port and system match the seed', loaded.port === expected.port && loaded.system === expected.system, loaded.system + ' / ' + loaded.port);
  check('no mission is in progress', loaded.mission === null, loaded.mission);
  result.modeAfterLoad = g.run('mode');
  result.dispatchLocked = g.run(`!!(currentStoryWork()?.target!=null&&!currentStoryWork().earned&&pilotWorth()<currentStoryWork().target)`);
  check('net-worth gate is met', result.dispatchLocked === false);
  // B. The dispatch button action from the loaded state. Reported, not asserted:
  // chapters that open in a room need the room's own answers after this.
  try {
    g.run(`doAction('acceptstory')`);
    result.dispatchAction = JSON.parse(g.run(`JSON.stringify({action:'acceptstory',briefing:allStory()[${index}].steps[0].briefing??null,chapterSystem:allStory()[${index}].system,missionStarted:p.mission?.source==='story'&&p.mission.index===${index},mode,port:p.port,system:p.system,tab:typeof lastPortTab==='string'?lastPortTab:null,step:p.mission?.step??null})`));
  } catch (error) { result.dispatchAction = { action: 'acceptstory', error: String(error.message || error) }; }
  // C. The chapter's first mission starts through the walkthrough's handlers.
  g = loadStored(pilotJson);
  g.run(walkthroughCode({ from: index, to: index + 1, fresh: false, headOnly: mode !== 'play' }), timeout);
  if (mode !== 'play') result.walkthroughStart = JSON.parse(g.run(`JSON.stringify({system:p.system,port:p.port,mode,step:p.mission?.step??null,note:'Where the walkthrough had placed the pilot when the mission was accepted. A played pilot flies there from the seed position.'})`));
  if (mode === 'play') {
    check('chapter ' + number + ' completes from the seed through runtime handlers', g.run('p.chapter') === index + 1 && g.run('p.mission') === null, 'chapter index ' + g.run('p.chapter'));
    check('every step of the chapter was completed', g.run('completedSteps') === g.run(`allStory()[${index}].steps.length`), g.run('completedSteps'));
  } else {
    check('chapter ' + number + ' first mission starts through runtime handlers', g.run(`p.mission?.source==='story'&&p.mission.index===${index}`) === true,
      JSON.stringify(g.run(`p.mission?{index:p.mission.index,step:p.mission.step,mode}:null`)));
  }
  // The ungated record is only checked for loading and for the gate itself.
  g = loadStored(ungatedJson);
  result.ungated = { chapterNumber: g.run('p.chapter') + 1, dispatchLocked: g.run(`!!(currentStoryWork()?.target!=null&&!currentStoryWork().earned&&pilotWorth()<currentStoryWork().target)`),
    netWorth: g.run('pilotWorth()'), target: g.run('currentStoryWork()?.target??null') };
  check('ungated record loads at chapter ' + number, result.ungated.chapterNumber === number);
  return result;
}

function main() {
  const options = parseArgs(process.argv.slice(2));
  fs.mkdirSync(options.out, { recursive: true });
  const source = walkthroughSource(), spoken = [];
  const chapters = (options.chapters || [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]).sort((a, b) => a - b);
  if (chapters.some(n => !Number.isInteger(n) || n < 2 || n > 13)) throw Error('Chapters are 2..13');
  const last = Math.max(...chapters);
  const captureFile = path.join(options.out, 'walkthrough-capture.json');
  let capture = null;
  if (options.reuse && fs.existsSync(captureFile)) {
    capture = JSON.parse(fs.readFileSync(captureFile, 'utf8'));
    if (capture.last < last) throw Error('The stored capture stops at chapter ' + capture.last);
  }
  // The hook runs where the walkthrough reaches a new chapter, before the
  // walkthrough moves the pilot to the next briefing. It writes with save().
  const hook = `if(chapter>0){save();const ungated=localStorage.getItem(slotKey('classic')),work=currentStoryWork(),before=p.credits,worth=pilotWorth();
   if(work?.target!=null){p.credits+=Math.max(0,work.target-pilotWorth());pilotRank()}save();
   __seeds[chapter+1]={ungated,gated:localStorage.getItem(slotKey('classic')),grant:p.credits-before,target:work?.target??null,worthBefore:worth,mode,simTime};}`;
  if (!capture) {
  const g = game({ spoken });
  g.run('var __seeds={}');
  const started = Date.now();
  g.run(walkthroughCode({ from: 0, to: last - 1, fresh: true, hook }) + `;__chapter=${last - 1};${hook.replace(/chapter>0/, 'true').replace(/chapter\+1/g, String(last))}`, options.timeout);
  capture = { last, seconds: (Date.now() - started) / 1000, created: new Date().toISOString(), seeds: JSON.parse(g.run('JSON.stringify(__seeds)')) };
  fs.writeFileSync(captureFile, JSON.stringify(capture) + '\n');
  fs.writeFileSync(path.join(options.out, 'walkthrough-spoken-lines.json'), JSON.stringify({
    statement: 'Lines passed to say() or AudioDeck.speak() while the handler walkthrough advanced chapters 1..' + (last - 1) + '. Handler-driven, not flown: timed calls the fast-forward skips are missing, cinematics were skipped after their first frame, and branch choices are the test walkthrough\'s.',
    chaptersCovered: Array.from({ length: last - 1 }, (_, i) => i + 1), lines: spoken.filter(row => row.chapterIndex >= 0).map(row => ({ chapter: row.chapterIndex + 1, ...row }))
  }, null, 1) + '\n');
  }
  const seeds = capture.seeds, seconds = capture.seconds;
  let failed = false, previous = null;
  for (const number of Array.from({ length: last - 1 }, (_, i) => i + 2)) {
    const seed = seeds[number];
    if (!seed) throw Error('No seed captured for chapter ' + number);
    const loaded = loadStored(seed.gated), pilot = JSON.parse(loaded.run(`JSON.stringify(${summary})`));
    const delta = previous ? { fromSeedOfChapter: number - 1, credits: pilot.credits - previous.credits, shipChanged: pilot.ship.name !== previous.ship.name,
      reputation: Object.fromEntries(Object.entries(pilot.reputation || {}).map(([k, v]) => [k, v - (previous.reputation?.[k] || 0)]).filter(([, v]) => v)),
      newStoryFlags: pilot.storyFlags.filter(k => !previous.storyFlags.includes(k)), newCampaignPorts: pilot.campaignPorts.filter(q => !previous.campaignPorts.some(o => o.name === q.name && o.system === q.system)) } : null;
    previous = pilot;
    if (!chapters.includes(number)) continue;
    const name = 'chapter-' + String(number).padStart(2, '0') + '-seed';
    const verification = options.verify === 'none' ? { level: 'none', checks: [] } : verifySeed(number, seed.gated, seed.ungated, pilot, options.verify, options.timeout);
    if (verification.failed) failed = true;
    fs.writeFileSync(path.join(options.out, name + '.json'), JSON.stringify({ format: portableFormat, pilot: JSON.parse(seed.gated) }, null, 1) + '\n');
    fs.writeFileSync(path.join(options.out, name + '.ungated.json'), JSON.stringify({ format: portableFormat, pilot: JSON.parse(seed.ungated) }, null, 1) + '\n');
    fs.writeFileSync(path.join(options.out, name + '.meta.json'), JSON.stringify({
      kind: 'SEEDED checkpoint',
      statement: 'This is a SEEDED checkpoint for the start of chapter ' + number + '. Chapters 1..' + (number - 1) + ' were advanced by runtime handlers in a node:vm harness. They were not flown, and no input, rendering or audio took place. It is not a played checkpoint and must not be reported as one.',
      chapter: number, files: { seed: name + '.json', ungated: name + '.ungated.json' },
      format: { file: '{format:"' + portableFormat + '",pilot}', sameAs: 'Export pilot / Restore pilot (src/interface.js exportPilot, restorePilot)', localStorageKey: 'sirius.pilot.3.classic', localStorageValue: 'JSON.stringify(seed.pilot)' },
      producedBy: { command: 'node scripts/play/seed-chapter.mjs ' + process.argv.slice(2).join(' '), walkthrough: source.file + ':' + source.line + ' (classic campaign completes every objective through runtime handlers)',
        captured: 'When the walkthrough reached chapter index ' + (number - 1) + ', before it moved the pilot to that chapter\'s briefing; written with the game\'s save().', walkthroughSeconds: seconds, walkthroughRun: capture.created, node: process.version, written: new Date().toISOString() },
      harnessDifferences: ['DOM, renderer, HUD, notify and AudioDeck are stubs', 'mountViewer and takeHit are replaced by no-ops for the whole walkthrough, so the pilot took no damage',
        'stationPage is replaced by the walkthrough\'s stub', 'save() is the shipped function writing to an in-memory store (the test replaces it with a no-op)'],
      netWorthGrant: { credits: seed.grant, target: seed.target, netWorthBefore: seed.worthBefore, note: seed.grant ? 'Credits were added to meet the story interval\'s net-worth target, as the walkthrough does. The ungated file is the pilot before this grant.' : 'No credits were added.' },
      stateWhenCaptured: { mode: seed.mode, simTime: seed.simTime }, pilot, sincePreviousSeed: delta,
      differsFromAPlayedPilot: [
        'Credits: story payments only' + (seed.grant ? ', plus the ' + seed.grant + ' cr grant above' : '') + '. No trade, contract, bounty or salvage income, and no repair, ammunition or docking costs.',
        'Ship and gear: whatever the story handlers left aboard (see pilot.ship and pilot.equipment). Nothing was bought, and no ammunition, nanobots or batteries were used.',
        'Hull and shield: never damaged, because incoming hits were disabled.',
        'Reputation: changed only by story handlers and by the walkthrough destroying story targets and hostile traffic outright with hurt().',
        'Travel: before each chapter the walkthrough places the pilot in the chapter\'s system and at some briefing ports directly, so visited systems, discovered objects, charts and the log are sparser than a flown pilot\'s.',
        'Choices: every dialogue branch is the one the test walkthrough takes.',
        'Position: the pilot is where chapter ' + (number - 1) + ' ended (' + pilot.system + ' / ' + (pilot.port || 'in space') + '), which is where a played pilot would also be, but a played pilot might have flown elsewhere during the interval.'
      ],
      verification
    }, null, 1) + '\n');
    console.log('chapter ' + number + ' seed: ' + pilot.system + ' / ' + (pilot.port || 'in space') + ', ' + pilot.ship.name + ', ' + pilot.credits + ' cr (grant ' + seed.grant + '), verify ' + verification.level + ' ' +
      (verification.failed ? 'FAILED: ' + verification.checks.filter(c => !c.pass).map(c => c.name).join('; ') : 'passed ' + verification.checks.length + ' checks') +
      (verification.dispatchAction ? ', acceptstory ' + (verification.dispatchAction.error ? 'threw ' + verification.dispatchAction.error : verification.dispatchAction.missionStarted ? 'started the mission' : 'did not start the mission (tab ' + verification.dispatchAction.tab + ')') : ''));
  }
  console.log('walkthrough ' + seconds.toFixed(1) + ' s (run ' + capture.created + '), output ' + options.out);
  if (failed) process.exitCode = 1;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
