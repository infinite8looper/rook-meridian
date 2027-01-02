#!/usr/bin/env node
/*
 * Plays the story campaign ("The Hollow Choir", slot `classic`) in a real headless Chrome at
 * normal game speed with real input, and records what a player would see.
 *
 *   node scripts/play/campaign-driver.mjs --out <dir> [--chapters 1-3] [--from save.json]
 *        [--port 8131] [--gpu auto|metal|default|swiftshader] [--max-minutes 60]
 *        [--stall-minutes 6] [--skip-scenes] [--checkpoint-every-step] [--viewport 1440x900]
 *        [--ashby-question faces|windows] [--until-ashby-watch] [--until-reach-clear] [--weather-run] [--send-forecast]
 *        [--fenn-visit appeal|print] [--berth-inquiry] [--hearth-return] [--observe-witness]
 *        [--relay-clearance] [--copper-table accept|decline [--bench-record count|private] [--gate-statement sign|withhold]]
 *        [--sable-escort [--scan-iona] [--freight-desk read|listen]]
 *        [--kade-return freedom|duty [--listen-clocks] [--challenge-patrol]] [--until-pale-diversion | --pale-relief wing|ahead [--watch-copy control|yard]] [--pale-search | --pale-work | --pale-patrol [--skip-ferry-scan] | --hearth-ledger | --hearth-witness buyer|ledger [--reoffer] [--tune-cradle] | --hearth-escape boats|lane | --beckford-exam | --beckford-flight | --wayfarer-rescue [--answer-lamp] | --lantern-refit wire|carry | --lantern-sortie | --greyhaven-home tell|quiet | --noon-copy | --dead-letters | --voss-visit later|paper|pilot | --office-log | --four-birthdays phone|reply|return | --rift-crossing | --golden-anchor give|keep | --wick-flight | --wick-glass | --wick-escape | --amber-crossing [--compare-calls] | --tobin-home | --quay-breakfast hold|baker|tobin | --quay-post | --quay-log | --low-water | --payroll court|company | --crew-patrol callsign|nearest | --crew-return | --hollis-visit watch|fare [--reoffer] | --founders-heat | --hollis-chart survey|outer | --bell-approach | --quill-proof receipt|print|both | --long-measure | --quill-home | --shop-key call|lock [--reoffer] [--watch-mail memory|passage [--watch-enclose]] | --drift-gate | --cedar-flight brass|ink | --verdant-flight names|debt [--through-breach] | --azure-crossing | --tide-board kade|boat | --coast-contract label | --silver-refit | --cedar-bore | --cedar-feeds | --cedar-gallery photograph|remember | --cedar-west | --cedar-supper handle|hearing | --folded-address [--reoffer] | --veil-departure | --veil-fleet | --eisenmark-ring | --vahls ask|stop | --tin-kettle | --juniper-ring | --pump-keeper | --amber-rest | --print-room | --forge-lights | --forge-yard | --night-ferry [--carry-key] | --laundry-ticket sign|refit | --vigil-launch | --badlands-watch | --empty-bunks ticket|aunt | --inner-fold | --receiver-watch | --frostline-convoy | --gate-watch | --prison-inbound | --visitors-ward | --ward-outbound | --carrier-return | --recovery-report | --greyfin-letter cap|clock|eyelet | --watch-mess sign|refit|lintel | --plasma-survey | --shell-feeds | --cell-chamber | --cell-escape | --juniper-recovery | --folio-bench print|tape [--trace-glider] | --ridge-stores sign|refit|inspect | --ridge-defense | --last-lighter | --lighter-escort | --four-flights | --home-gate | --outer-wall | --choir-city | --after-watch keep|later | --silver-patrol | --silver-lift | --onda-table [--reoffer] | --spire-contract label | --spire-mail | --coast-mail | --slate-arrival | --night-watch warn|roll [--reoffer] | --serpent-flight | --quiet-landing | --heron-escort | --spire-arrival | --inspection-slip lend|copy | --bell-visit channel|berth|hoist|chart]
 *        [--slot register]  play The Second Register instead
 *        [--reload-every N] reload the page in the middle of every Nth spoken line and continue
 *        [--story-log]  write story-log.tsv: every line heard and shown, and when
 *        [--build DIRECTORY] [--audit] [--probe-gpu]
 *
 * THE RULE THIS FILE IS BUILT AROUND (run with --audit to print and self-check it):
 *   - Everything that changes game state goes through the `input` object, which only issues CDP
 *     Input.dispatchKeyEvent / Input.dispatchMouseEvent on real coordinates of real elements.
 *   - Runtime.evaluate is called from exactly one function, read(), and only with the frozen
 *     expressions in READS. They read state (and call pure game getters such as step(),
 *     target(), isHostile(), fieldRange(), renderer.project(), aimSolution()); they never assign to game
 *     state and never call a function that advances, teleports, heals, spawns, kills or skips.
 *   - Page instrumentation installed before load (INIT_SCRIPT) is passive: a frame counter on
 *     its own requestAnimationFrame chain (the game's own gameLoop keeps running on real rAF),
 *     and taps that remember Audio elements and AudioContexts so playback can be observed.
 *   - The one permitted state write is --from: the save is put into localStorage before the page
 *     loads, which is what a player does with Restore pilot.
 */
import {gameServer} from '../previews/static-server.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { flightPolicy, dockedPolicy, retryChoice } from './driver-policy.mjs';
import { Ledger } from './driver-ledger.mjs';
import { writeFlightReview } from './flight-review.mjs';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const { values: opt } = parseArgs({ options: {
  out: { type: 'string', default: path.join(os.tmpdir(), 'rook-campaign-play') },
  port: { type: 'string', default: '8131' },
  build: { type: 'string' },
  chapters: { type: 'string', default: '1-13' },
  from: { type: 'string' },
  'story-log': { type:'boolean',default:false },
  'until-ashby-watch': { type:'boolean',default:false },
  'until-reach-clear': { type:'boolean',default:false },
  'ashby-question': { type:'string',default:'faces' },
  'depot-priority': { type: 'string',default:'opportunity' },
  gpu: { type: 'string', default: 'auto' },
  viewport: { type: 'string', default: '1440x900' },
  'max-minutes': { type: 'string', default: '60' },
  'stall-minutes': { type: 'string', default: '6' },
  'send-forecast': { type: 'boolean', default: false },
  'weather-run': { type: 'boolean', default: false },
  'fenn-visit': { type: 'string' },
  'berth-inquiry': { type:'boolean',default:false },
  'hearth-return': { type:'boolean',default:false },
  'observe-witness': { type:'boolean',default:false },
  'relay-clearance': { type:'boolean',default:false },
  'copper-table': { type:'string' },
  'bench-record': { type:'string' },
  'gate-statement': { type:'string' },
  'sable-escort': { type:'boolean',default:false },
  'scan-iona': { type:'boolean',default:false },
  'freight-desk': { type:'string' },
  'pale-relief': { type:'string' },
  'hearth-ledger': { type:'boolean',default:false },
  'hearth-witness': { type:'string' },
  'reoffer': { type:'boolean',default:false },
  'tune-cradle': { type:'boolean',default:false },
  'hearth-escape': { type:'string' },
  'beckford-exam': { type:'boolean',default:false },
  'beckford-flight': { type:'boolean',default:false },
  'compare-calls': { type:'boolean',default:false },
  'watch-mail': { type:'string' },
  'watch-enclose': { type:'boolean' },
  'bell-visit': { type:'string' },
  'slate-arrival': { type:'boolean' },
  'inspection-slip': { type:'string' },
  'spire-arrival': { type:'boolean' },
  'heron-escort': { type:'boolean' },
  'quiet-landing': { type:'boolean' },
  'serpent-flight': { type:'boolean' },
  'night-watch': { type:'string' },
  'silver-refit': { type:'boolean' },
  'pump-keeper': { type:'boolean' },
  'amber-rest': { type:'boolean' },
  'print-room': { type:'boolean' },
  'forge-lights': { type:'boolean' },
  'forge-yard': { type:'boolean' },
  'night-ferry': { type:'boolean' },
  'carry-key': { type:'boolean' },
  'laundry-ticket': { type:'string' },
  'gate-watch': { type:'boolean' },
  'ward-outbound': { type:'boolean' },
  'carrier-return': { type:'boolean' },
  'recovery-report': { type:'boolean' },
  'greyfin-letter': { type:'string' },
  'watch-mess': { type:'string' },
  'plasma-survey': { type:'boolean' },
  'after-watch': { type:'string' },
  'choir-city': { type:'boolean' },
  'outer-wall': { type:'boolean' },
  'home-gate': { type:'boolean' },
  'four-flights': { type:'boolean' },
  'lighter-escort': { type:'boolean' },
  'last-lighter': { type:'boolean' },
  'ridge-defense': { type:'boolean' },
  'ridge-stores': { type:'string' },
  'trace-glider': { type:'boolean' },
  'folio-bench': { type:'string' },
  'crew-reading': { type:'boolean' },
  'juniper-recovery': { type:'boolean' },
  'cell-escape': { type:'boolean' },
  'cell-chamber': { type:'boolean' },
  'shell-feeds': { type:'boolean' },
  'visitors-ward': { type:'boolean' },
  'prison-inbound': { type:'boolean' },
  'frostline-convoy': { type:'boolean' },
  'inner-fold': { type:'boolean' },
  'receiver-watch': { type:'boolean' },
  'vigil-launch': { type:'boolean' },
  'badlands-watch': { type:'boolean' },
  'empty-bunks': { type:'string' },
  'cpu-profile': { type:'boolean' },
  'juniper-ring': { type:'boolean' },
  'tin-kettle': { type:'boolean' },
  'vahls': { type:'string' },
  'eisenmark-ring': { type:'boolean' },
  'veil-fleet': { type:'boolean' },
  'veil-departure': { type:'boolean' },
  'folded-address': { type:'boolean' },
  'cedar-supper': { type:'string' },
  'cedar-west': { type:'boolean' },
  'cedar-gallery': { type:'string' },
  'cedar-feeds': { type:'boolean' },
  'cedar-bore': { type:'boolean' },
  'silver-patrol': { type:'boolean' },
  'silver-lift': { type:'boolean' },
  'onda-table': { type:'boolean' },
  'spire-mail': { type:'boolean' },
  'coast-mail': { type:'boolean' },
  'spire-contract': { type:'string' },
  'coast-contract': { type:'string' },
  'tide-board': { type:'string' },
  'azure-crossing': { type:'boolean' },
  'verdant-flight': { type:'string' },
  'through-breach': { type:'boolean' },
  'cedar-flight': { type:'string' },
  'drift-gate': { type:'boolean' },
  'shop-key': { type:'string' },
  'quill-home': { type:'boolean' },
  'long-measure': { type:'boolean' },
  'quill-proof': { type:'string' },
  'bell-approach': { type:'boolean',default:false },
  'hollis-chart': { type:'string' },
  'founders-heat': { type:'boolean',default:false },
  'hollis-visit': { type:'string' },
  'crew-return': { type:'boolean',default:false },
  'crew-patrol': { type:'string' },
  payroll: { type:'string' },
  'low-water': { type:'boolean',default:false },
  'silver-contract': { type:'boolean',default:false },
  'sable-recovery': { type:'boolean',default:false },
  'quay-log': { type:'boolean',default:false },
  'quay-post': { type:'boolean',default:false },
  'quay-breakfast': { type:'string' },
  'tobin-home': { type:'boolean',default:false },
  'amber-crossing': { type:'boolean',default:false },
  'wick-escape': { type:'boolean',default:false },
  'wick-glass': { type:'boolean',default:false },
  'wick-flight': { type:'boolean',default:false },
  'golden-anchor': { type:'string' },
  'rift-crossing': { type:'boolean',default:false },
  'four-birthdays': { type:'string' },
  'office-log': { type:'boolean',default:false },
  'voss-visit': { type:'string' },
  'dead-letters': { type:'boolean', default:false },
  'noon-copy': { type:'boolean', default:false },
  'greyhaven-home': { type:'string' },
  'lantern-sortie': { type:'boolean', default:false },
  'lantern-refit': { type:'string' },
  'wayfarer-rescue': { type:'boolean',default:false },
  'answer-lamp': { type:'boolean',default:false },
  'pale-patrol': { type:'boolean',default:false },
  'skip-ferry-scan': { type:'boolean',default:false },
  'pale-work': { type:'boolean',default:false },
  'pale-search': { type:'boolean',default:false },
  'watch-copy': { type:'string' },
  'until-pale-diversion': { type:'boolean',default:false },
  'challenge-patrol': { type:'boolean',default:false },
  'listen-clocks': { type:'boolean',default:false },
  'kade-return': { type:'string' },
  'skip-scenes': { type: 'boolean', default: false },
  slot: { type: 'string', default: 'classic' },
  'reload-every': { type: 'string' },
  'checkpoint-every-step': { type: 'boolean', default: false },
  audit: { type: 'boolean', default: false },
  'probe-gpu': { type: 'boolean', default: false },
  chrome: { type: 'string', default: process.env.CHROME_BIN || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' },
} });
if(!['faces','windows'].includes(opt['ashby-question']))throw Error('--ashby-question accepts faces or windows');
if(opt['fenn-visit']&&!['appeal','print'].includes(opt['fenn-visit']))throw Error('--fenn-visit accepts appeal or print');
if(opt['copper-table']&&!['accept','decline'].includes(opt['copper-table']))throw Error('--copper-table accepts accept or decline');
for(const [option,values] of [['bench-record',['count','private']],['gate-statement',['sign','withhold']]]){
  if(opt[option]!=null&&(!opt['copper-table']||!values.includes(opt[option])))throw Error('--'+option+' needs --copper-table and accepts '+values.join(' or '));
}
if(opt['scan-iona']&&!opt['sable-escort'])throw Error('--scan-iona requires --sable-escort');
if(opt['freight-desk']&&(!opt['sable-escort']||!['read','listen'].includes(opt['freight-desk'])))throw Error('Use --sable-escort --freight-desk read|listen');
if(opt['kade-return']&&!['freedom','duty'].includes(opt['kade-return']))throw Error('--kade-return accepts freedom or duty');
if(opt['challenge-patrol']&&!opt['kade-return'])throw Error('--challenge-patrol requires --kade-return');
if(opt['listen-clocks']&&!opt['kade-return'])throw Error('--listen-clocks requires --kade-return');
if(opt['pale-relief']&&!['wing','ahead'].includes(opt['pale-relief']))throw Error('--pale-relief accepts wing or ahead');
if(opt['skip-ferry-scan']&&!opt['pale-patrol'])throw Error('Use --skip-ferry-scan with --pale-patrol');
if(opt['watch-copy']&&(!opt['pale-relief']||!['control','yard'].includes(opt['watch-copy'])))throw Error('Use --pale-relief with --watch-copy control|yard');
if(opt['hearth-witness']&&!['buyer','ledger'].includes(opt['hearth-witness']))throw Error('--hearth-witness accepts buyer or ledger');
if(opt['watch-mail']&&(!opt['shop-key']||!['memory','passage'].includes(opt['watch-mail'])))throw Error('Use --watch-mail memory or passage with --shop-key');
if(opt['watch-enclose']&&!opt['watch-mail'])throw Error('Use --watch-enclose with --watch-mail memory or passage');
if(opt['shop-key']&&!['call','lock'].includes(opt['shop-key']))throw Error('--shop-key accepts call or lock');
if(opt.vahls!==undefined&&!['ask','stop'].includes(opt.vahls))throw Error('--vahls accepts ask or stop');
if(opt['cedar-supper']!==undefined&&!['handle','hearing'].includes(opt['cedar-supper']))throw Error('--cedar-supper accepts handle or hearing');
if(opt['cedar-gallery']!==undefined&&!['photograph','remember'].includes(opt['cedar-gallery']))throw Error('--cedar-gallery accepts photograph or remember');
if(opt['inspection-slip']&&!['lend','copy'].includes(opt['inspection-slip']))throw Error('--inspection-slip accepts lend or copy');
if(opt['night-watch']&&!['warn','roll'].includes(opt['night-watch']))throw Error('--night-watch accepts warn or roll');
if(opt.reoffer&&!opt['folded-address']&&!opt['onda-table']&&!opt['night-watch']&&!opt['hearth-witness']&&!opt['hollis-visit']&&!opt['shop-key'])throw Error('--reoffer requires --folded-address, --onda-table, --hearth-witness, --hollis-visit, --night-watch or --shop-key');
if(opt['hollis-visit']&&!['watch','fare'].includes(opt['hollis-visit']))throw Error('--hollis-visit accepts watch or fare');
if(opt['tune-cradle']&&!opt['hearth-witness'])throw Error('--tune-cradle requires --hearth-witness');
if(opt['hearth-escape']&&!['boats','lane'].includes(opt['hearth-escape']))throw Error('--hearth-escape accepts boats or lane');
if(opt['answer-lamp']&&!opt['wayfarer-rescue'])throw Error('--answer-lamp requires --wayfarer-rescue');
if(opt['lantern-refit']&&!['wire','carry'].includes(opt['lantern-refit']))throw Error('--lantern-refit accepts wire or carry');
if(opt['golden-anchor']&&!['give','keep'].includes(opt['golden-anchor']))throw Error('--golden-anchor accepts give or keep');
if(opt['voss-visit']&&!['later','paper','pilot'].includes(opt['voss-visit']))throw Error('--voss-visit accepts later, paper or pilot');
if(opt['greyhaven-home']&&!['quiet','tell'].includes(opt['greyhaven-home']))throw Error('--greyhaven-home accepts tell or quiet');
if(opt['quay-breakfast']&&!['hold','baker','tobin'].includes(opt['quay-breakfast']))throw Error('--quay-breakfast accepts hold, baker or tobin');
if(opt['compare-calls']&&!opt['amber-crossing'])throw Error('--compare-calls requires --amber-crossing');
if(opt['hollis-chart']&&!['survey','outer'].includes(opt['hollis-chart']))throw Error('--hollis-chart accepts survey or outer');
if(opt['quill-proof']&&!['receipt','print','both'].includes(opt['quill-proof']))throw Error('--quill-proof accepts receipt, print or both');
const routes=['silver-contract','sable-recovery','after-watch','choir-city','outer-wall','home-gate','four-flights','lighter-escort','last-lighter','ridge-defense','ridge-stores','folio-bench','juniper-recovery','cell-escape','cell-chamber','shell-feeds','plasma-survey','watch-mess','greyfin-letter','recovery-report','carrier-return','ward-outbound','visitors-ward','gate-watch','prison-inbound','frostline-convoy','inner-fold','receiver-watch','empty-bunks','badlands-watch','vigil-launch','laundry-ticket','night-ferry','forge-yard','forge-lights','print-room','pump-keeper','amber-rest','juniper-ring','tin-kettle','vahls','eisenmark-ring','veil-fleet','veil-departure','folded-address','cedar-supper','cedar-west','cedar-gallery','cedar-feeds','silver-refit','cedar-bore','silver-patrol','silver-lift','onda-table','spire-mail','spire-contract','inspection-slip','spire-arrival','heron-escort','quiet-landing','serpent-flight','slate-arrival','night-watch','coast-mail','coast-contract','tide-board','weather-run','fenn-visit','berth-inquiry','hearth-return','observe-witness','relay-clearance','copper-table','sable-escort','kade-return','until-pale-diversion','pale-relief','pale-search','pale-work','pale-patrol','hearth-ledger','hearth-witness','hearth-escape','beckford-exam','beckford-flight','wayfarer-rescue','lantern-refit','lantern-sortie','greyhaven-home','noon-copy','dead-letters','voss-visit','office-log','four-birthdays','rift-crossing','golden-anchor','wick-flight','wick-glass','wick-escape','amber-crossing','tobin-home','quay-breakfast','quay-post','quay-log','low-water','payroll','crew-patrol','crew-return','hollis-visit','founders-heat','hollis-chart','bell-approach','quill-proof','long-measure','quill-home','shop-key','drift-gate','cedar-flight','verdant-flight','azure-crossing','bell-visit'].filter(name=>opt[name]);
if(routes.length>1)throw Error('Choose one flight at a time. Conflicting routes: '+routes.join(', '));
if(!['opportunity','platforms','fighters'].includes(opt['depot-priority']))throw Error('--depot-priority accepts opportunity, platforms or fighters');
const [W, H] = opt.viewport.split('x').map(Number);
const [chapterFrom, chapterTo] = (opt.chapters.includes('-') ? opt.chapters : opt.chapters + '-' + opt.chapters).split('-').map(Number);
if(!['classic','register'].includes(opt.slot))throw Error('--slot accepts classic or register');
const SLOT_KEY = 'sirius.pilot.3.' + opt.slot;
const started = Date.now();
const sleep = ms => new Promise(r => setTimeout(r, ms));
const stamp = () => new Date().toISOString().slice(11, 19) + ' +' + String(Math.round((Date.now() - started) / 1000)).padStart(4) + 's';
const say = (...a) => console.log('[' + stamp() + ']', ...a);

/* ---------- the only expressions ever given to Runtime.evaluate ---------- */
const READS = Object.freeze({
  // Page is loaded and the game's scripts have run.
  ready: `document.readyState==="complete"&&typeof showHome==="function"&&typeof mode==="string"`,
  // What the page was heard to say and seen to show since the last read.
  story: `window.__drv?.story?.splice(0)||[]`,
  // The stored pilot exactly as the game last saved it.
  slot: `localStorage.getItem(${JSON.stringify(SLOT_KEY)})`,
  // Station captions use local place names. Match those captions to the
  // recording catalog independently of which take actually played.
  displayClips: `(()=>{const clips={};
    for(const [key,path] of Object.entries(VoiceBank.clips)){
      const caption=DisplayNames.text(key);
      clips[caption]=Object.hasOwn(clips,caption)&&clips[caption]!==path?null:path;
    }
    return clips})()`,
  // WebGL renderer string, for the performance record.
  gpu: `(()=>{try{const gl=renderer&&renderer.gl;if(!gl)return 'Canvas 2D fallback';const x=gl.getExtension('WEBGL_debug_renderer_info');return x?gl.getParameter(x.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)}catch(e){return 'unknown: '+e.message}})()`,
  // Everything the driver knows about the game, read in one go.
  observe: `(()=>{
   const o={now:performance.now(),frames:window.__drv?window.__drv.frames:0,software:!renderer?.gl,mode,page,gameClock,simTime,hidden:document.hidden,focus:document.hasFocus()};
   const V3=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=a=>Math.hypot(a[0],a[1],a[2]);
   try{if(p){
     o.p={chapter:p.chapter,ship:p.ship,system:p.system,port:p.port,credits:p.credits,hull:p.hull,shield:p.shield,kills:p.kills,bots:p.bots,bats:p.bats,missiles:p.missiles,recruitment:p.recruitment?{...p.recruitment}:null,rank:p.rank||1,last:p.last,letter:p.kestrelTable?.delivery,invited:!!p.ashbyInvited,report:p.lastFieldReport?.title,post:p.hearthPost&&{early:p.hearthPost.early,arrived:p.hearthPost.arrived,lost:p.hearthPost.lost},cargo:Object.values(p.cargo||{}).reduce((a,b)=>a+b,0)};
     o.p.contracts=p.contracts;
     o.p.earning=!!earningGoal();
     o.p.freeHold=holdSize()-load();
     o.p.hullName=ship().name;
     const heat=p.mission?.wagerRace;
     if(heat)o.p.heat={time:heat.time,phase:heat.phase,attempt:heat.attempt,passed:heat.passed,rival:heat.rivalPassed,missed:heat.missed,finish:heat.finish,clear:!!heat.payout?.clear};
     o.p.quillReturned=!!p.quillReturned;
     if(p.havenStone?.evidence==='ticket')o.p.ticket={side:p.mission?.ticketSide,brake:p.mission?.brakeSide,read:!!p.havenStone.readStamp};
     if(p.chapter===5){
       o.p.wager={called:!!p.hollisCalled,course:!!p.wagerCourse,playing:!!p.wagerDispatch,
         later:!!p.hollisBookmark,returning:!!p.mission?.wagerReoffer,asked:p.hollisQuestion};
       o.p.quill={proof:p.quillLog?'both':p.quillProof,agreed:!!p.quillAgreed};
       const mine=p.mission?.bellFlight;
       if(mine?.leg==='inbound')o.p.inbound={route:p.oreApproach,ordered:!!mine.laneOrdered,
         relay:!!mine.playerReleased,pad:!!mine.homeOrders,heard:mine.completedCall,section:mine.section,
         returning:mine.reverseExit?.length||0,lost:p.mission.lostWatch||[]};
       if(mine?.leg==='convoy')o.p.convoy={phase:mine.phase,route:p.oreApproach,heard:mine.completedCall,
         pump:!!mine.pump,joined:!!mine.joinedWindow,queued:!!flight.gateQueued,losses:mine.lost};
       if(mine?.leg==='station')o.p.mine={phase:mine.phase,section:mine.section,route:p.oreApproach,
         heard:mine.completedCall,alarm:!!mine.weaponsFree};
       if(p.mission?.index===5){
         if(p.mission.step===2)o.p.wager.cue=wagerLines('winner')[p.mission.wagerLine||0];
         o.p.wager.route=p.mission.oreChoice||'survey';
         o.p.wager.copied=p.notebook?.[hollisChartKey]?.oreApproach;
       }
       if(p.mission?.def?.patrolCrew){
         const b=p.mission.bounty;
         o.p.patrol={crew:p.mission.def.patrolCrew.name,active:!!b?.active,relief:!!b?.relief,joined:b?.support?.joined?.length,closing:!!p.mission.terminalClosing};
       }
     }
     o.p.fittings={primary:p.mounts||[p.gun],launcher:p.secondary};
     if(p.chapter===5&&p.port==='Stokes Mining Station'){
       const bank=o.p.fittings.primary;
       o.p.fittings.spares=nextGunSocket(bank)>=ship().mounts?[]:(p.gunOwned||[]).filter(i=>{
         const g=U.guns[i];
         return g&&!g.turret&&g.tier<=ship().weaponClass&&!bank.includes(i);
       });
     }
     if(p.chapter===11&&p.port==='Battleship Night Ferry'){
       const owned=p.gunOwned||[],turrets=p.turretMounts||[];
       // Only use stock this pilot can actually buy or fit. The patrol drops
       // and the carrier's reputation threshold vary between playthroughs.
       const eligible=i=>U.guns[i]?.tier<=ship().weaponClass;
       const stock=dealerStock('gun');
       const bank=o.p.fittings.primary;
       const loose=i=>owned.includes(i)&&(p.gunStock?.[i]??1)>[...bank,...turrets].filter(k=>k===i).length;
       const primary=[172,163,177].find(i=>eligible(i)&&
         (bank[0]===i||loose(i)||!owned.includes(i)&&stock.includes(i)&&!marketRestriction('gun',U.guns[i])));
       const spare=(turret,preferred)=>owned.filter(i=>i!==primary&&loose(i)&&eligible(i)&&!!U.guns[i].turret===turret)
         .sort((a,b)=>Number(b===preferred)-Number(a===preferred)||U.guns[b].tier-U.guns[a].tier)[0];
       const models={primary,spare:spare(false,37),turret:spare(true,221)};
       o.p.refit={up:p.up,cm:p.cm,owned,turrets,models};
     }
     if(p.mission?.def?.steps?.[0]?.kind==='boardPrisoner'){
       const a=p.mission.arrest;
       o.p.custody={phase:a?.phase||'outbound',brass:!!a?.brass,sheet:!!a?.paySheet,ambush:!!a?.ambush};
     }
     if(p.pumpReceipt)o.p.pump={heard:!!p.pumpReceipt.heard,filed:!!p.pumpReceipt.filed};
     const freight=p.mission?.recovery;
     if(freight)o.p.freight={phase:freight.phase,identified:!!freight.identified,aboard:freight.aboard.length,reply:!!freight.heardReply};
     o.maxHull=maxHull();o.maxShield=maxShield();
     if(p.quayBreakfast){o.p.breakfast=p.quayBreakfast.choice;o.p.filed=!!p.quayBreakfast.read;}
     if(p.fennClaim)o.p.fenn={...p.fennClaim};
     o.p.kade=!!p.willardInvited;
     o.p.witness=p.sunwardWitness;
     o.p.receipt=p.rellReceipt;
     o.p.disclosure=p.weighHouse?.disclosure;
     o.p.signature=p.rellStatement?.signed;
     o.p.roster=p.willardBookmark?.phase;
     o.p.bulletin=!!p.lonnerBulletin;
     o.p.arrival=p.passageArrival;
     o.p.scanned=!!p.passageScanned;
     o.p.statement=p.passageStatement;
     o.p.reply=p.striderReply;
     o.p.rescue=p.researchRescue;
     o.p.watch=p.paleWatch?.copy;
     o.p.suit=p.paleWatch?.rescue;
     o.p.letters=p.noonCopy?.mail?.early;
     o.p.voss={waiting:p.quillBookmark!=null,question:p.vossQuestion,atTable:!!p.mission?.universityAtTable};
     const dig=p.mission?.expeditionState,visit=p.mission?.goldenVisit;
     if(p.chapter===6&&p.mission?.index===6&&p.mission.step>=9){
       const a=dig?.azureFlight||dig?.coastGuide;
       o.p.coast={course:!!a?.course,waiting:!!a?.waiting,turning:!!a?.turning,route:dig?.route,
         outer:!!a?.outer,tides:!!a?.tides,harbour:!!a?.harbour,call:radio?.flightOrder};
     }
     if(p.port==='Kyoto Base'&&p.system==='Chugoku'){
       if(p.chapter===9){
         o.p.address={wake:!!p.ondaWakeVisited,visit:yardVisit(),conversation:p.kesselConversation,
           line:kesselRoom()==='map'?kesselCurrent('map'):null,custody:p.folioCustody,
           back:!!p.mission?.addressBack,paper:p.kesselAddress};
       }
       if(p.chapter===8){
         const room=archRoom(),m=p.mission;
         o.p.onda={deferred:!!p.archDeferred,slip:p.yardSlip,sheet:!!m?.ondaSheet,copied:!!m?.ondaCopied,
           key:room==='map'?archLines(room)[m?.archLine??p.archBookmark??0]:null};
       }
       o.p.inspection={read:p.heronTagRead,back:p.mission?.inspectionBack,slip:p.yardSlip,secured:p.heronSecured,
         crew:p.yardRescued,visited:p.yardBenchVisited,line:p.mission?.yardLine,
         approach:p.spireFreighter?.phase,linked:p.spireFreighter?.link===1};
     }
     if(p.chapter===9&&p.system==='New Berlin'&&p.port==='New Berlin'){
       o.p.stall={key:kesselRoom()==='scales'?kesselCurrent('scales'):null,reading:p.kesselReading};
     }
     if(p.chapter===9&&p.port==='Holstein'&&kesselRoom()==='terrace')o.p.terrace=kesselCurrent('terrace');
     if(p.chapter===9&&p.amberWatches?.aboard)o.p.pressArrivals=p.amberWatches.aboard.map(i=>pressFlightNames[i]);
     if(p.chapter===9&&p.port==='Bruchsal Base'&&kesselRoom()==='shop')o.p.shopLine=kesselCurrent('shop');
     if(p.chapter===9&&p.port==='Battleship Night Ferry'&&kesselRoom()==='deck')o.p.deckLine=kesselCurrent('deck');
     if(p.chapter===10&&p.port==='Battleship Night Ferry')o.p.ticket={
       line:presidentialRoom()==='brief'?rescueLine('brief'):null,deferred:p.rescueOfferOpen===false,
       key:p.amberKey,ready:p.mission?.index===10&&p.mission.step===1};
     if(p.chapter===10&&p.port==='Battleship Night Ferry'&&presidentialRoom()==='report')o.p.reportLine=rescueLine('report');
     if(p.port==='Toledo'&&p.system==='Omicron Minor'){
       if(p.chapter===12){
         const room=evacuationRoom();
         o.p.ridge={room,register:!!p.juniperRegister,mounted:!!p.folioMounted,fix:p.folioFix,line:room?evacuationLine(room):null,deferred:!!p.evacDeferred,cm:p.cm,projector:p.projectorIntegrity??1};
         if(p.ridgePass?.cleared){
          o.p.ridge.input=p.cradleEngine?.id===juniperEngine().id?'engine':'cradle';
          o.p.ridge.coupled=p.ridgePass.coupled?.id;
         }
       }
       const room=lairRoom();
       o.p.bench={room,leaf:p.juniperLeaf,line:room?lairLine(room):null,reading:p.lairReading,awake:!!p.folioAwake,custody:p.cellCustody,
        cue:p.mission?.readerCue,turn:p.mission?.readerTurn,study:p.folioStudy};
     }
     if(p.chapter===12&&p.port==='Battleship Night Ferry'&&evacuationRoom()==='briefing')
       o.p.flightDeck={line:evacuationLine('briefing'),recordings:p.mission.evacRecalled||[]};
     if(dig?.outerFlight)o.p.wall={phase:dig.phase,heard:dig.outerFlight.heard,course:!!dig.outerFlight.course,moon:dig.outerFlight.wingsAt!=null,
       marked:!!dig.outerFlight.feedsMarked,feeds:dig.outerFlight.disabled||0,cut:dig.outerFlight.cutAt!=null,lock:!!dig.outerFlight.lock,docking:!!dig.outerFlight.dockRequested};
     if(dig?.innerFlight)o.p.city={phase:dig.phase,heard:dig.innerFlight.heard,bearing:!!dig.innerFlight.bearing,
       near:dig.innerFlight.near!=null,split:!!dig.innerFlight.split,opened:dig.innerFlight.opened!=null,
       supplies:dig.lost.filter(key=>/^crystal[0-4]$/.test(key)).length,age:dig.age};
     if(ui.orderPlate?.isConnected){
       const {cap,verb,object,goal,progress}=ui.orderPlate.parts,text=node=>node.textContent.trim();
       o.plate={cap:text(cap),verb:text(verb),object:text(object),goal:text(goal),progress:text(progress),note:ui.orderPlate.dataset.note||'',
         shown:ui.orderPlate.getBoundingClientRect().width>0&&getComputedStyle(ui.orderPlate).visibility!=='hidden'};
     }
     o.broadcast=mode==='flight'?flightBroadcastName()||null:null;
     if(p.port==='Manhattan'&&p.system==='New York'&&p.chapter>=12)o.p.reunion={
       line:evacuationRoom()==='home'?evacuationLine('home'):null,choice:p.orderContact,pardoned:!!p.pardonGranted,star:!!p.solitaryStar,roll:!!p.wardRollRead};
     if(dig?.gateSortie){
       const r=dig.gateSortie;
       o.p.sortie={phase:dig.phase,heard:r.heard,seen:r.seenAt!=null,marked:!!r.marked};
       if(dig.phase==='guard'&&mode==='flight'){
         const ward=expeditionShip('ward'),kade=expeditionShip('kade'),mark=expeditionShip('gateCapital');
         const bombers=expeditionShips().filter(e=>e.sortiePair===0);
         o.p.sortie.cover={
           t:Math.floor(r.clock-r.ambushAt),ship:ship().name,hull:Math.round(100*p.hull/maxHull()),
           patrol:expeditionHostiles().filter(e=>e.gateRaid!=null).length,
           bombers:bombers.length,wardGap:ward&&bombers.length?Math.round(Math.min(...bombers.map(b=>dist(b.pos,ward.pos)))):null,
           kadeGap:kade&&mark?Math.round(dist(mark.pos,kade.pos)):null,kadeAim:kade?.escortFit?.target||null,
           mark:mark?Math.round(mark.health):null
         };
       }
     }
     if(dig?.liftRun)o.p.lift={phase:dig.phase,heard:dig.liftRun.heard,watch:!!dig.liftRun.watchDistance,
       relief:!!dig.liftRun.relief,waiting:!!dig.liftRun.waitForEscort,arrival:!!dig.liftRun.arrival,docked:!!dig.lightDocked};
     if(dig?.ridgeFlight)o.p.defense={phase:dig.phase,heard:dig.ridgeFlight.heard,waves:dig.ridgeFlight.waves};
     if(dig?.colonyRescue)o.p.juniper={phase:dig.phase,lost:dig.lost.filter(k=>k.startsWith('colony-')).length,heard:dig.colonyRescue.heard};
     if(dig?.plasmaWatch)o.p.plasma={phase:dig.phase,feeds:dig.lost.filter(key=>/^feed[0-2]$/.test(key)).length,heard:dig.plasmaWatch.heard,left:dig.timeLeft,
       lock:!!dig.plasmaWatch.lock,contact:dig.plasmaWatch.contactAt!=null,fold:dig.plasmaWatch.foldAt!=null};
     if(p.chapter===11&&p.port==='Battleship Night Ferry'&&lairRoom()==='offer')o.p.messLine=lairLine('offer');
     if(p.greyfinPost)o.p.greyfinPost=p.greyfinPost;
     if(p.chapter===10&&p.port==='Prison Station Mitchell'&&presidentialRoom()==='ward')o.p.wardLine=rescueLine('ward');
     if(p.chapter===10&&p.port==='Buffalo Base'&&presidentialRoom()==='roster')o.p.bunks=rescueLine('roster');
     if(dig?.vigilDeparture||dig?.vigilAmbush||dig?.vigilFold||dig?.vigilArray||dig?.prisonArrival||dig?.prisonEscape||dig?.prisonReturn){
       const a=dig.vigilDeparture||dig.vigilAmbush||dig.vigilFold||dig.vigilArray||dig.prisonArrival||dig.prisonEscape||dig.prisonReturn;
       o.p.dispatchWing={phase:dig.phase,heard:a.heard,waiting:!!a.waiting,
         ships:world.filter(e=>!e.dead&&['kade','ward'].includes(e.expeditionRole)).map(e=>e.name)};
     }
     if(dig?.tidalFlight){
       const r=dig.tidalFlight;
       o.p.ferry={phase:dig.phase,heard:r.heard,landed:!!r.landed,waiting:!!r.waiting};
     }
     if(dig?.forgeSortie){
       const a=dig.forgeSortie;
       o.p.yard={phase:dig.phase,lamp:dig.section,guide:a.pilots?.otto?.mark,heard:a.heard,first:a.firstSlip,
         signals:yardPodReadings(),aboard:(p.mission.yardPatients||[]).filter(w=>w.state==='aboard').map(w=>w.name),
         impact:a.impactAt!=null,waiting:!!a.waiting,losses:dig.lost.filter(role=>role.startsWith('rebel')).length,
         crew:world.filter(e=>!e.dead&&/^rebel[0-9]+$/.test(e.expeditionRole)).map(e=>e.name)};
     }
     if(dig?.amberDefense){
       const a=dig.amberDefense;
       o.p.press={phase:dig.phase,broken:!!a.broken,engaged:!!a.engaged,reserves:!!a.reinforced,heard:a.heard,
         landed:a.landed?.length,losses:dig.lost.filter(role=>role.startsWith('press')).length};
     }
     if(dig?.eisenmarkInspection||dig?.forgeConvoy){
       const r=dig.eisenmarkInspection||dig.forgeConvoy;
       o.p.kettle={phase:dig.phase,leg:dig.leg,route:dig.route,waiting:!!r.waiting,hailed:!!r.hailed,heard:r.heard,ship:expeditionShip('marta')?.name};
     }
     if(dig?.eisenmarkApproach){
       const r=dig.eisenmarkApproach;
       o.p.inbound={phase:dig.phase,elapsed:r.elapsed,deployed:!!r.deployed,cleared:!!r.cleared};
     }
     if(dig?.veilDeparture||dig?.veilFleet){
       const r=dig.veilDeparture||dig.veilFleet;
       o.p.veil={leg:dig.leg,phase:dig.phase,formed:!!r.formed,waiting:!!r.waiting,sounding:r.breakaway!=null,
         sighted:!!r.sighted,engaged:!!r.engaged,recalled:!!r.recalled,losses:r.screenLosses,
         repaired:!!r.repaired,atHole:!!r.atHole,reserves:r.reserves,across:!!r.scoutAcross,heard:r.heard,scout:expeditionShip('serpent0')?.name,relief:!!p.reliefLeadLost};
     }
     if(dig?.cedarEscort){
       const crew=dig.cedarEscort;
       o.p.west={leg:dig.leg,phase:dig.phase,waiting:!!crew.waiting,tracks:!!crew.tracks,
         heard:crew.heard,crossed:Object.keys(p.mission.cedarCrossing||{}).length};
     }
     if(dig?.archDeparture||dig?.silverFlight){
       const r=dig.archDeparture||dig.silverFlight;
       o.p.channel={phase:dig.phase,leg:dig.leg,marked:!!r.marked,heard:r.heard,waiting:!!r.waiting,
         half:!!r.half,inside:!!r.inside,near:!!r.near,joined:!!r.joined,lift:r.liftHeight,
         warning:r.battle?.warning,sighted:r.battle?.sighted,losses:r.battle?.losses,
         bore:dig.boreLeg,below:!!p.mission.archBore,
         feeds:(dig.lost||[]).filter(id=>/^feed[0-3]$/.test(id)).length,
         patrols:Object.values(r.patrols||{}).filter(group=>group.engaged).length};
     }
     if(dig?.spireArrival){
       const r=dig.spireArrival;
       o.p.spire={signal:r.signalAge,inbound:r.inbound,moored:r.moored,permit:r.permit,heard:r.heard};
     }
     if(dig?.heronEscort){
       const r=dig.heronEscort;
       o.p.heron={phase:dig.phase,siding:r.siding,fought:r.fought,atHole:r.atHole,cleared:r.cleared,waiting:r.waiting,heard:r.heard};
     }
     if(dig?.heartwaterFlight){
       const r=dig.heartwaterFlight;
       o.p.heartwater={phase:dig.phase,age:dig.age,marked:r.marked,revealed:r.revealed,weapons:r.weapons,confirmed:p.mission.yardWatchConfirmed,
         shortRoll:r.shortRoll,firstFlash:r.firstFlash,watchAction:dig.phase==='watch'?watchNext(dig)[0]:null,
         requestPending:r.calls.includes('breach'),pull:world.some(e=>e.yardTow&&!e.dead&&e.tractor?.haul!=null),
         first:r.first,second:r.second,six:r.six,heard:r.heard,workers:p.mission.yardPatients?.map(w=>w.name+' '+w.state)};
     }
     if(dig?.serpentFlight){
       const r=dig.serpentFlight;
       o.p.serpents={marked:r.marked,pilotOut:r.pilotOut,diverted:r.diverted,met:r.met,hole:r.holeMarked,
         clear:r.cleared,waiting:r.waiting,heard:r.heard};
     }
     if(p.chapter===7&&p.metHasumi)o.p.slate={course:!!p.yardCourse,called:!!p.yardCalled,deferred:!!p.yardDeferred,
       promise:p.yardPromise,card:p.tideBook?.card,letter:p.tideBook?.letter};
     if(p.metHasumi)o.p.hasumi={worth:p.hasumiWorth,rank:p.rank};
     if(p.bellPost?.visits)o.p.personalCalls=Object.keys(p.bellPost.visits).filter(i=>p.bellPost.visits[i]);
     if(p.chapter===6&&p.mission?.index===6&&p.mission.step>=5&&p.mission.step<=9){
       const a=dig?.fieldDeparture,b=dig?.verdantApproach;
       o.p.verdant={phase:dig?.phase,course:!!a?.course,away:!!a?.tobinAway,near:!!a?.near,
         shear:!!a?.shear,hit:a?.hitAt!=null,ventAge:a?.hitAt==null?null:dig.age-a.hitAt,
         battle:!!a?.battle,victory:!!a?.victory,waiting:!!(a?.waiting||b?.waiting),
         marked:!!b?.marked,landing:!!b?.landing,question:p.krellQuestion,shelter:!!p.krellShelter,call:radio?.flightOrder};
     }
     if(p.chapter===6&&p.mission?.index===6&&p.mission.step>=2&&p.mission.step<=5){
       const c=dig?.cedarFlight,h=dig?.hollowFlight;
       o.p.cedar={phase:dig?.phase,waiting:!!(c?.waiting||h?.waiting),call:radio?.flightOrder,
         lane:!!c?.laneOpen,outbound:!!c?.outbound,inspected:!!c?.inspected,construction:!!c?.constructionOpen,
         debrief:!!c?.debrief,marked:!!h?.marked,landing:!!h?.landing,wire:p.krellWire,
         posted:!!p.bellPost,forwarded:!!p.bellPost?.forwarded,read:!!p.bellPost?.read};
     }
     if(p.chapter===6&&dig?.leg==='greyRun'){
       const c=dig.exchangeFlight,b=dig.driftBlockade;
       o.p.drift={phase:dig.phase,watch:!!c?.engaged&&c.escapeAge==null,retreat:c?.escapeAge!=null,cleared:!!b?.cleared,
         attack:!!b?.engaging,help:!!b?.arrivals?.includes('tobin'),waiting:!!b?.waiting,call:radio?.flightOrder};
     }
     if(p.chapter===6)o.p.shop={deferred:!!p.krellDeferred,promise:p.tobinPromise,lost:p.mineWatchLost||[],
       draft:p.watchDraft,enclosed:Object.keys(p.bellPost?.enclosed||{}).length,
       letters:Object.keys(p.bellPost?.sent||{}).length,phase:dig?.phase,withdrawing:!!dig?.withdraw,heard:dig?.examinerFlight?.heard,call:radio?.flightOrder};
     if(p.system==='Leeds'&&p.chapter>=4)o.p.senetHome={phase:dig?.phase,call:radio?.flightOrder,marked:!!dig?.homeFlight?.marked,
       open:!!dig?.homeFlight?.open,released:!!dig?.homeFlight?.released,shop:p.mission?.shopVisit?.key,
       panels:p.senetPanels,sheltered:!!p.senetSheltered,reading:!!p.mission?.shopVisit?.reading,numberUp:!!p.mission?.shopVisit?.numberUp};
     if(p.chapter===4&&dig?.wickReturn)o.p.amber={phase:dig.phase,age:dig.age,call:radio?.flightOrder,route:!!dig.wickReturn.route,
       run:dig.margravineRun?.runAt!=null,revealed:!!dig.margravineRun?.revealed,fuse:dig.margravineRun?.fuseAt,secure:!!dig.margravineRun?.secure};
     if(p.chapter===4&&dig?.wickAssault)o.p.assault={phase:dig.phase,age:dig.age,call:radio?.flightOrder,
       broken:!!p.wickDestroyed,open:!!dig.wickAssault.open,released:!!dig.wickAssault.released};
     if(p.chapter===4&&p.system==='Omega-3')o.p.dig={phase:dig?.phase,call:radio?.flightOrder,room:visit?.room,brief:!!visit?.briefing,
       comparison:!!p.wickComparison,reading:!!p.mission?.wickVisit?.compare,alarm:!!p.mission?.wickVisit?.alarm,
       print:!!p.mission?.wickPrint,escape:!!dig?.escapeCollar,route:!!dig?.escapeCollar?.route,broken:!!p.digRingLost,vents:dig?.escapeCollar?.vents,
       travel:visit?.travel,marks:p.docketCustody,signed:!!p.quillSigned,rack:p.senetPanels,light:!!visit?.rakingLight};
     const outbound=p.mission?.expeditionState?.departure;
     if(outbound)o.p.outbound={heard:outbound.heard.slice(),crossed:!!outbound.crossed,current:radio?.flightOrder};
     o.p.quillRoute=!!p.quillCourse;
     o.p.birthday={count:p.mission?.postBag?.count||0,choice:p.noonCopy?.delivery?.choice,returned:!!p.noonCopy?.delivery?.returned,active:!!p.mission?.def?.birthdays};
     o.p.warned=!!p.mission?.bounty?.warned;
     o.p.apronCall=!!p.departureInvited;
     o.p.apronCourse=!!p.departureCourse;
     o.p.apron=p.mission?.departure?.room;
     o.p.reoffer=p.departureBookmark?.room;
     o.p.evidence=p.havenStone?.evidence;
     o.p.tuned=!!p.paleWatch?.receiver;
     if(p.mission?.greyhavenArrival||p.tobinGift){
       const tin=p.mission?.tobinBench;
       o.p.tobin={clear:p.mission?.greyhavenArrival?.clearance,paid:p.tobinGift,reply:p.tobinReply,inside:tin?.inside,
         lifted:tin?.travel>=2,counter:p.mission?.greyhavenArrival?.counter,delivered:p.lanternInquiry?.delivered,relay:p.lanternInquiry?.relay};
     }
     o.p.desk=!!p.mission?.seatPress?.atDesk;
     o.p.lanternLine=p.mission?.refugeLine||0;
     o.p.inquiry=p.lanternInquiry?.route;
     o.p.projector=p.projectorIntegrity??1;
     o.p.exam=p.beckfordOptics?.angle;
     o.p.referral=!!p.beckfordReferral;
     const siege=p.mission?.outlaw;
     if(siege?.raid){
       const u=siege.raid;
       o.p.raid={launch:u.launchKade,incoming:u.incoming,battle:siege.engaged,relief:u.launched,fire:p.lanternGalleryBurned,
         clear:u.heard.includes('fieldClear'),split:siege.open,solo:siege.departed,hole:u.exitApproach};
     }
     if(siege?.ice){
       const u=siege.ice;
       o.p.ice={hail:u.hail,battle:u.battle,joined:u.joined,departure:u.departure,waiting:u.waiting,
         approach:step()?.refugeRoom==='lantern',light:u.signalAt!=null,answered:u.replyAt!=null,cleared:u.berthOpen};
     }
     if(siege?.collector){
       const u=siege.collector;
       o.p.collector={attack:u.attack,hits:u.hits,lost:p.beckfordDestroyed,chase:siege.pursuit,waiting:u.waiting,clear:u.cleared};
     }
     const escape=p.mission?.escapeFlight;
     o.p.cordon=escape?.phase;
     o.p.distress=escape?.distress;
     o.p.recovered=escape?.boats?.filter(b=>b.aboard).length;
     o.p.boats=escape?.boats?.length;
     if(p.mission?.sunwardFlight?.squadron){
       const wing=p.mission.sunwardFlight,d=p.mission.defense;
       o.p.relief={leg:wing.squadron.leg,phase:d?.phase,flag:d?.flagOnScene,bombers:d?.bombers,
         torpedoes:d?.torpedoes?.length,hull:d?.hull,loss:d?.commandLoss?.name,
         lost:[...wing.lost,...(d?.lost||[])]};
     }
     o.p.firstShot=!!p.mission?.firstShot;
     o.p.crossing=p.mission?.sunwardFlight?.phase;
     o.p.crossingAge=p.mission?.sunwardFlight?.age;
     o.p.secondHail=!!p.mission?.sunwardFlight?.repeated;
     o.p.sampled=Object.keys(p.mission?.sunwardFlight?.clock?.readings||{}).length;
     o.p.signed=!!p.greyfinTrace?.signed;
     o.p.queued=!!flight?.berthQueued;
     if(p.mission?.passage){const leg=p.mission.passage;o.p.passage=leg.phase+'-'+leg.mark}
     if(p.mission){const st=step(),d=currentDef();o.m={source:p.mission.source,index:p.mission.index,step:p.mission.step,n:p.mission.n,customs:p.mission.customs?.phase,warrant:p.mission.warrant?.phase,readings:Object.keys(p.mission.fieldSurvey?.readings||{}).length,system:p.mission.system,title:d&&d.title,number:d&&d.number,steps:d&&d.steps.length,kind:st&&st.kind,text:st&&st.text,count:st&&st.count,targetName:st&&st.targetName,landingBrief:p.mission.landingBrief||null}}
   }}catch(e){o.pilotError=String(e)}
   try{if(p&&flight&&(mode==='flight'||mode==='approach')){
     const f=flight,b=f.direction,t=target(),ob=obj(),rt=routeTarget()||invitedPort(),g=U.guns[(p.mounts&&p.mounts[0])??p.gun];
     o.f={pos:f.pos.slice(),speed:f.speed,throttle:f.throttle,energy:f.energy,thruster:f.thruster,cruise:!!f.cruise,charge:f.charge||0,auto:f.auto??null,autoMode:f.autoMode||null,
       maneuver:currentManeuver(),mouseFlight:!!f.mouseFlight,view:f.view,engineKill:!!f.engineKill,dockingWait:f.dockingWait??null,heldDock:heldDockOrder()?.target?.id??null,localCourse:!!f.localCourse,
       transit:transit?{lane:!!transit.lane,age:transit.age,name:transit.e&&transit.e.name,formation:transit.formation??null}:null,warp:warp?{to:warp.to||null}:null,
       sequence:f.sequence?{kind:f.sequence.kind,t:f.sequence.t,duration:f.sequence.duration,port:f.sequence.port&&f.sequence.port.name}:null,
       keys:[...keys],mouse:{x:mouse.x,y:mouse.y,inside:mouse.inside,steer:mouse.steer,fire:mouse.fire},
       focus:t?t.id:null,objective:ob?ob.id:null,route:rt?rt.id:null,gunRange:g?g.range:600,gunSpeed:g?(g.projectileSpeed||600):600,lastHitAgo:simTime-f.lastHit,cruiseDisabled:p.cruiseDisabled||0};
     const view=e=>{const d=V3(e.pos,f.pos);return {id:e.id,kind:e.kind,name:e.name,d:len(V3(contactFix(e),f.pos)),r:e.r||0,hostile:!!isHostile(e),shield:e.shield??null,disrupted:(e.cruiseDisabled||0)>0,health:e.health??null,maxHealth:e.maxHealth??null,mission:!!e.mission,formerWing:!!e.pastExpeditionRole,faction:e.faction||null,
       axis:o.p.heat&&e.gateAxis?b.map(axis=>dot(e.gateAxis,axis)):undefined,
       local:[dot(d,b[0]),dot(d,b[1]),dot(d,b[2])],tractor:e.kind==='salvage'&&len(d)<fieldRange(e)}};
     if(o.p.heat)o.f.drift=b.map(axis=>dot(f.vel,axis));
     if(o.p.wall)o.p.wall.up=b.map(axis=>axis[1]);
     const seen=world.filter(e=>!e.dead&&!e.docked&&sensorVisible(e)&&e.kind!=='rock');
     const hostile=seen.filter(e=>isHostile(e)).map(view).sort((a,b)=>a.d-b.d);
     o.towing=!!(ob?.physicalPod||ob?.surveyRecorder||ob?.lairCell)&&!!ob.tractor;
     if(o.towing)o.haul=ob.tractor.haul;
     o.p.boatTow=seen.some(e=>e.boatIndex!==undefined&&!!e.tractor);
     const keep=new Set([o.f.focus,o.f.objective,o.f.route]);
     if(o.p.heat?.phase==='lap'&&o.p.heat.passed<21){
       const next=seen.find(e=>e.wagerSurveyGate===(o.p.heat.passed+1)%21);
       if(next){o.f.nextRing=next.id;keep.add(next.id)}
     }
     const marked=seen.filter(e=>!isHostile(e)&&keep.has(e.id)).map(view);
     const others=seen.filter(e=>!isHostile(e)&&!keep.has(e.id)&&(e.mission||['station','planet','gate','lane','hole','escort','traffic','wreck','beacon','salvage','waypoint'].includes(e.kind))).map(view).sort((a,b)=>a.d-b.d).slice(0,40);
     // Crowded fights can put the marked target behind two dozen nearer
     // fighters. Keep it if the pilot can see it on the scope.
     o.contacts=[...hostile.filter((e,i)=>i<24||keep.has(e.id)),...marked,...others];
     if(o.p.heartwater&&t?.yardBattery){
       // The station's bounds wrap the open cradle. Test the visible
       // gantry between pilot and platform, keeping the other contacts.
       const dock=seen.find(e=>e.yardGantry),contact=dock&&o.contacts.find(c=>c.id===dock.id);
       if(contact){
         const delta=V3(t.pos,f.pos),length=len(delta),dir=delta.map(v=>v/(length||1));
         contact.occludesTarget=!!berthBodyContact(dock,(mesh,pos,basis,size)=>
           orientedMeshContact(mesh,pos,basis,size,f.pos,dir,length));
       }
     }
     const loot=seen.filter(e=>e.kind==='salvage'&&(${!!opt['crew-patrol']}?!e.mission&&!e.tractor:/nanobot|shield batter/i.test(e.name))).map(view).sort((a,b)=>a.d-b.d)[0];
     if(loot){const e=world.find(q=>q.id===loot.id),q=renderer.project(e.pos);o.loot={...loot,x:q.x,y:q.y,z:q.z}}o.hostiles=hostile.length;o.hostileHealth=hostile.reduce((s,e)=>s+(e.health||0),0);
     if(t&&renderer&&renderer.project){const q=renderer.project(t.pos);o.aim={id:t.id,x:q.x,y:q.y,z:q.z};
       try{const lead=aimSolution(t,o.f.gunSpeed,f.pos,!!g?.beam);if(lead){const l=renderer.project(lead),d=V3(lead,f.pos);o.aim.lead={x:l.x,y:l.y,z:l.z,local:b.map(axis=>dot(d,axis))}}}catch(e){o.aim.leadError=String(e)}}
   }}catch(e){o.flightError=String(e)}
   try{
     const rect=e=>{const r=e.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2,w:r.width,h:r.height}};
     const ur=ui.getBoundingClientRect();o.ui={left:ur.left,top:ur.top,width:ur.width,height:ur.height,cls:ui.className};
     o.buttons=[...document.querySelectorAll('button[data-action],button[data-mode]')].filter(b=>b.offsetParent!==null).map(b=>{const r=rect(b);const hit=document.elementFromPoint(r.x,r.y);
       const title=b.querySelector('.posting-title');
       return {posting:title?.firstChild?.textContent,fix:title?.querySelector('small')?.textContent,
         offer:b.dataset.action?.startsWith('job:')?b.closest('article')?.textContent:null,action:b.dataset.action||null,dmode:b.dataset.mode||null,label:(b.textContent||'').trim().slice(0,80),cls:b.className,disabled:b.disabled,pressed:b.getAttribute('aria-pressed'),x:r.x,y:r.y,w:r.w,h:r.h,hit:!!hit&&(hit===b||b.contains(hit)),
         zone:b.closest('.actions')?'actions':b.closest('nav,.tabs,.viewhead,.hearth-top,.hudtop,.util')?'nav':b.closest('.panelFoot')?'foot':'body'}});
     const text=s=>{const e=document.querySelector(s);return e?[...e.childNodes].map(n=>(n.textContent||'').trim()).filter(Boolean).join(' · '):null};
     const panel=ui.querySelector(page==='contacts'?'.contact-returns':'.panelmain');
     if(panel)o.panel=rect(panel);
     const catalog=ui.querySelector('.catalogList');
     if(catalog)o.catalog=rect(catalog);
     if(page==='notebook'){
       const note=ui.querySelector('.notebook-layout .product > h3 + p');
       o.pumpCaption=text('#pump-caption');
       if(note)o.journal={...rect(note),text:note.textContent};
       const list=ui.querySelector('.catalogList');if(list)o.bookList=rect(list);
     }
     if(page==='map'){
       const directory=ui.querySelector('#chartDirectory'),summary=directory?.querySelector('summary');
       if(summary&&!directory.open){
         const box=rect(summary);
         o.directory={...box,hit:summary.contains(document.elementFromPoint(box.x,box.y)),label:summary.textContent};
       }
       const side=ui.querySelector('.navside');if(side)o.chartSide=rect(side);
     }
     const chart=ui.querySelector('.hollis-payout details, .hearth-dialogue details:has(.hollis-chart)');
     if(chart&&!chart.open){
       const summary=chart.querySelector('summary'),box=rect(summary);
       o.routeFold={...box,hit:summary.contains(document.elementFromPoint(box.x,box.y)),label:summary.textContent};
     }
     const postings=ui.querySelector('.posting-scroll');
     if(postings)o.postings=rect(postings);
     o.dom={objective:text('#objectivebox'),toast:document.querySelector('#toast.show')?text('#toast'):null,h1:text('#ui h1'),eyebrow:text('#ui .eyebrow'),
       text:mode==='flight'?'':(ui.innerText||'').replace(/\\s+/g,' ').trim().slice(0,1500),tab:typeof lastPortTab==='string'?lastPortTab:null,backdrop:typeof storyBackdrop==='string'?storyBackdrop:null};
     if(ui.querySelector('.crew-archive')&&text('#ui .notebook-layout .catalogItem.active b')===(p.system==='Chugoku'?'Brass Spire Station':'Azure Coast'))o.crewNote=text('#ui .crew-archive details[open] p');
     if(ui.querySelector('.crew-receipt'))o.crewReceipt=text('#ui .crew-receipt p');
     const speakerNode=document.querySelector('#ui .hearth-dialogue .eyebrow, #ui .cinesub .eyebrow, #ui .dialogue .eyebrow, #ui .leftcard .eyebrow');
     const lineNode=speakerNode&&speakerNode.parentElement.querySelector('p');
     if(mode==='station'&&speakerNode&&lineNode)o.dialogue={speaker:speakerNode.textContent.trim(),line:lineNode.textContent.trim()};
     if(mode==='cine'&&cinema){const fr=cinema.frames[cinema.index];o.cine={index:cinema.index,total:cinema.frames.length,speaker:fr.speaker,line:fr.line,shot:fr.shot||null,title:cinema.title,number:cinema.number,age:cinema.age}}
     if(mode==='flight'&&radio&&radio.time>0)o.radio={speaker:radio.speaker,line:radio.line,time:radio.time,priority:radio.priority};
     const cap=o.cine||o.radio||o.dialogue;
     o.audio={speaking:AudioDeck.isSpeaking(),voicePref:prefs.voice,musicPref:prefs.music,expectedClip:cap?(VoiceBank.clips[VoiceBank.key(cap.line,cap.speaker)]||null):null,
       contexts:(window.__drv?window.__drv.contexts:[]).map(c=>c.state),
       elements:(window.__drv?window.__drv.audio:[]).filter(a=>!a.paused||/voices/.test(a.currentSrc||a.src||'')).slice(-10).map(a=>({src:(a.currentSrc||a.src||'').replace(location.origin+'/',''),paused:a.paused,ended:a.ended,time:a.currentTime,duration:Number.isFinite(a.duration)?a.duration:null,volume:a.volume,muted:a.muted,error:a.error?a.error.code:null}))};
   }catch(e){o.domError=String(e)}
   return o})()`,
});
/* Passive page instrumentation, installed before any game script runs. */
const INIT_SCRIPT = `(()=>{const d=window.__drv={frames:0,audio:[],contexts:[]};
  const tick=()=>{d.frames++;requestAnimationFrame(tick)};requestAnimationFrame(tick);
  const A=window.Audio;window.Audio=class extends A{constructor(...a){super(...a);d.audio.push(this);if(d.audio.length>40)d.audio.shift()}};
  for(const name of ['AudioContext','webkitAudioContext']){const C=window[name];if(!C)continue;window[name]=class extends C{constructor(...a){super(...a);d.contexts.push(this)}}}
})()` + (opt['story-log'] ? `;(()=>{const log=window.__drv.story=[],was={};
  const put=(kind,text,extra)=>{text=String(text??'').replace(/\\s+/g,' ').trim();if(was[kind]===text)return;was[kind]=text;log.push([Date.now(),kind,text,extra||''])};
  const near=()=>{try{const f=world.filter(e=>!e.dead&&e.pos&&radioThreat(e)).map(e=>dist(e.pos,flight.pos));return f.length?Math.round(Math.min(...f)):''}catch(e){return ''}};
  const seen=q=>{const e=document.querySelector(q);if(!e)return '';const b=e.getBoundingClientRect();return b.width&&b.height&&getComputedStyle(e).visibility!=='hidden'&&getComputedStyle(e).opacity!=='0'?e.innerText:''};
  setInterval(()=>{try{if(typeof p==='undefined'||!p)return;const flying=mode==='flight'||mode==='approach',c=document.querySelector('#comms'),shown=flying&&c&&!c.classList.contains('hidden')?c.innerText:'';
   put('mode',mode+(mode==='station'||mode==='menu'?' '+page:''));put('place',[p.port,p.system].filter(Boolean).join(', '));
   put('step',(p.chapter+1)+'.'+(p.mission?p.mission.step+1+(p.mission.source==='story'?'':' '+p.mission.source):'-')+' '+(p.mission?step()?.text||'':''));
   const task=flying?currentTask():null;put('order',task?[task.action||task.verb,task.goal,task.label,task.hint].filter(Boolean).join(' / '):'');
   put(c?.classList.contains('story-why')?'caption':'comms',shown,flying?'hostile '+near():'');if(!shown){was.caption=was.comms=''}
   put('notice',flying&&Date.now()<(flight?.deckNotice?.until||0)?flight.deckNotice.text:'');
   put('due',typeof storyReason==='function'&&flying&&p.reasonShown!==storyReason()?.key?storyReason()?.key:'');
   put('film',mode==='cine'&&cinema?cinema.frames[cinema.index].speaker+': '+cinema.frames[cinema.index].line:'');
   put('scene',mode==='station'?seen('.dialogue, .scene-line, [data-line], .subtitle'):'');
   put('voice',window.__drv.audio.filter(a=>!a.paused&&!a.ended&&/voices/.test(a.currentSrc||a.src)).map(a=>{const file=(a.currentSrc||a.src).split('/').pop().split('?')[0],key=Object.keys(VoiceBank.clips).find(k=>VoiceBank.clips[k].endsWith(file));return key?DisplayNames.text(key.replace('\\n',': ')):file}).join(' + '));
  }catch(error){put('error',error.message)}},120)})()` : '');
const installSave = json => `(()=>{try{if(!localStorage.getItem('__driver_restored')){localStorage.setItem(${JSON.stringify(SLOT_KEY)},${JSON.stringify(json)});localStorage.setItem('__driver_restored','1')}}catch(e){}})()`;

function audit(print) {
  const source = fs.readFileSync(fileURLToPath(import.meta.url), 'utf8');
  const problems = [];
  const evaluateCalls = source.split("'Runtime.evaluate'").length - 1;
  if (evaluateCalls !== 2) problems.push('Runtime.evaluate must appear once in read() (and once in this audit); found ' + evaluateCalls);
  for (const file of fs.readdirSync(path.dirname(fileURLToPath(import.meta.url))).filter(f => /^driver-.*\.m?js$/.test(f))) {
    if (/Runtime\.evaluate|cdp\.send/.test(fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), file), 'utf8'))) problems.push(file + ' talks to CDP directly');
  }
  const forbiddenCalls = /\b(advanceScene|progressStage|finishApproach|enterFlight|startMission|startPilot|respawn|updateFlight|updateLocalWorld|dockAt|arrive|launch|finishLaunch|save|doAction|hurt|takeHit|maneuver|pilotCommand|keyFlight|interact|transitStart|manualFlight|useSupply|firePrimary|secondary|findTarget|toggleCruise|makeEnemy|spawnLocal|buildStage|stationPage|playScene|notify|click|dispatchEvent|setItem|removeItem)\s*\(/;
  const assignment = /(?:^|[^\w.$])(p|flight|world|mode|page|cinema|radio|focusId|objectiveId|routeEnd|simTime|worldClock|gameClock|transit|warp|keys|mouse|prefs)(?:\.[\w$]+|\[[^\]]+\])*\s*(?:=(?!=)|\+=|-=|\*=|\+\+|--)/;
  for (const [name, expression] of Object.entries(READS)) {
    const call = expression.match(forbiddenCalls), write = expression.match(assignment);
    if (call) problems.push('READS.' + name + ' calls ' + call[1] + '()');
    if (write) problems.push('READS.' + name + ' assigns to ' + write[1]);
  }
  if (print) {
    console.log('Runtime.evaluate expression classes (all read-only):');
    for (const [name, expression] of Object.entries(READS)) console.log('  READS.' + name + ' · ' + expression.length + ' chars · ' + expression.replace(/\s+/g, ' ').slice(0, 110) + '…');
    console.log('Pure game getters called by READS.observe: maxHull, maxShield, holdSize, load, step, currentDef, target, obj, routeTarget, invitedPort, currentManeuver, isHostile, sensorVisible, fieldRange, renderer.project, contactFix, aimSolution, berthBodyContact, orientedMeshContact, AudioDeck.isSpeaking, VoiceBank.key');
    console.log('Page instrumentation before load (passive): frame counter on its own rAF chain; Audio and AudioContext constructor taps' + (opt.from ? '; --from save installed into localStorage' : ''));
    console.log('State-changing channel: Input.dispatchKeyEvent, Input.dispatchMouseEvent only (the `input` object).');
    console.log(problems.length ? 'AUDIT FAILED:\n  ' + problems.join('\n  ') : 'Audit passed.');
  }
  if (problems.length) throw Error('Driver audit failed: ' + problems.join('; '));
}
audit(opt.audit);
if (opt.audit) process.exit(0);

/* ---------- static server ---------- */
function startServer(port) {
  const server = gameServer(opt.build ? path.resolve(opt.build) : repo);
  return new Promise((resolve, reject) => { server.once('error', reject); server.listen(port, '127.0.0.1', () => resolve(server)); });
}

/* ---------- Chrome ---------- */
const GPU_FLAGS = {
  metal: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'],
  default: ['--enable-gpu', '--ignore-gpu-blocklist'],
  swiftshader: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
};
const cleanup = [];
let cleaning = false;
async function shutdown() {
  if (cleaning) return; cleaning = true;
  for (const job of cleanup.reverse()) { try { await job(); } catch { /* best effort */ } }
}
async function launchChrome(gpu) {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'rook-play-profile-'));
  const child = spawn(opt.chrome, ['--headless=new', '--mute-audio', '--remote-debugging-port=0', '--user-data-dir=' + profile, `--window-size=${W},${H}`, '--no-first-run', '--no-default-browser-check',
    '--autoplay-policy=no-user-gesture-required', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows',
    '--disable-features=CalculateNativeWinOcclusion', '--hide-scrollbars', ...GPU_FLAGS[gpu], 'about:blank'], { stdio: ['ignore', 'ignore', 'ignore'] });
  const kill = async () => { if (child.exitCode === null) { child.kill('SIGTERM'); await Promise.race([new Promise(r => child.once('exit', r)), sleep(3000)]); if (child.exitCode === null) child.kill('SIGKILL'); } fs.rmSync(profile, { recursive: true, force: true }); };
  cleanup.push(kill);
  const portFile = path.join(profile, 'DevToolsActivePort');
  for (let i = 0; i < 150 && !fs.existsSync(portFile); i++) { if (child.exitCode !== null) throw Error('Chrome exited during start (' + gpu + ')'); await sleep(100); }
  if (!fs.existsSync(portFile)) throw Error('Chrome did not open a debugging port (' + gpu + ')');
  const debugPort = fs.readFileSync(portFile, 'utf8').split('\n')[0].trim();
  const endpoint = 'http://127.0.0.1:' + debugPort;
  const target = await (await fetch(endpoint + '/json/new?' + encodeURIComponent('about:blank'), { method: 'PUT', signal: AbortSignal.timeout(10000) })).json();
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { const t = setTimeout(() => reject(Error('CDP socket timeout')), 10000); ws.onopen = () => { clearTimeout(t); resolve(); }; ws.onerror = reject; });
  let id = 0; const pending = new Map(), listeners = [];
  ws.onmessage = event => {
    const message = JSON.parse(event.data);
    if (message.id) { const job = pending.get(message.id); if (!job) return; pending.delete(message.id); clearTimeout(job.timeout); message.error ? job.reject(Error(job.method + ': ' + message.error.message)) : job.resolve(message.result); }
    else for (const listener of listeners) listener(message);
  };
  const cdp = {
    send(method, params = {}, timeoutMs = 15000) {
      return new Promise((resolve, reject) => { const n = ++id; const timeout = setTimeout(() => { pending.delete(n); reject(Error('CDP timeout: ' + method)); }, timeoutMs); pending.set(n, { resolve, reject, timeout, method }); ws.send(JSON.stringify({ id: n, method, params })); });
    },
    on(listener) { listeners.push(listener); },
    kill,
  };
  return cdp;
}

/* ---------- one browser session: read() and input ---------- */
async function openGame(gpu, url, saveJson) {
  const cdp = await launchChrome(gpu);
  const problems = { exceptions: [], consoleErrors: [] };
  cdp.on(message => {
    if (message.method === 'Runtime.exceptionThrown') { const d = message.params.exceptionDetails; problems.exceptions.push({ at: stamp(), text: (d.exception && d.exception.description || d.text || '').slice(0, 600), url: d.url, line: d.lineNumber }); say('UNCAUGHT EXCEPTION', (d.exception && d.exception.description || d.text || '').slice(0, 300)); }
    if (message.method === 'Runtime.consoleAPICalled' && ['error', 'assert'].includes(message.params.type)) problems.consoleErrors.push({ at: stamp(), text: message.params.args.map(a => a.value ?? a.description ?? '').join(' ').slice(0, 600) });
    if (message.method === 'Log.entryAdded' && message.params.entry.level === 'error') problems.consoleErrors.push({ at: stamp(), text: (message.params.entry.text + ' ' + (message.params.entry.url || '')).slice(0, 600) });
  });
  await cdp.send('Runtime.enable'); await cdp.send('Log.enable'); await cdp.send('Page.enable');
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
  await cdp.send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: INIT_SCRIPT });
  if (saveJson) await cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: installSave(saveJson) });
  await cdp.send('Page.navigate', { url }); await cdp.send('Page.bringToFront');

  // The single Runtime.evaluate call site. `name` must be a key of READS.
  async function read(name) {
    if (!Object.hasOwn(READS, name)) throw Error('Unknown read ' + name);
    const result = await cdp.send('Runtime.evaluate', { expression: READS[name], returnByValue: true }, 15000);
    if (result.exceptionDetails) throw Error('read(' + name + ') threw: ' + (result.exceptionDetails.exception && result.exceptionDetails.exception.description || result.exceptionDetails.text));
    return result.result.value;
  }
  const VK = { ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40, KeyM: 77, KeyO: 79, KeyN: 78, KeyR: 82, KeyT: 84, KeyE: 69, KeyJ: 74, KeyW: 87, KeyS: 83, KeyA: 65, KeyD: 68, KeyF: 70, KeyG: 71, KeyC: 67, KeyX: 88, KeyI: 73, KeyK: 75, KeyY: 89, KeyQ: 81, KeyB: 66, Space: 32, Tab: 9, Escape: 27, Enter: 13, F2: 113, F3: 114, F4: 115, F5: 116 };
  const held = new Set(), pointer = { x: W / 2, y: H / 2, buttons: 0 }, actions = [];
  const note = text => { actions.push(stamp() + ' ' + text); if (actions.length > 120) actions.shift(); };
  const keyEvent = (type, code) => cdp.send('Input.dispatchKeyEvent', { type, code, key: code.startsWith('Key') ? code.slice(3).toLowerCase() : code === 'Space' ? ' ' : code, windowsVirtualKeyCode: VK[code], nativeVirtualKeyCode: VK[code] });
  const input = {
    actions, held, pointer,
    async keyDown(code) { if (!VK[code]) throw Error('Unmapped key ' + code); held.add(code); await keyEvent('rawKeyDown', code); },
    async keyUp(code) { held.delete(code); await keyEvent('keyUp', code); },
    async tap(code, why = '') { note('tap ' + code + (why ? ' · ' + why : '')); await keyEvent('rawKeyDown', code); await sleep(45); await keyEvent('keyUp', code); held.delete(code); },
    // Hold exactly the wanted keys; `gameKeys` (read from the game) repairs a hold the game dropped.
    async hold(wanted, gameKeys = null) {
      for (const code of [...held]) if (!wanted.includes(code)) await input.keyUp(code);
      for (const code of wanted) if (!held.has(code) || gameKeys && !gameKeys.includes(code)) { if (held.has(code)) await keyEvent('keyUp', code); await input.keyDown(code); }
    },
    async releaseAll() { for (const code of [...held]) await input.keyUp(code); if (pointer.buttons) await input.mouseUp(); },
    async move(x, y) { pointer.x = Math.max(1, Math.min(W - 2, x)); pointer.y = Math.max(1, Math.min(H - 2, y)); await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: pointer.x, y: pointer.y, button: 'none', buttons: pointer.buttons, pointerType: 'mouse' }); },
    async mouseDown(button = 'left') { pointer.buttons |= button === 'left' ? 1 : 2; await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: pointer.x, y: pointer.y, button, buttons: pointer.buttons, clickCount: 1, pointerType: 'mouse' }); },
    async mouseUp(button = 'left') { pointer.buttons &= ~(button === 'left' ? 1 : 2); await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: pointer.x, y: pointer.y, button, buttons: pointer.buttons, clickCount: 1, pointerType: 'mouse' }); },
    async wheel(deltaY) { await cdp.send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: pointer.x, y: pointer.y, deltaX: 0, deltaY, pointerType: 'mouse' }); },
    // Click a real button found by observe(): must be visible, enabled and the top element at its centre.
    async click(button, why = '') {
      if (!button || button.disabled || !button.hit) return false;
      note('click [' + (button.action || button.dmode) + '] "' + button.label + '"' + (why ? ' · ' + why : ''));
      await input.move(button.x, button.y); await sleep(60); await input.mouseDown(); await sleep(50); await input.mouseUp(); return true;
    },
  };
  const settle = async () => { for (let i = 0; i < 150; i++) { if (await read('ready').catch(() => false)) return; await sleep(100); } throw Error('Game did not load'); };
  await settle();
  // The browser's own reload button. The stored pilot is all that survives.
  input.reload = async () => { note('reload the page'); await cdp.send('Page.reload'); await sleep(400); await settle(); };
  const screenshot = async file => {
    const { data } = await cdp.send('Page.captureScreenshot', { format: 'webp', quality: 78, optimizeForSpeed: true }, 20000);
    fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, Buffer.from(data, 'base64'));
  };
  return { cdp, read, input, problems, screenshot, observe: () => read('observe') };
}

/* Free flight in a throwaway profile: real frame rate of each GPU configuration. */
async function probeGpu(url, stopAtFirstGood = false) {
  const results = [];
  for (const gpu of ['metal', 'default', 'swiftshader']) {
    let game;
    try {
      game = await openGame(gpu, url, null);
      let s = await game.observe();
      await game.input.click(s.buttons.find(b => b.action === 'slot:free'), 'gpu probe');
      for (let i = 0; i < 60; i++) { s = await game.observe(); if (s.mode === 'flight') break; await sleep(100); }
      await sleep(1500); const a = await game.observe(); await sleep(4000); const b = await game.observe();
      const seconds = (b.now - a.now) / 1000;
      results.push({ gpu, mode: b.mode, renderer: await game.read('gpu'), fps: +((b.frames - a.frames) / seconds).toFixed(1), simPerWall: +((b.gameClock - a.gameClock) / seconds).toFixed(3) });
    } catch (error) { results.push({ gpu, error: error.message }); }
    if (game) await game.cdp.kill();
    say('gpu probe', JSON.stringify(results.at(-1)));
    if (stopAtFirstGood && results.at(-1).fps >= 30) break;
  }
  return results;
}

/* ---------- main ---------- */
async function main() {
  fs.mkdirSync(opt.out, { recursive: true });
  const server = await startServer(Number(opt.port)); cleanup.push(() => new Promise(r => { server.closeAllConnections?.(); server.close(r); }));
  const url = 'http://127.0.0.1:' + opt.port + '/';
  let gpu = opt.gpu, probe = null;
  if (opt['probe-gpu'] || gpu === 'auto') {
    probe = await probeGpu(url, !opt['probe-gpu']);
    if (opt['probe-gpu']) { console.log(JSON.stringify(probe, null, 1)); return 0; }
    const best = probe.filter(r => r.fps).sort((a, b) => b.fps - a.fps)[0];
    const firstGood = probe.find(r => r.fps >= 30 && !/swiftshader/i.test(r.renderer || '')) || best;
    if (!firstGood) throw Error('No GPU configuration rendered the game: ' + JSON.stringify(probe));
    gpu = firstGood.gpu;
  }
  let saveJson = null;
  if (opt.from) {
    const parsed = JSON.parse(fs.readFileSync(opt.from, 'utf8')), pilot = parsed.pilot || parsed;
    if (pilot.slot !== opt.slot) throw Error('--from must be a pilot from the ' + opt.slot + ' slot');
    if(opt['weather-run']&&(pilot.ashbyInvited||pilot.hearthPost?.filed||!pilot.mission&&pilot.port!=='Manhattan'||pilot.chapter!==1||pilot.system!=='New York'||pilot.mission&&pilot.mission.def?.kind!=='Recon sweep'||!pilot.kestrelTable?.delivery))
      throw Error('--weather-run requires a Kestrel handover or its in-progress weather survey');
    if(opt['pale-relief']){
      const active=pilot.chapter===2&&pilot.mission?.sunwardFlight?.phase==='relief';
      const returning=pilot.chapter===3&&pilot.researchRescue&&!pilot.mission&&(!pilot.port||pilot.port==='Willard Research Station');
      if(pilot.system!=='California'||!active&&!returning)throw Error('Start at the relief diversion, in battle or returning to Pale Reach');
      if(returning&&opt['watch-copy']&&!pilot.paleWatch)throw Error('Restore an earlier report to record this watch');
    }
    if(opt['hearth-ledger']&&(pilot.chapter!==3||pilot.rank<7||pilot.departureBookmark||
        pilot.mission&&!['ledger','offer'].includes(pilot.mission.departure?.room)))
      throw Error('Use a free rank seven pilot before the Hearth meeting, or a save at the casualty roll');
    if(opt['hearth-witness']&&(pilot.chapter!==3||pilot.port!=='Manhattan'||pilot.havenStone||
        !(pilot.mission?.departure?.room==='offer'||!pilot.mission&&pilot.departureBookmark?.room==='reoffer')))
      throw Error('Start at the private flight plan or after declining it');
    if(opt['tune-cradle']&&(!pilot.paleWatch?.rescue||pilot.paleWatch.transfer))throw Error('Bring Jori back to Pale Reach before tuning his receiver');
    if(opt['bell-visit']){
      const chart=opt['bell-visit']==='chart';
      if(!pilot.bellPost?.read||!pilot.quillReturned||!pilot.bellPost.forwarded||
         (chart?pilot.port!=='Cali Base'||!pilot.krellShelter:pilot.port!=='Bellwether Mine'))
        throw Error('Start with filed letters at the matching station');
    }
    if(opt['inspection-slip']&&(pilot.port!=='Kyoto Base'||pilot.system!=='Chugoku'||
       pilot.mission?.index!==7||pilot.mission.step!==5||pilot.yardSlip&&pilot.yardSlip!==opt['inspection-slip']))
      throw Error('Start in the hold at Brass Spire before sending the slip');
    if(opt['spire-arrival']&&(pilot.system!=='Chugoku'||pilot.mission?.index!==7||pilot.mission.step!==4||
       pilot.mission.yardRevision!==2||pilot.port))
      throw Error('Start with the incoming transport at Brass Spire');
    if(opt['heron-escort']&&(pilot.system!=='Honshu'||pilot.mission?.index!==7||pilot.mission.step!==3||
       pilot.mission.yardRevision!==2||pilot.port))
      throw Error('Start in Heartwater after Glass Heron clears the cradle');
    if(opt['quiet-landing']&&(pilot.system!=='Honshu'||pilot.mission?.index!==7||pilot.mission.step!==2||
       pilot.mission.yardRevision!==2||pilot.port))
      throw Error('Start in flight at Heartwater before Glass Heron leaves the cradle');
    if(opt['serpent-flight']&&(pilot.system!=='New Tokyo'||pilot.mission?.index!==7||pilot.mission.step!==1||
       pilot.mission.yardRevision!==2||pilot.port&&pilot.port!=='Shinagawa Station'))
      throw Error('Start after signing for the night watch or aboard the outbound wing');
    if(opt['slate-arrival']&&(pilot.chapter!==7||!pilot.metHasumi||pilot.mission||!pilot.storyWork?.earned||
       !['Kyushu','New Tokyo'].includes(pilot.system)||pilot.port&&!['Kyushu','Shinagawa Station'].includes(pilot.port)))
      throw Error('Start with an earned dispatch at Azure Coast or on the way to Slate Landing');
    if(opt['night-watch']&&(pilot.chapter!==7||pilot.port!=='Shinagawa Station'||pilot.system!=='New Tokyo'||
       !pilot.metHasumi||pilot.mission||pilot.yardPromise&&pilot.yardPromise!==opt['night-watch']))
      throw Error('Start at Slate Landing before signing with Onda and keep the same promise when resuming');
    if(opt['silver-refit']&&(pilot.system!=='Chugoku'||pilot.port!=='Kyoto Base'||pilot.mission?.index!==8||pilot.mission.step!==1))
      throw Error('Start at Brass Spire with the signed chart before departing');
    if(opt['after-watch']&&(!['keep','later'].includes(opt['after-watch'])||pilot.system!=='New York'||pilot.port!=='Manhattan'||
       pilot.mission?.index!==12||pilot.mission.step!==8||typeof pilot.orderContact==='boolean'&&pilot.orderContact!==(opt['after-watch']==='keep')))
      throw Error('Use --after-watch keep|later with the Hearth bulletin or a matching reply at the arrivals bar');
    if(opt['choir-city']&&(pilot.system!=='Omicron Major'||pilot.mission?.index!==12||pilot.mission.step!==7||!pilot.mission.insideWall))
      throw Error('Start at the inner lock with Alpha or on the approach to the Choir city');
    if(opt['outer-wall']&&(pilot.system!=='Omicron Major'||pilot.mission?.index!==12||pilot.mission.step!==6||!pilot.mission.sphereWing))
      throw Error('Start with Alpha on the far side of the home gate');
    if(opt['home-gate']&&(pilot.system!=='Omicron Minor'||pilot.mission?.index!==12||pilot.mission.step!==5||!pilot.mission.sortieChart))
      throw Error('Start at the flight line after the briefing or in formation with Orrel');
    if(opt['four-flights']&&(pilot.system!=='Omicron Minor'||pilot.port!=='Battleship Night Ferry'||pilot.mission?.index!==12||pilot.mission.step!==4||!pilot.juniperFerryChart))
      throw Error('Start aboard Night Ferry after escorting the lighter from Juniper');
    if(opt['lighter-escort']&&(pilot.system!=='Omicron Minor'||pilot.mission?.index!==12||pilot.mission.step!==3||!pilot.mission.liftChart))
      throw Error('Start after the last boarder at Juniper or in flight alongside the lighter');
    if(opt['last-lighter']&&(pilot.port!=='Toledo'||pilot.system!=='Omicron Minor'||pilot.mission?.index!==12||pilot.mission.step!==2))
      throw Error('Start on the apron after the Juniper defense');
    if(opt['ridge-defense']&&(pilot.system!=='Omicron Minor'||pilot.mission?.index!==12||pilot.mission.step!==1||!pilot.mission.orbitChart))
      throw Error('Start with the signed orbital order on Juniper or the flight above the ridge');
    if(opt['ridge-stores']&&(!['sign','refit','inspect'].includes(opt['ridge-stores'])||pilot.system!=='Omicron Minor'||pilot.port!=='Toledo'||
       pilot.chapter!==12||!pilot.folioAwake||pilot.mission&&(pilot.mission.index!==12||pilot.mission.step!==0)))
      throw Error('Use --ridge-stores sign|refit|inspect with the active Folio on Juniper before launch');
    if(opt['folio-bench']&&(!['print','tape'].includes(opt['folio-bench'])||pilot.system!=='Omicron Minor'||pilot.port!=='Toledo'||
       pilot.mission?.index!==11||![3,4].includes(pilot.mission.step)||pilot.lairReading&&pilot.lairReading!==opt['folio-bench']))
      throw Error('Use --folio-bench print|tape with a matching save at the valley runway or reader');
    if(opt['trace-glider']&&pilot.juniperLeaf!=='traced'&&
      (pilot.juniperLeaf==='passed'||pilot.mission?.step!==3||!pilot.mission?.colonyWing))
      throw Error('Use the valley-pad checkpoint before giving Kade the page, or resume a pilot who already traced the glider');
    if(opt['juniper-recovery']&&(pilot.system!=='Omicron Minor'||pilot.mission?.index!==11||pilot.mission.step!==2||!pilot.mission.colonyWing))
      throw Error('Start after the crossing with the cell aboard');
    if((opt['plasma-survey']||opt['shell-feeds']||opt['cell-chamber']||opt['cell-escape'])&&(pilot.system!=='Omicron Beta'||pilot.mission?.index!==11||pilot.mission.step!==1))
      throw Error('Start on the plasma deck or on the survey approach');
    if(opt['watch-mess']&&(!['sign','refit','lintel'].includes(opt['watch-mess'])||pilot.port!=='Battleship Night Ferry'||pilot.chapter!==11||pilot.mission&&(pilot.mission.index!==11||pilot.mission.step!==0)))
      throw Error('Start on Night Ferry before the plasma watch and choose sign, refit or lintel');
    if(opt['watch-mess']==='lintel'&&(!pilot.lairDeferred||pilot.ship!==56))
      throw Error('Resume from watch-dealer with the Lintel');
    if(opt['greyfin-letter']&&(!['cap','clock','eyelet'].includes(opt['greyfin-letter'])||pilot.system!=='New York'||pilot.chapter<11||pilot.mission||!['waiting','open'].includes(pilot.greyfinPost)))
      throw Error('Start in Concord with an unanswered letter and choose cap, clock or eyelet');
    if(opt['greyfin-letter']==='eyelet'&&!pilot.eyelet)throw Error('Use a pilot who drew the shoes with Strider at Copper Reach');
    if(opt['carrier-return']&&(pilot.system!=='New York'||pilot.mission?.index!==10||pilot.mission.step!==9||!pilot.iversAboard))
      throw Error('Start after the outbound Frostline crossing');
    if(opt['recovery-report']&&(pilot.port!=='Battleship Night Ferry'||pilot.mission?.index!==10||pilot.mission.step!==10))
      throw Error('Start after landing aboard Night Ferry');
    if(opt['ward-outbound']&&(pilot.system!=='Alaska'||pilot.mission?.index!==10||pilot.mission.step!==8||!pilot.iversAboard))
      throw Error('Start after leaving the prison ward with Ivers');
    if(opt['visitors-ward']&&(pilot.system!=='Alaska'||pilot.port!=='Prison Station Mitchell'||pilot.mission?.index!==10||pilot.mission.step!==7))
      throw Error('Start in the visitors’ ward after Kade docks');
    if(opt['gate-watch']&&(pilot.system!=='New York'||pilot.mission?.index!==10||pilot.mission.step!==5||
      !pilot.mission.expeditionState?.vigilArray?.gateWatch||!['prototypes','codes','open'].includes(pilot.mission.expeditionState.phase)))
      throw Error('Start at first gate contact or while waiting for clearance');
    if(opt['prison-inbound']&&(pilot.system!=='Alaska'||pilot.mission?.index!==10||pilot.mission.step!==6||!pilot.mission.expeditionState?.prisonArrival))
      throw Error('Start on the prison side of the Frostline gate');
    if(opt['frostline-convoy']&&(pilot.system!=='New York'||pilot.mission?.index!==10||pilot.mission.step!==5||
      !pilot.mission.expeditionState?.vigilArray||pilot.mission.expeditionState.phase!=='muster'))
      throw Error('Start after Ward confirms the receiver is down, before the cruisers sail');
    if(opt['inner-fold']&&(pilot.system!=='New York'||pilot.mission?.index!==10||pilot.mission.step!==4||!pilot.vigilSurvey))
      throw Error('Start at Strider’s berth after asking him about the ticket or the missing crew');
    if(opt['receiver-watch']&&(pilot.system!=='New York'||pilot.mission?.index!==10||pilot.mission.step!==5||!pilot.mission.expeditionState?.vigilArray))
      throw Error('Start on the far side of the inner fold');
    if(opt['empty-bunks']&&(pilot.port!=='Buffalo Base'||pilot.mission?.index!==10||pilot.mission.step!==3))
      throw Error('Start at the repair berth while Strider is still on deck');
    if(opt['badlands-watch']&&(pilot.system!=='New York'||pilot.mission?.index!==10||pilot.mission.step!==2||!pilot.mission.expeditionState?.vigilAmbush))
      throw Error('Start after crossing into the Badlands with Kade and Ward');
    if(opt['vigil-launch']&&(pilot.system!=='Texas'||pilot.mission?.index!==10||pilot.mission.step!==1||!pilot.vigilSurvey))
      throw Error('Start on Night Ferry after agreeing to the rescue or in flight with Kade and Ward');
    if(opt['laundry-ticket']&&(pilot.chapter!==10||pilot.port!=='Battleship Night Ferry'||!pilot.ferryCrossed||pilot.mission&&pilot.mission.step!==0))
      throw Error('Start on Night Ferry after the transfer and before accepting the rescue flight');
    if(opt['night-ferry']&&(pilot.system!=='Hamburg'||pilot.mission?.index!==9||![11,12].includes(pilot.mission.step)||!pilot.tidehavenSurvey))
      throw Error('Start in Tidehaven after crossing with Otto or aboard Night Ferry before completing the pressure test');
    if((opt['forge-yard']||opt['forge-lights'])&&(pilot.system!=='Frankfurt'||pilot.mission?.index!==9||pilot.mission.step!==10||!pilot.forgeSurvey||pilot.kesselPlans!=='Rook'))
      throw Error('Start after accepting the copy of the plans at Amber Rest');
    if(opt['print-room']&&(pilot.port!=='Bruchsal Base'||pilot.system!=='Frankfurt'||pilot.mission?.index!==9||pilot.mission.step!==9))
      throw Error('Start after docking at Amber Rest before signing for the plans');
    if(opt['pump-keeper']&&(pilot.port!=='Holstein'||pilot.system!=='Frankfurt'||pilot.mission?.index!==9||pilot.mission.step!==7))
      throw Error('Start after landing on Juniper Rest, before leaving the pump keeper');
    if(opt['amber-rest']&&(pilot.system!=='Frankfurt'||pilot.mission?.index!==9||pilot.mission.step!==8||!pilot.forgeSurvey))
      throw Error('Start with Otto on Juniper Rest or on the flight to the print works');
    if(opt['juniper-ring']&&(pilot.system!=='Frankfurt'||pilot.mission?.index!==9||pilot.mission.step!==6||
       !pilot.mission.expeditionState?.forgeConvoy))
      throw Error('Start in Forge Vale with Marta after the inspection');
    if(opt['tin-kettle']&&(pilot.system!=='New Berlin'||pilot.mission?.index!==9||pilot.mission.step!==5||
       pilot.mission.kesselRevision!==2||!pilot.eisenmarkSurvey))
      throw Error('Start on Eisenmark after speaking with the Vahls or on the inspection flight');
    if(opt.vahls&&(pilot.port!=='New Berlin'||pilot.system!=='New Berlin'||pilot.mission?.index!==9||
       pilot.mission.step!==4||pilot.kesselReading&&pilot.kesselReading!==(opt.vahls==='ask'?'yes':'stop')))
      throw Error('Start at the landing market and keep any answer already given to Emil');
    if(opt['eisenmark-ring']&&(pilot.system!=='New Berlin'||pilot.mission?.index!==9||pilot.mission.step!==3||
       !pilot.mission.expeditionState?.eisenmarkApproach))
      throw Error('Start at the Eisenmark end of the Veil passage before the receiving ring');
    if(opt['veil-fleet']&&(pilot.system!=='Sigma-13'||pilot.mission?.index!==9||pilot.mission.step!==2||
       !pilot.mission.expeditionState?.veilFleet))
      throw Error('Start on the far side of the passage with the Veil strike wing');
    if(opt['veil-departure']&&(pilot.system!=='Chugoku'||pilot.mission?.index!==9||pilot.mission.step!==1||
       pilot.mission.kesselRevision!==2||!pilot.brassSpireSurvey))
      throw Error('Start at Brass Spire with the address or on the flight out to the Veil passage');
    if(opt['folded-address']&&(pilot.system!=='Chugoku'||pilot.port!=='Kyoto Base'||pilot.chapter!==9||
       !pilot.ondaAccount||!pilot.heronSecured||pilot.mission&&(pilot.mission.index!==9||pilot.mission.step!==0)))
      throw Error('Start at Brass Spire after Sumi’s roll call or during the meeting with Hasumi');
    if(opt['cedar-supper']&&(pilot.system!=='Chugoku'||pilot.port!=='Kyoto Base'||pilot.mission?.index!==8||
       pilot.mission.step!==6||pilot.ondaAccount&&pilot.ondaAccount!==opt['cedar-supper']))
      throw Error('Start from the supper at Brass Spire and keep any account already given to Sumi');
    if(opt['cedar-west']&&(pilot.mission?.index!==8||![4,5].includes(pilot.mission.step)||!pilot.archFolio||
       !pilot.mission.expeditionState?.cedarEscort))throw Error('Start with the Folio after the receiving deck launch');
    if(opt['cedar-gallery']&&(pilot.system!=='Tohoku'||pilot.port!=="Takase's Arch"||pilot.mission?.index!==8||
       pilot.mission.step!==3||!pilot.mission.cedarVisit||pilot.cedarTagChoice&&pilot.cedarTagChoice!==opt['cedar-gallery']))
      throw Error('Start at the receiving deck and keep the decision already made at the valve');
    if(opt['cedar-feeds']&&(pilot.system!=='Tohoku'||pilot.mission?.index!==8||pilot.mission.step!==2||
       !['siege','berth'].includes(pilot.mission.expeditionState?.phase)||!pilot.mission.expeditionState.silverFlight||
       pilot.mission.expeditionState.boreLeg!=null))
      throw Error('Start at the upper light or take the open approach from the shield sighting');
    if(opt['cedar-bore']&&(pilot.system!=='Tohoku'||pilot.mission?.index!==8||pilot.mission.step!==2||
       pilot.mission.expeditionState?.phase!=='siege'||!pilot.mission.expeditionState?.silverFlight))
      throw Error('Start from the shield sighting or one of the three service bore lights');
    if(opt['silver-patrol']&&(pilot.system!=='Tohoku'||pilot.mission?.index!==8||pilot.mission.step!==2||
       !pilot.mission.expeditionState?.silverFlight?.joined||!pilot.mission.expeditionState?.silverFlight?.battle))
      throw Error('Start from the ore lift with both flights on station');
    if(opt['silver-lift']&&(pilot.mission?.index!==8||pilot.mission.archRevision!==2||
       !((pilot.mission.step===1&&pilot.system==='Chugoku')||(pilot.mission.step===2&&pilot.system==='Tohoku'))))
      throw Error('Start with the signed Arch flight at Brass Spire or on the way to Silver Spire');
    if(opt['onda-table']&&(pilot.port!=='Kyoto Base'||pilot.system!=='Chugoku'||pilot.chapter!==8||
       !pilot.heronSecured||pilot.mission&&(pilot.mission.index!==8||pilot.mission.step!==0)))
      throw Error('Start at Brass Spire after the crew returns or during Onda’s meeting');
    if(opt['spire-mail']&&(pilot.mission||pilot.system!=='Chugoku'||pilot.port&&pilot.port!=='Kyoto Base'||
       ![pilot.lastPatrolCall,...(pilot.patrolPost||[])].some(note=>note?.system==='Chugoku'&&note.port==='Kyoto Base'&&!note.filed)))
      throw Error('Start from a Brass Spire crew payment or the return to the bar');
    if(opt['coast-mail']&&(pilot.mission||pilot.system!=='Kyushu'||pilot.port&&pilot.port!=='Kyushu'||
       ![pilot.lastPatrolCall,...(pilot.patrolPost||[])].some(note=>note?.system==='Kyushu'&&note.port==='Kyushu'&&!note.filed)))
      throw Error('Start from an Azure Coast crew payment or the return to the ferry bar');
    if(opt['spire-contract']&&(pilot.chapter!==8||!pilot.heronSecured||pilot.system!=='Chugoku'||
       (pilot.mission?!['installation','ships'].includes(pilot.mission.def?.terminalType):pilot.port!=='Kyoto Base')))
      throw Error('Start at Brass Spire after the museum shipment or during a local assignment');
    if(opt['coast-contract']&&(pilot.chapter!==7||!pilot.metHasumi||pilot.system!=='Kyushu'||
       (pilot.mission?!['installation','ships'].includes(pilot.mission.def?.terminalType):!['Kyushu','Tsushima Depot'].includes(pilot.port))))
      throw Error('Start at Azure Coast or Willow Landing after Hasumi or on a local platform or patrol contract');
    if(opt['tide-board']&&(!pilot.metHasumi||pilot.tideBook||pilot.system!=='Kyushu'||
       (pilot.mission?!pilot.mission.def?.tideBoard:pilot.port!=='Kyushu')))
      throw Error('Start on Azure Coast after the ferry bar or during the school ferry survey');
    if(opt['azure-crossing']&&(pilot.chapter!==6||pilot.mission?.index!==6||!pilot.krellShelter||
       ![9,10,11].includes(pilot.mission.step)||pilot.system!==(pilot.mission.step===9?'Tau-23':'Kyushu')))
      throw Error('Use a save after Krell hands over the keys and before meeting Hasumi');
    if(opt['verdant-flight']&&(pilot.chapter!==6||pilot.mission?.index!==6||
       ![5,6,7,8].includes(pilot.mission.step)||pilot.system!==(pilot.mission.step===5?'Tau-29':'Tau-23')||
       pilot.krellQuestion&&pilot.krellQuestion!==opt['verdant-flight']))
      throw Error('Start at Juniper Hollow after the call or continue en route to Krell’s chart room');
    if(opt['cedar-flight']&&(pilot.chapter!==6||pilot.mission?.index!==6||
       ![2,3,4,5].includes(pilot.mission.step)||pilot.system!==(pilot.mission.step===2?'Tau-31':'Tau-29')||
       pilot.krellWire&&pilot.krellWire!==opt['cedar-flight']))
      throw Error('Use a matching Drift-31 or Juniper Hollow pilot before the fleet launch');
    if(opt['drift-gate']&&(pilot.chapter!==6||pilot.system!=='Leeds'||pilot.mission?.index!==6||
       pilot.mission.step!==1||!pilot.mission.expeditionState?.examinerFlight||
       !['firstLane','pit','secondLane','blockade','open'].includes(pilot.mission.expeditionState.phase)))
      throw Error('Use a Greyhaven save between the examiner withdrawal and the Drift gate');
    if(opt['shop-key']&&(pilot.chapter!==6||pilot.system!=='Leeds'||!pilot.quillReturned||
       (pilot.mission?pilot.mission.index!==6||pilot.mission.step>1:pilot.port!=='Leeds')||
       pilot.tobinPromise&&pilot.tobinPromise!==opt['shop-key']))
      throw Error('Use a Greyhaven pilot with Krell’s invitation, in the shop or during departure');
    if(opt['quill-home']&&(pilot.chapter!==5||pilot.system!=='Leeds'||pilot.mission?.index!==5||
       ![6,7].includes(pilot.mission.step)||!pilot.quillAgreed||pilot.quillReturned))
      throw Error('Use a Greyhaven save after crossing the hole, before leaving Tobin’s shop');
    if(opt['long-measure']&&(pilot.chapter!==5||pilot.system!=='Dublin'||pilot.mission?.index!==5||
       pilot.mission.step!==5||!pilot.quillAgreed||!pilot.bellSurvey||!['survey','outer'].includes(pilot.oreApproach)))
      throw Error('Use a Bellwether save after Quill agrees to leave, before crossing the Greyhaven hole');
    if(opt['quill-proof']&&(pilot.chapter!==5||pilot.port!=='Bellwether Mine'||pilot.mission?.index!==5||
       ![4,5].includes(pilot.mission.step)||!pilot.bellSurvey||pilot.quillProof&&(pilot.quillLog?'both':pilot.quillProof)!==opt['quill-proof']||
       opt['quill-proof']!=='print'&&pilot.havenStone?.evidence!=='ticket'||opt['quill-proof']==='both'&&!pilot.lastCar?.matched))
      throw Error('Use a Bellwether landing with the matching proof from Hearth');
    if(opt['bell-approach']&&(pilot.chapter!==5||pilot.system!=='Dublin'||pilot.mission?.index!==5||
       ![3,4].includes(pilot.mission.step)||pilot.port==='Bellwether Mine'||!pilot.bellSurvey||!['survey','outer'].includes(pilot.oreApproach)))
      throw Error('Use the pilot with the copied ore chart before the Bellwether engagement');
    if(opt['hollis-chart']&&(pilot.chapter!==5||pilot.port!=='Battleship Wager'||pilot.mission?.index!==5||
       pilot.mission.step!==2||pilot.mission.wagerRevision<4))
      throw Error('Use the winning pilot at the Wager landing deck');
    if(opt['founders-heat']&&(pilot.chapter!==5||pilot.system!=='Dublin'||pilot.mission?.index!==5||
      pilot.mission.wagerTrack!=='founders'||!pilot.mission.wagerRace||pilot.mission.step!==1))
      throw Error('Start from a signed founders’ circuit entry or a race checkpoint');
    if(opt['hollis-visit']&&(pilot.chapter!==5||pilot.rank<11||!pilot.hollisCalled||
       pilot.hollisQuestion&&pilot.hollisQuestion!==opt['hollis-visit']||
       (pilot.port?pilot.port!=='Battleship Wager'||pilot.mission&&pilot.mission.index!==5:!pilot.wagerCourse||pilot.mission)))
      throw Error('Start on the plotted course or at Hollis’s table with the matching question');
    if(opt['crew-return']&&(pilot.chapter!==5||pilot.mission||pilot.system!=='Leeds'||
       pilot.lastPatrolCall?.port!=='Stokes Mining Station'||pilot.lastPatrolCall.sent==null||
       pilot.port&&pilot.port!=='Stokes Mining Station'))
      throw Error('Start at the paid Cobalt Crossing patrol or its home port');
    // A resumed flight already has a signed callsign, even if the port
    // would now offer a different roster.
    if(opt['crew-patrol']==='nearest'&&pilot.mission?.def?.patrolCrew?.name)
      opt['crew-patrol']=pilot.mission.def.patrolCrew.name;
    if(opt['crew-patrol']&&(pilot.chapter!==5||pilot.system!=='Leeds'||pilot.rank!==10||
       (pilot.mission?pilot.mission.def?.patrolCrew?.name!==opt['crew-patrol']:pilot.port!=='Stokes Mining Station')))
      throw Error('Start with the signed payroll pilot at Cobalt Crossing or their active relief patrol');
    if(opt.payroll&&(!['court','company'].includes(opt.payroll)||pilot.chapter!==5||pilot.rank!==10||
       !pilot.pumpReceipt?.filed||!pilot.pumpReceipt.heard||
       (pilot.mission?pilot.mission.def?.steps?.[0]?.kind!=='boardPrisoner'||pilot.mission.def.steps[0].variant!==2||
          pilot.mission.def.steps[0].issuer!=='Stokes Mining Station':pilot.port!=='Stokes Mining Station'||pilot.shiftSettled)))
      throw Error('Use --payroll court or company on the filed Low Water pilot or the active payroll warrant');
    if(opt['silver-contract']&&(!pilot.pardonGranted||pilot.port||pilot.system!=='Cortez'||
       pilot.mission?.def?.barPatron?.base!=='Curacao'||
       !['min:ships','nel:installation','dev:recover'].includes(pilot.mission.def.barPatron.id+':'+pilot.mission.def.terminalType)))
      throw Error('Use the signed Silver Anchor contract from anchor-contract.mjs');
    if(opt['sable-recovery']&&(!pilot.pardonGranted||pilot.port||pilot.system!=='Galileo'||
       pilot.mission?.def?.barPatron?.base!=='Padua Base'||pilot.mission.def.barPatron.id!=='pad'||
       pilot.mission.def.terminalType!=='recover'||pilot.mission.def.steps?.[0]?.criticalId!==57))
      throw Error('Use the signed Lens Reach recovery pilot from sable-contract.mjs');
    if(opt['low-water']&&(pilot.chapter!==5||pilot.system!=='Leeds'||pilot.rank!==10||
      (pilot.mission?pilot.mission.def?.steps?.[0]?.kind!=='freightRecovery'||pilot.mission.def.steps[0].variant!==2||
        pilot.mission.def.issuer!=='Stokes Mining Station':pilot.port!=='Stokes Mining Station')))
      throw Error('Low Water requires the rank 10 Cobalt Crossing pilot or their active pump recovery');
    if(opt['quay-log']&&(!pilot.port||!pilot.quayBreakfast?.read||pilot.senetPanels!=='delivered'))
      throw Error('Use a docked pilot with the filed breakfast letter and delivered rack');
    if(opt['quay-post']&&(pilot.chapter!==5||pilot.system!=='Leeds'||!pilot.quayBreakfast||pilot.mission||pilot.quayBreakfast.read))
      throw Error('Use the independent Greyhaven pilot with an open breakfast reply');
    if(opt['quay-breakfast']&&(pilot.chapter!==5||pilot.port!=='Leeds'||!pilot.senetSheltered||pilot.mission||pilot.quayBreakfast||pilot.storyWork?.earned))
      throw Error('Start at Greyhaven after sheltering Senet and before choosing breakfast');
    if(opt['tobin-home']&&(pilot.chapter!==4||pilot.system!=='Leeds'||pilot.mission?.source!=='story'||
       ![8,9].includes(pilot.mission.step)||!pilot.mission.wickPassage))
      throw Error('Use a Greyhaven save from the return with Senet');
    if(opt['amber-crossing']&&(pilot.chapter!==4||pilot.system!=='Cambridge'||pilot.mission?.source!=='story'||pilot.mission.step!==7||
       !pilot.mission.expeditionState?.wickReturn))
      throw Error('Use a Scholar’s Reach save from the return with Senet');
    if(opt['wick-escape']&&(pilot.chapter!==4||pilot.system!=='Omega-3'||pilot.mission?.source!=='story'||pilot.mission.step!==6||
       !pilot.mission.wickPrint||!pilot.mission.expeditionState?.wickAssault))
      throw Error('Use the Wick Sound launch deck or a save during the evacuation');
    if(opt['wick-glass']&&(pilot.chapter!==4||pilot.port!=='Wick Sound Survey Station'||!pilot.mission?.wickVisit))
      throw Error('Start from the Wick Sound light table or gallery');
    if(opt['wick-flight']&&(pilot.chapter!==4||pilot.system!=='Omega-3'||pilot.mission?.source!=='story'||pilot.senetPanels!=='aboard'||
       !(pilot.mission.goldenVisit?.briefing||pilot.mission.expeditionState?.escapeCollar||pilot.mission.step===5)))
      throw Error('Start at the Golden Anchor evacuation briefing or on the flight to Wick Sound');
    if(opt['golden-anchor']&&(pilot.chapter!==4||pilot.system!=='Omega-3'||pilot.mission?.source!=='story'||
       ![2,3].includes(pilot.mission.step)||!pilot.mission.universityOffer||!Object.values(pilot.notebook||{}).some(e=>e.id==='voss-docket')))
      throw Error('Start after the Rift crossing or at the Golden Anchor trench');
    if(opt['rift-crossing']&&(pilot.chapter!==4||pilot.system!=='Cambridge'||pilot.mission?.source!=='story'||
       pilot.mission.step!==1||!['paper','pilot'].includes(pilot.vossQuestion)))
      throw Error('Start after the interview with Voss, before the crossing to Rift Three');
    if(opt['four-birthdays']){
      const branch=opt['four-birthdays'],signed=pilot.noonCopy?.delivery;
      if(!['phone','reply','return'].includes(branch)||pilot.chapter!==4||pilot.system!=='Leeds'||!pilot.noonCopy?.mail?.early||
         (branch==='return'?signed?.choice!=='reply'||signed.returned||pilot.mission:signed||pilot.mission&&!pilot.mission.def?.birthdays))
        throw Error('Start with the forwarding list or sealed cards. For return, start with Pip’s reply.');
    }
    if(opt['office-log']&&(!pilot.noonCopy?.mail||pilot.port||pilot.mission))
      throw Error('Use the free flight checkpoint after completing Dead letters');
    if(opt['voss-visit']&&(pilot.chapter!==4||pilot.rank<9||
       (pilot.mission?!pilot.mission.universityAtTable:!pilot.quillCourse&&pilot.port!=='Cambridge')))
      throw Error('Start with Kade’s university route, at Scholar’s Reach or at the interview table');
    if(opt['dead-letters']&&(pilot.chapter!==4||pilot.system!=='Leeds'||!pilot.noonCopy||pilot.noonCopy.mail||
       (pilot.mission?!pilot.mission.def?.patrolCall?.mail:pilot.port!=='Leeds')))
      throw Error('Start at Greyhaven after the noon survey or during Dead letters');
    if(opt['noon-copy']&&(pilot.chapter!==4||pilot.system!=='Leeds'||!pilot.tobinGift||pilot.noonCopy||
       (pilot.mission?!pilot.mission.def?.noonCopies:pilot.port!=='Leeds')))
      throw Error('Start with a pilot at Greyhaven after Tobin, or during the noon survey');
    if(opt['greyhaven-home']&&(pilot.chapter!==3||pilot.system!=='Leeds'||pilot.mission?.source!=='story'||
       pilot.mission.step!==7||!pilot.mission.greyhavenArrival||pilot.tobinReply&&pilot.tobinReply!==opt['greyhaven-home']))
      throw Error('Start after the Greyhaven crossing or at the matching visit to Tobin');
    if(opt['lantern-sortie']&&(pilot.chapter!==3||pilot.system!=='Magellan'||pilot.mission?.source!=='story'||
       pilot.mission.step!==6||!pilot.mission.lanternDeparture||(pilot.port?pilot.port!=='Mactan Base':!pilot.mission.outlaw?.raid)))
      throw Error('Start with a pilot leaving the Lantern repair press or already on the sortie');
    if(opt['lantern-refit']&&(pilot.chapter!==3||pilot.system!=='Magellan'||pilot.port!=='Mactan Base'||
       pilot.mission?.source!=='story'||![5,6].includes(pilot.mission.step)||!pilot.beckfordDestroyed||
       (pilot.lanternInquiry||pilot.mission.step===6)&&pilot.lanternInquiry?.route!==opt['lantern-refit']))
      throw Error('Use a Lantern Anchor arrival or matching enquiry after Beckford');
    if(opt['wayfarer-rescue']&&(pilot.chapter!==3||pilot.system!=='Magellan'||pilot.port||
       pilot.mission?.source!=='story'||!pilot.mission.outlaw?.ice))
      throw Error('Start in Wayfarer after the survey gate or on approach to Lantern Anchor');
    if(opt['beckford-flight']&&(pilot.chapter!==3||pilot.system!=='New York'||pilot.port||
       pilot.mission?.source!=='story'||!pilot.mission.outlaw?.collector))
      throw Error('Start in flight at the Beckford lower collar or during the escape to Wayfarer');
    if(opt['beckford-exam']&&(pilot.chapter!==3||pilot.port!=='Beckford Research Station'||pilot.mission?.step!==2))
      throw Error('Use a checkpoint at the Beckford optical bench');
    if(opt['hearth-escape']&&(pilot.chapter!==3||pilot.system!=='New York'||!pilot.havenStone||
       pilot.mission?.source!=='story'||pilot.mission.step!==1||opt['hearth-escape']==='boats'&&!pilot.paleWatch?.receiver))
      throw Error('Use the escape from Hearth after collecting the stone. For boats, tune Jori’s receiver first.');
    if(opt['pale-patrol']&&(pilot.chapter!==3||pilot.rank!==6||pilot.system!=='California'||
        (pilot.mission?pilot.mission.def?.kind!=='Combat patrol':pilot.port!=='Willard Research Station')))
      throw Error('Start at Pale Reach at rank six or resume the local combat patrol');
    if(opt['pale-work']&&(pilot.chapter!==3||pilot.rank!==6||pilot.system!=='California'||
        (pilot.mission?pilot.mission.def?.kind!=='Survey':pilot.port!=='Willard Research Station')))
      throw Error('Start at Pale Reach at rank six or resume the local clock survey');
    if(opt['pale-search']&&(!pilot.paleWatch||pilot.paleWatch.rescue||pilot.chapter!==3||
        (pilot.mission?!pilot.mission.def?.paleSearch:pilot.port!=='Willard Research Station')))
      throw Error('Start at Pale Reach after the report or resume A borrowed suit');
    saveJson = JSON.stringify(pilot);
  }
  if(opt['send-forecast']&&!opt['weather-run'])throw Error('Use --weather-run with --send-forecast');
  if(opt['hearth-ledger']&&!saveJson)throw Error('Use --from with --hearth-ledger');
  if(opt['hearth-witness']&&!saveJson)throw Error('Use --from with --hearth-witness');
  if(opt['bell-visit']&&(!saveJson||!['channel','berth','hoist','chart'].includes(opt['bell-visit'])))throw Error('Use --from with --bell-visit channel, berth, hoist or chart');
  if((opt['inspection-slip']||opt['spire-arrival']||opt['heron-escort']||opt['quiet-landing'])&&!saveJson)throw Error('Use --from for Quiet Landing');
  if((opt['slate-arrival']||opt['night-watch']||opt['serpent-flight'])&&!saveJson)throw Error('Use --from for Slate Landing');
  if(opt['silver-refit']&&!saveJson)throw Error('Use --from with --silver-refit');
  if((opt['pump-keeper']||opt['amber-rest'])&&!saveJson)throw Error('Use --from for the pump keeper or Amber Rest');
  if((opt['ridge-stores']||opt['ridge-defense']||opt['last-lighter']||opt['lighter-escort']||opt['four-flights']||opt['home-gate']||opt['outer-wall']||opt['choir-city']||opt['after-watch'])&&!saveJson)throw Error('Use --from for the Juniper requisition');
  if(opt['trace-glider']&&!opt['folio-bench'])throw Error('Use --trace-glider with --folio-bench');
  if(opt['crew-reading']&&!opt['folio-bench'])throw Error('Use --crew-reading with --folio-bench');
  if(opt['print-room']&&!saveJson)throw Error('Use --from with --print-room');
  if(opt['night-ferry']&&!saveJson)throw Error('Use --from with --night-ferry');
  if((opt['inner-fold']||opt['receiver-watch']||opt['frostline-convoy']||opt['gate-watch']||opt['prison-inbound']||opt['visitors-ward']||opt['ward-outbound']||opt['carrier-return']||opt['recovery-report']||opt['greyfin-letter']||opt['watch-mess']||opt['plasma-survey']||opt['shell-feeds']||opt['cell-chamber']||opt['cell-escape']||opt['juniper-recovery']||opt['folio-bench'])&&!saveJson)throw Error('Use --from for the lower Badlands');
  if(opt['vigil-launch']&&!saveJson)throw Error('Use --from with --vigil-launch');
  if(opt['badlands-watch']&&!saveJson)throw Error('Use --from with --badlands-watch');
  if(opt['empty-bunks']&&(!saveJson||!['ticket','aunt'].includes(opt['empty-bunks'])))throw Error('Use --from and --empty-bunks ticket|aunt');
  if(opt['laundry-ticket']&&(!saveJson||!['sign','refit'].includes(opt['laundry-ticket'])))throw Error('Use --from and --laundry-ticket sign|refit');
  if(opt['carry-key']&&!opt['night-ferry'])throw Error('Use --carry-key with --night-ferry');
  if((opt['forge-lights']||opt['forge-yard'])&&!saveJson)throw Error('Use --from for the yard flight');
  if(opt['juniper-ring']&&!saveJson)throw Error('Use --from with --juniper-ring');
  if(opt['tin-kettle']&&!saveJson)throw Error('Use --from with --tin-kettle');
  if(opt.vahls&&!saveJson)throw Error('Use --from with --vahls');
  if(opt['eisenmark-ring']&&!saveJson)throw Error('Use --from with --eisenmark-ring');
  if(opt['veil-fleet']&&!saveJson)throw Error('Use --from with --veil-fleet');
  if(opt['veil-departure']&&!saveJson)throw Error('Use --from with --veil-departure');
  if(opt['folded-address']&&!saveJson)throw Error('Use --from with --folded-address');
  if(opt['cedar-supper']&&!saveJson)throw Error('Use --from with --cedar-supper');
  if(opt['cedar-west']&&!saveJson)throw Error('Use --from with --cedar-west');
  if(opt['cedar-gallery']&&!saveJson)throw Error('Use --from with --cedar-gallery');
  if(opt['cedar-feeds']&&!saveJson)throw Error('Use --from with --cedar-feeds');
  if(opt['cedar-bore']&&!saveJson)throw Error('Use --from with --cedar-bore');
  if(opt['silver-patrol']&&!saveJson)throw Error('Use --from with --silver-patrol');
  if(opt['silver-lift']&&!saveJson)throw Error('Use --from with --silver-lift');
  if(opt['onda-table']&&!saveJson)throw Error('Use --from with --onda-table');
  if(opt['spire-mail']&&!saveJson)throw Error('Use --from with --spire-mail');
  if(opt['coast-mail']&&!saveJson)throw Error('Use --from with --coast-mail');
  if(opt['spire-contract']&&!saveJson)throw Error('Use --from with --spire-contract');
  if(opt['coast-contract']&&!saveJson)throw Error('Use --from with --coast-contract');
  if(opt['tide-board']&&(!saveJson||!['kade','boat'].includes(opt['tide-board'])))throw Error('Use --from with --tide-board kade or boat');
  if(opt['azure-crossing']&&!saveJson)throw Error('Use --from with --azure-crossing');
  if(opt['verdant-flight']&&(!saveJson||!['names','debt'].includes(opt['verdant-flight'])))throw Error('Use --from with --verdant-flight names or debt');
  if(opt['through-breach']&&!opt['verdant-flight'])throw Error('Use --through-breach with --verdant-flight');
  if(opt['cedar-flight']&&(!saveJson||!['brass','ink'].includes(opt['cedar-flight'])))throw Error('Use --from with --cedar-flight brass or ink');
  if(opt['drift-gate']&&!saveJson)throw Error('Use --from with --drift-gate');
  if(opt['shop-key']&&!saveJson)throw Error('Use --from with --shop-key');
  if(opt['quill-home']&&!saveJson)throw Error('Use --from with --quill-home');
  if(opt['long-measure']&&!saveJson)throw Error('Use --from with --long-measure');
  if(opt['quill-proof']&&!saveJson)throw Error('Use --from with --quill-proof');
  if(opt['bell-approach']&&!saveJson)throw Error('Use --from with --bell-approach');
  if(opt['hollis-chart']&&!saveJson)throw Error('Use --from with --hollis-chart');
  if(opt['founders-heat']&&!saveJson)throw Error('Use --from with --founders-heat');
  if(opt['hollis-visit']&&!saveJson)throw Error('Use --from with --hollis-visit');
  if(opt['crew-return']&&!saveJson)throw Error('Use --from with --crew-return');
  if(opt['crew-patrol']&&!saveJson)throw Error('Use --from with --crew-patrol');
  if(opt.payroll&&!saveJson)throw Error('Use --from with --payroll');
  if(opt['silver-contract']&&!saveJson)throw Error('Use --from with --silver-contract');
  if(opt['sable-recovery']&&!saveJson)throw Error('Use --from with --sable-recovery');
  if(opt['low-water']&&!saveJson)throw Error('Use --from with --low-water');
  if(opt['quay-log']&&!saveJson)throw Error('Use --from with --quay-log');
  if(opt['quay-post']&&!saveJson)throw Error('Use --from with --quay-post');
  if(opt['quay-breakfast']&&!saveJson)throw Error('Use --from with --quay-breakfast');
  if(opt['tobin-home']&&!saveJson)throw Error('Use --from with --tobin-home');
  if(opt['amber-crossing']&&!saveJson)throw Error('Use --from with --amber-crossing');
  if(opt['wick-escape']&&!saveJson)throw Error('Use --from with --wick-escape');
  if(opt['wick-glass']&&!saveJson)throw Error('Use --from with --wick-glass');
  if(opt['wick-flight']&&!saveJson)throw Error('Use --from with --wick-flight');
  if(opt['golden-anchor']&&!saveJson)throw Error('Use --from with --golden-anchor');
  if(opt['rift-crossing']&&!saveJson)throw Error('Use --from with --rift-crossing');
  if(opt['four-birthdays']&&!saveJson)throw Error('Use --from with --four-birthdays');
  if(opt['office-log']&&!saveJson)throw Error('Use --from with --office-log');
  if(opt['voss-visit']&&!saveJson)throw Error('Use --from with --voss-visit');
  if(opt['dead-letters']&&!saveJson)throw Error('Use --from with --dead-letters');
  if(opt['noon-copy']&&!saveJson)throw Error('Use --from with --noon-copy');
  if(opt['greyhaven-home']&&!saveJson)throw Error('Use --from with --greyhaven-home');
  if(opt['lantern-sortie']&&!saveJson)throw Error('Use --from with --lantern-sortie');
  if(opt['lantern-refit']&&!saveJson)throw Error('Use --from with --lantern-refit');
  if(opt['wayfarer-rescue']&&!saveJson)throw Error('Use --from with --wayfarer-rescue');
  if(opt['beckford-flight']&&!saveJson)throw Error('Use --from with --beckford-flight');
  if(opt['beckford-exam']&&!saveJson)throw Error('Use --from with --beckford-exam');
  if(opt['hearth-escape']&&!saveJson)throw Error('Use --from with --hearth-escape');
  if(opt['pale-patrol']&&!saveJson)throw Error('Use --from with --pale-patrol');
  if(opt['pale-work']&&!saveJson)throw Error('Use --from with --pale-work');
  if(opt['pale-search']&&!saveJson)throw Error('Use --from with --pale-search');
  if(opt['pale-relief']&&!saveJson)throw Error('Use --from with --pale-relief');
  if(opt['weather-run']&&!saveJson)throw Error('Use --from with --weather-run');
  const storyRows = [];
  const writeStoryLog = () => fs.writeFileSync(path.join(opt.out, 'story-log.tsv'), storyRows.map(([at, kind, text, extra]) => [((at - storyRows[0][0]) / 1000).toFixed(1), kind, text, extra].join('\t')).join('\n') + '\n');
  const game = await openGame(gpu, url, saveJson);
  if(opt['cpu-profile']){
    await game.cdp.send('Profiler.enable');
    await game.cdp.send('Profiler.setSamplingInterval',{interval:2000});
    await game.cdp.send('Profiler.start');
  }
  const rendererName = await game.read('gpu');
  const displayClips = await game.read('displayClips');
  say('1-minute load average', os.loadavg()[0].toFixed(1), 'on', os.cpus().length, 'cores');
  say('Chrome up · gpu flags', gpu, '· renderer', rendererName, '· viewport', W + 'x' + H, opt.from ? '· restored ' + opt.from : '· new pilot');
  const ledger = new Ledger({ out: opt.out, say, meta: { slot: opt.slot, started: new Date(started).toISOString(), viewport: W + 'x' + H, gpuFlags: gpu, renderer: rendererName, gpuProbe: probe, from: opt.from || null, skipScenes: opt['skip-scenes'], chapters: opt.chapters, argv: process.argv.slice(2) }, problems: game.problems });
  const { input } = game;
  const ctx = { opt, W, H, say, input, ledger, state: {} };
  const maxMs = Number(opt['max-minutes']) * 60000, stallMs = Number(opt['stall-minutes']) * 60000;
  let exitCode = 0, stopReason = '', shotQueue = Promise.resolve(), lastStatus = 0, prev = null, checkpointed = new Set(), lastStepKey = null;
  const frames = [];
  const shot = (label, s) => {
    const file = ledger.shotPath(label, s);
    const note = s ? 'Chapter '+s.chapter+' · '+ledger.clock(s)+' s · '+s.mode : '';
    shotQueue = shotQueue.then(async () => {
      await game.screenshot(file);
      frames.push({file,label:label.replaceAll('-', ' '),note});
    }).catch(error => say('screenshot failed', label, error.message));
    return shotQueue;
  };
  ctx.shot = shot;
  const checkpoint = async (name,snapshot) => {
    const raw = snapshot??await game.read('slot'); if (!raw) return null;
    const file = path.join(opt.out, 'checkpoints', name + '.json'); fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify({ format: 'rook-meridian-pilot-3', pilot: JSON.parse(raw) })); say('checkpoint', file); return file;
  };
  const progress = { at: Date.now(), signature: '', bestDistance: Infinity, hostileHealth: Infinity, seenCaptions: new Set() };
  let stopping = false, reloaded = null;
  const heard = new Set();
  let plateSeen='',plateGone=null;
  process.on('SIGINT', () => { stopping = true; stopReason = 'SIGINT'; });
  process.on('SIGTERM', () => { stopping = true; stopReason = 'SIGTERM'; });

  while (true) {
    const tickStart = Date.now();
    const s = await game.observe();
    s.wall = Date.now();
    if(s.dialogue&&s.audio&&!s.audio.expectedClip){
      s.audio.expectedClip=displayClips[s.dialogue.speaker+'\n'+s.dialogue.line]||null;
    }
    // A cinematic belongs to the chapter it is titled with (the outro plays after the chapter counter has moved on).
    const chapter = s.mode === 'cine' && s.cine && s.cine.number ? s.cine.number : (s.m && s.m.source === 'story' ? s.m.index : s.p ? s.p.chapter : 0) + 1;
    s.chapter = chapter;
    // Frame rate and game speed between ticks.
    if (prev) { const dt = (s.now - prev.now) / 1000; if (dt > 0) { s.fps = (s.frames - prev.frames) / dt; s.simRate = (s.gameClock - prev.gameClock) / dt; s.dt = dt; } }
    ledger.observe(s, prev);
    if (opt['story-log']) { const rows = await game.read('story').catch(() => []); storyRows.push(...rows); if (rows.length) writeStoryLog(); if (rows.some(row => row[1] === 'caption' && row[2])) await shot('caption', s); }
    if(s.dom?.h1==='Flight display unavailable'){
      await shot('display-error',s);throw Error(s.dom.text);
    }
    // Chapter boundaries: checkpoint, and stop when the requested range is done.
    if (s.p && !checkpointed.has(chapter)) {
      const file = await checkpoint('chapter-' + String(chapter).padStart(2, '0') + '-start');
      if (file) { checkpointed.add(chapter); ledger.event(s, 'chapter-start', 'Chapter ' + chapter + ' checkpoint ' + path.basename(file) + ' · 1-minute load ' + ledger.load('chapter ' + chapter + ' start')); shot('chapter-' + chapter + '-start', s); }
    }
    const stepKey = s.m?.source==='job' ? 'job:'+s.m.title+':'+s.m.step : s.m ? s.m.index + ':' + s.m.step : 'none';
    if (stepKey !== lastStepKey) {
      if (lastStepKey !== null) { shot('step-change', s); if (opt['checkpoint-every-step'] && s.m) await checkpoint('chapter-' + String(chapter).padStart(2, '0') + (s.m.source==='job'?'-job-'+(s.p.contracts||0):'') + '-step-' + String(s.m.step).padStart(2, '0')); }
      say('STEP', stepKey, s.m ? s.m.kind + ' · ' + s.m.text : '(no mission)', '· mode', s.mode); lastStepKey = stepKey; ctx.state.stepSince = Date.now();
    }
    if(opt['checkpoint-every-step']&&chapter===2&&s.m?.source==='story'&&['relief','defend'].includes(s.m.customs)){
      // Keep the first earned approach even if the player later has to retry.
      const name='chapter-02-'+s.m.customs;
      if(!checkpointed.has(name)&&await checkpoint(name))checkpointed.add(name);
    }
    if(opt['until-reach-clear']&&chapter===2&&s.m?.source==='story'&&s.m?.kind==='hunt'&&s.mode==='flight'){
      stopReason='Verdant Reach clear · freighter beacon received';await shot('reach-clear',s);break;
    }
    if(opt['until-ashby-watch']&&chapter===2&&s.m?.source==='story'&&s.m?.customs==='post'&&s.mode==='flight'){
      stopReason='Arrived at the Red Mesa watch';await shot('watch',s);break;
    }
    if (opt['weather-run'] && s.mode==='station' && s.p?.report && s.p.invited && s.p.rank>=3 && !s.m) {
      if(opt['send-forecast']&&(!s.p.post?.early||!s.p.post.arrived)){stopReason='Early forecast or Night Sort arrival missing';exitCode=2;break}
      stopReason='Weather archive delivered · Ashby invitation earned · '+s.p.letter;
      await shot('weather-receipt',s);break;
    }
    if(opt['bell-visit']&&s.mode==='station'&&ctx.state.personalSlot!=null&&s.p.personalCalls?.includes(ctx.state.personalSlot)){
      await checkpoint('visit-'+opt['bell-visit']);await shot('visit-'+opt['bell-visit'],s);
      stopReason='Personal call · '+opt['bell-visit'];break;
    }
    if(opt['silver-refit']&&s.mode==='station'&&s.p.hullName==='Lintel'){
      await checkpoint('lintel');await shot('lintel',s);
      stopReason='Brass Spire · Lintel registered · '+s.p.credits+' cr left';break;
    }
    if(opt['empty-bunks']&&s.mode==='station'&&s.p.port==='Buffalo Base'){
      const key=s.m?.step===4?'short-passage':s.p.bunks?'bunks-'+s.p.bunks:null;
      if(key&&!checkpointed.has(key)){
        checkpointed.add(key);await shot(key,s);await checkpoint(key);
      }
      if(key==='short-passage'){stopReason='Badlands · Strider is sailing';break}
    }
    if(opt['badlands-watch']){
      const a=s.p?.dispatchWing;
      const key=s.mode==='station'&&s.m?.step===3?'repair-berth':
        s.mode==='flight'&&a?'badlands-'+(a.waiting?'hold':a.phase):null;
      if(key&&!checkpointed.has(key)){
        say(key,a?.ships,a?.heard);checkpointed.add(key);await shot(key,s);await checkpoint(key);
      }
      if(key==='repair-berth'){stopReason='Badlands · at the repair berth';break}
    }
    if((opt['shell-feeds']||opt['cell-chamber']||opt['cell-escape'])&&s.mode==='station'&&s.p?.port==='Battleship Night Ferry'){
      await shot('aperture-lost',s);await checkpoint('aperture-lost');
      stopReason='Plasma watch · aperture lost';break;
    }
    if(opt['after-watch']&&s.mode==='station'){
      const a=s.p?.reunion,done=s.p?.chapter===13&&!s.m;
      const key=done?'after-watch-'+opt['after-watch']:a?.line&&s.dom.tab==='evac'?'bar-'+a.line:null;
      if(key&&!checkpointed.has(key)){
        say(key,a);checkpointed.add(key);await shot(key,s);await checkpoint(key);
      }
      if(done){
        if(!a?.pardoned||!a.star||!a.roll||a.choice!==(opt['after-watch']==='keep'))throw Error('Incomplete arrivals record on Hearth');
        stopReason='Hearth · after the watch · '+opt['after-watch'];break;
      }
    }
    if(opt['choir-city']){
      const a=s.p?.city,home=s.mode==='station'&&s.p?.port==='Manhattan'&&s.m?.index===12&&s.m.step===8;
      const signal=a?.phase==='portalFilm'?'film-'+Math.floor(a.age/10):a?.phase==='feeds'?'supply-'+a.supplies:
        a?.opened?'open':a?.near?'near':a?.split?'split':a?.bearing?'bearing':'inlet';
      const key=home?'hearth-return':s.mode==='flight'&&a?'city-'+signal:null;
      if(key&&!checkpointed.has(key)){
        say(key,a?.supplies,a?.heard?.at(-1));checkpointed.add(key);await shot(key,s);await checkpoint(key);
      }
      if(home){stopReason='Hearth · the return bulletin';break}
    }
    if(opt['outer-wall']&&s.mode==='flight'&&!s.f.sequence&&!s.f.transit&&!s.f.warp){
      const a=s.p.wall,through=s.p.system==='Omicron Major'&&s.m?.index===12&&s.m.step===7;
      const key=through?'inside-sphere':a?'wall-'+(a.lock?'lock':a.cut?'clear':a.marked?'feed-'+a.feeds:a.course?'course':a.moon?'moon':'entry'):null;
      if(key&&!checkpointed.has(key)){
        say(key,a?.heard);checkpointed.add(key);await shot(key,s);await checkpoint(key);
      }
      if(through){stopReason='Alpha · through the outer lock';break}
    }
    if(opt['home-gate']&&s.mode==='flight'&&!s.f.sequence&&!s.f.transit&&!s.f.warp){
      const a=s.p.sortie,through=s.p.system==='Omicron Major'&&s.m?.index===12&&s.m.step===6;
      if(a?.cover){
        const sample='cover-'+a.cover.t;
        if(!checkpointed.has(sample)){checkpointed.add(sample);say('gate cover',JSON.stringify(a.cover))}
      }
      const key=through?'outside-sphere':a?'sortie-'+(a.phase==='guard'&&a.marked?'marked':a.phase==='approach'&&a.seen?'sight':a.phase):null;
      if(key&&!checkpointed.has(key)){
        say(key,a?.heard);checkpointed.add(key);await shot(key,s);await checkpoint(key);
      }
      if(through){stopReason='Alpha · beyond the home gate';break}
    }
    if(opt['four-flights']&&s.mode==='station'){
      const a=s.p?.flightDeck,ready=s.m?.step===5&&s.m.index===12;
      const key=ready?'gate-ready':a&&s.dom.tab==='evac'?'briefing-'+a.line:null;
      if(key&&!checkpointed.has(key)){
        say(key,a?.recordings);checkpointed.add(key);await shot(key,s);await checkpoint(key);
      }
      if(ready){stopReason='Night Ferry · four flights briefed';break}
    }
    if(opt['lighter-escort']){
      const a=s.p?.lift,down=s.mode==='station'&&s.m?.step===4;
      const key=down?'four-flights':a&&s.mode==='flight'&&!s.f.sequence?'lift-'+(a.phase==='berth'?'berth':a.docked?'aboard':a.arrival?'stern':a.relief?'relief':a.phase):null;
      if(key&&!checkpointed.has(key)){
        say(key,a?.heard);checkpointed.add(key);await shot(key,s);await checkpoint(key);
      }
      if(down){stopReason='Night Ferry · lighter and escort aboard';break}
    }
    if(opt['last-lighter']&&s.mode==='station'&&s.p?.ridge){
      const a=s.p.ridge,b=s.p.bench,ready=s.m?.step===3&&s.m.index===12;
      const key=ready?'lift-ready':s.dom.tab==='evac'&&a.line?'apron-'+a.line:null;
      if(key&&!checkpointed.has(key)){
        say(key,b.custody,b.leaf,a.register);checkpointed.add(key);await shot(key,s);await checkpoint(key);
      }
      if(ready){
        if(!a.mounted||b.custody!=='Rook'||b.leaf&&!a.register)throw Error('Check the core latch and school register');
        if(a.input&&a.coupled==null)throw Error('Core mounted without a governor record');
        stopReason='Juniper Beacon · Quill has the helm';break;
      }
    }
    if(opt['ridge-defense']){
      const a=s.p?.defense,down=s.mode==='station'&&s.m?.step===2;
      const key=down?'last-lighter':a&&s.mode==='flight'&&!s.f.sequence?'defense-'+a.phase:null;
      if(key&&!checkpointed.has(key)){
        say(key,a?.waves,a?.heard);checkpointed.add(key);await shot(key,s);await checkpoint(key);
      }
      if(down){stopReason='Juniper Beacon · back on the evacuation apron';break}
    }
    if(opt['ridge-stores']&&s.mode==='station'&&s.p?.ridge){
      const a=s.p.ridge,ready=s.m?.step===1&&s.m.index===12;
      const key=ready?'ridge-ready':s.dom.tab==='evac'&&a.line?'ridge-'+a.line:
        s.dom.tab==='ships'?'ridge-dealer':s.dom.tab==='outfit'?'ridge-service':null;
      if(key&&!checkpointed.has(key)){
        say(key,s.p.bench?.reading,s.p.credits,a.projector,s.p.bats,s.p.bots,s.p.missiles,a.cm);
        checkpointed.add(key);await shot(key,s);await checkpoint(key);
      }
      if(opt['ridge-stores']==='inspect'&&key==='ridge-pin'){
        if(a.fix!==(s.p.bench.reading==='tape'?'echo':'lamp'))throw Error('The wrong registration mark lit up');
        stopReason='Juniper Beacon · registered the return path';break;
      }
      if(ready){stopReason='Juniper Beacon · defend the ridge';break}
    }
    if(opt['folio-bench']&&s.mode==='station'){
      const b=s.p?.bench;
      const mark=b?.line==='leaf'?b.leaf:b?.line==='negative'?b.turn:b?.line==='recorder'?b.cue:null;
      const key=b?.awake?'folio-awake':s.dom.tab==='lair'&&b?.line?'folio-'+b.line+(mark!=null?'-'+mark:''):b?.room==='lab'&&s.dom.tab==='concourse'?'lab-door':null;
      if(key&&!checkpointed.has(key)){
        say(key,b.custody,b.reading);checkpointed.add(key);await shot(key,s);await checkpoint(key);
      }
      if(b?.awake){
        if(b.reading!==opt['folio-bench']||b.custody!=='Senet'||opt['trace-glider']&&b.leaf!=='traced')throw Error('Check the cell and the reading after the laboratory');
        if(b.study?.source!==b.reading||b.study.guided!==!!opt['crew-reading'])throw Error('The laboratory lost who read the evidence');
        stopReason='Juniper Beacon · the Folio is awake';break;
      }
    }
    if(opt['juniper-recovery']){
      const a=s.p?.juniper,down=s.mode==='station'&&s.p?.port==='Toledo';
      const key=down?'valley-pad':a&&s.mode==='flight'&&!s.f.sequence?'juniper-'+a.phase+(a.phase==='fight'||a.phase==='relief'?'-'+Math.floor(a.lost/5):''):null;
      if(key&&!checkpointed.has(key)){
        say(key,a?.lost,a?.heard);checkpointed.add(key);await shot(key,s);await checkpoint(key);
      }
      if(down){stopReason='Juniper Beacon · cell on the pad';break}
    }
    if(opt['cell-escape']&&s.mode==='flight'&&!s.f?.sequence&&!s.f?.transit&&!s.f?.warp){
      const a=s.p?.plasma,key=s.p?.system==='Omicron Minor'?'cell-home':a&&!a.lock?'escape-'+a.phase:null;
      if(key&&!checkpointed.has(key)){
        say(key,a?.left);checkpointed.add(key);await shot(key,s);await checkpoint(key);
      }
      if(key==='cell-home'){stopReason='Plasma watch · through the recovery aperture';break}
    }
    if(opt['cell-chamber']&&s.mode==='flight'&&s.p?.plasma&&!s.f?.sequence){
      const a=s.p.plasma,key='cell-'+(a.lock?'lock-'+a.phase:s.towing?'tow':a.phase);
      if(!checkpointed.has(key)){
        say(key,a.left);checkpointed.add(key);await shot(key,s);
        if(!a.lock)await checkpoint(key);
      }
      if(!a.lock&&['keel','open'].includes(a.phase)){stopReason='Plasma watch · cell aboard and clear of the lower lock';break}
    }
    if(opt['shell-feeds']&&s.mode==='flight'&&s.p?.plasma&&!s.f?.sequence){
      const a=s.p.plasma,key=a.phase==='feeds'?'shell-'+a.feeds:'shell-'+a.phase;
      if(!checkpointed.has(key)){
        say(key,a.left,a.heard);checkpointed.add(key);await shot(key,s);await checkpoint(key);
      }
      if(key==='shell-climb'){stopReason='Plasma watch · northern vent';break}
    }
    if(opt['plasma-survey']&&s.mode==='flight'&&s.p?.plasma&&!s.f?.sequence){
      const a=s.p.plasma;
      const key='survey-'+(a.phase==='feeds'?'feeds':a.contact?'contact':a.fold?'fold':a.phase);
      if(!checkpointed.has(key)){
        say(key,a.left,a.heard);checkpointed.add(key);await shot(key,s);await checkpoint(key);
      }
      if(key==='survey-feeds'){stopReason='Plasma watch · upper feeds exposed';break}
    }
    if(opt['watch-mess']&&s.mode==='station'){
      const key=s.p?.system==='Omicron Beta'&&s.m?.step===1?'plasma-deck':
        s.dom.tab==='outfit'?'watch-dealer':s.dom.tab==='lair'&&s.p?.messLine?'watch-'+s.p.messLine:null;
      if(key&&!checkpointed.has(key)){
        checkpointed.add(key);await shot(key,s);await checkpoint(key);
      }
      if(key==='plasma-deck'||key==='watch-dealer'&&opt['watch-mess']!=='lintel'){
        stopReason=key==='plasma-deck'?'Night Ferry · ready in the plasma cloud':'Night Ferry · dealer before signing';break;
      }
    }
    if(opt['greyfin-letter']&&s.p?.greyfinPost){
      const key=s.mode==='station'&&s.p.port==='Manhattan'?'letter-'+s.p.greyfinPost:
        s.mode==='flight'&&s.f?.localCourse?'letter-course':null;
      if(key&&!checkpointed.has(key)){
        checkpointed.add(key);await shot(key,s);await checkpoint(key);
      }
      if(key==='letter-'+opt['greyfin-letter']){stopReason='Hearth · page sent to Strider’s daughter';break}
    }
    if(opt['recovery-report']&&s.mode==='station'){
      const key=s.p?.chapter===11?'recovery-complete':s.p?.reportLine&&s.dom.tab==='president'?'report-'+s.p.reportLine:null;
      if(key&&!checkpointed.has(key)){
        checkpointed.add(key);await shot(key,s);await checkpoint(key);
      }
      if(key==='recovery-complete'){stopReason='Night Ferry · report delivered';break}
    }
    if(opt['carrier-return']){
      const a=s.p?.dispatchWing;
      const key=s.mode==='station'&&s.m?.step===10?'recovery-deck':
        s.mode==='flight'&&a&&!s.f?.transit&&!s.f?.sequence?'return-'+a.phase:null;
      if(key&&!checkpointed.has(key)){
        say(key,a?.ships,a?.heard);checkpointed.add(key);await shot(key,s);await checkpoint(key);
      }
      if(key==='recovery-deck'){stopReason='Night Ferry · recovery deck';break}
    }
    if(opt['ward-outbound']&&s.mode==='flight'&&s.p.dispatchWing&&!s.f?.transit&&!s.f?.sequence){
      const a=s.p.dispatchWing,key=s.m?.step===9?'return-crossing':'outbound-'+a.phase;
      if(!checkpointed.has(key)){
        say(key,a.ships,a.heard);checkpointed.add(key);await shot(key,s);await checkpoint(key);
      }
      if(key==='return-crossing'){stopReason='Frostline · returning to the carrier';break}
    }
    if(opt['visitors-ward']&&s.mode==='station'){
      const key=s.m?.step===8?'ward-departure':s.dom.tab==='president'&&s.p.wardLine?'ward-'+s.p.wardLine:null;
      if(key&&!checkpointed.has(key)){
        checkpointed.add(key);await shot(key,s);await checkpoint(key);
        if(key==='ward-curtain'&&checkpointed.has('ward-alarm')){
          await sleep(260);await shot('shutter-travel',s);
          await sleep(680);await shot('shutter-latched',s);
        }
      }
      if(key==='ward-departure'){stopReason='Frostline · outside the ward with Ivers';break}
    }
    if(opt['gate-watch']||opt['prison-inbound']){
      const a=s.p?.dispatchWing;
      const key=opt['prison-inbound']&&s.mode==='station'&&s.m?.step===7?'ward-arrival':
        s.mode==='flight'&&a&&!s.f?.transit&&!s.f?.sequence?
        opt['gate-watch']?(s.m?.step===6?'through-frostline':'gate-'+a.phase):'prison-'+(a.waiting?'hold':a.phase):null;
      if(key&&!checkpointed.has(key)){
        say(key,a?.ships,a?.heard);checkpointed.add(key);await shot(key,s);await checkpoint(key);
      }
      if(key==='through-frostline'){stopReason='Frostline · across the gate';break}
      if(key==='ward-arrival'){stopReason='Frostline · docked outside the ward';break}
    }
    if(opt['frostline-convoy']&&s.mode==='flight'&&s.p.dispatchWing){
      const a=s.p.dispatchWing,key='convoy-'+a.phase;
      if(!checkpointed.has(key)){
        say(key,a.ships,a.heard);checkpointed.add(key);await shot(key,s);await checkpoint(key);
      }
      if(key==='convoy-prototypes'){stopReason='Frostline · first contact at the gate';break}
    }
    if((opt['inner-fold']||opt['receiver-watch'])&&s.mode==='flight'&&s.p.dispatchWing&&!s.f?.transit&&!s.f?.sequence){
      const a=s.p.dispatchWing,key=opt['inner-fold']?(s.m?.step===5?'lower-arrival':'fold-'+a.phase):'receiver-'+a.phase;
      if(!checkpointed.has(key)){
        say(key,a.ships,a.heard);checkpointed.add(key);await shot(key,s);await checkpoint(key);
      }
      if(key==='lower-arrival'){stopReason='Badlands · below the inner fold';break}
      if(key==='receiver-muster'){stopReason='Badlands · Ward confirms the receiver is down';break}
    }
    if(opt['vigil-launch']&&s.mode==='flight'&&s.p.dispatchWing&&!s.f?.transit&&!s.f?.sequence){
      const a=s.p.dispatchWing;
      const key=s.m?.step===2?'badlands-entry':a.waiting?'dispatch-wait':'dispatch-'+a.phase;
      if(!checkpointed.has(key)){
        say(key,a.ships,a.heard);checkpointed.add(key);await shot(key,s);await checkpoint(key);
      }
      if(key==='badlands-entry'){stopReason='Badlands · across the hole with Kade and Ward';break}
    }
    if(opt['laundry-ticket']&&s.mode==='station'&&s.p.ticket){
      const a=s.p.ticket;
      const key=a.ready?'rescue-signed':s.dom.tab==='president'&&a.line?'ticket-'+a.line:
        a.deferred&&a.line==='offer'?'ticket-refit':null;
      if(key&&!checkpointed.has(key)){
        say(key,a.key);checkpointed.add(key);await shot(key,s);await checkpoint(key);
      }
      if(a.ready||key==='ticket-refit'&&opt['laundry-ticket']==='refit'){
        stopReason=a.ready?'Night Ferry · Kade and Ward at launch':'Night Ferry · ready to refit';break;
      }
    }
    if(opt['night-ferry']){
      const a=s.p?.ferry;
      const key=s.mode==='station'&&s.p?.chapter===10?'pressure-test-complete':
        s.mode==='station'&&s.p?.deckLine?(s.dom.tab==='kessel'?'deck-'+s.p.deckLine.replace('/','-'):'night-ferry'):
        s.mode==='flight'&&a?a.landed?'otto-aboard':a.waiting?'ferry-hold':'ferry-'+a.phase:null;
      if(key&&!checkpointed.has(key)){
        say(key,a?.heard);checkpointed.add(key);await shot(key,s);await checkpoint(key);
      }
      if(key==='pressure-test-complete'){stopReason='Night Ferry · the deck is sealed';break}
    }
    if(opt['forge-yard']&&s.mode==='flight'&&s.m?.step===11&&!s.f?.transit&&!s.f?.sequence){
      say('Press pilots across',s.p.pressArrivals);
      await shot('tidehaven-arrival',s);await checkpoint('tidehaven-arrival');
      stopReason='Tidehaven · through the border passage';break;
    }
    if((opt['forge-lights']||opt['forge-yard'])&&s.mode==='flight'&&s.p.yard){
      const a=s.p.yard;
      if(opt['forge-yard']&&!s.f?.transit){
        const inRange=a.signals.filter(w=>w.ready);
        if(inRange.length){
          await input.tap('KeyB','rescue the print crew');
          say('Tractor',inRange.map(w=>[w.name,w.meters,w.air]));
        }
        for(const w of a.signals){
          if(w.tow.startsWith('tow ')&&!checkpointed.has('tow-'+w.name)){
            const raw=await game.read('slot'),saved=JSON.parse(raw||'null');
            if(saved?.mission?.yardPatients?.some(row=>row.name===w.name&&row.pull?.haul>0)){
              checkpointed.add('tow-'+w.name);await checkpoint('tow-'+w.name,raw);
            }
          }
          const label='pod-'+w.name;
          if(checkpointed.has(label))continue;
          say(label,w.meters,w.air,w.tow);
          checkpointed.add(label);await shot(label,s);await checkpoint(label);
        }
        if(a.aboard.length&&a.aboard.length!==prev?.p?.yard?.aboard?.length)say('Safe aboard',a.aboard);
      }
      const key=['inbound','outbound'].includes(a.phase)?a.phase+'-'+(a.lamp+1):
        a.phase==='attack'&&a.first?'slip-'+a.first+'-lost-'+a.losses:'yard-'+a.phase;
      if(!checkpointed.has(key)){
        say(key,a.guide,a.crew,a.heard);
        checkpointed.add(key);await shot(key,s);await checkpoint(key);
      }
      if(opt['forge-lights']&&a.phase==='attack'){stopReason='Forge Vale · inside the yard';break}
    }
    if(opt['print-room']&&s.mode==='station'){
      const key=s.m?.step===10?'yard-plans':s.dom.tab==='kessel'&&s.p.shopLine?'shop-'+s.p.shopLine.replace('/','-'):null;
      if(key&&!checkpointed.has(key)){
        checkpointed.add(key);await shot(key,s);await checkpoint(key);
      }
      if(key==='yard-plans'){stopReason='Amber Rest · Anja signed the plans';break}
    }
    if(opt['pump-keeper']&&s.mode==='station'){
      const key=s.m?.step===8?'with-otto':s.dom.tab==='kessel'&&s.p.terrace?'pump-'+s.p.terrace:null;
      if(key&&!checkpointed.has(key)){
        checkpointed.add(key);await shot(key,s);await checkpoint(key);
      }
      if(key==='with-otto'){stopReason='Juniper Rest · Otto is ready to launch';break}
    }
    if(opt['amber-rest']){
      const a=s.p?.press;
      const key=s.mode==='station'&&s.p?.port==='Bruchsal Base'&&s.m?.step===9?'print-works':
        !a||s.mode!=='flight'?null:a.phase==='berth'?'amber-berth':a.reserves?'amber-reserves':
        a.broken?'amber-defense':a.engaged?'amber-distress':'amber-launch';
      if(key&&!checkpointed.has(key)){
        say(key,a?.losses,a?.heard);
        checkpointed.add(key);await shot(key,s);await checkpoint(key);
      }
      if(key==='print-works'){stopReason='Amber Rest · in the print works';break}
    }
    if(opt['juniper-ring']){
      const a=s.p?.kettle;
      const key=s.mode==='station'&&s.p?.port==='Holstein'&&s.m?.step===7?'juniper-terrace':
        !a||s.mode!=='flight'?null:a.phase==='berth'?'juniper-berth':a.phase==='approach'?'juniper-approach':
        s.f?.transit?.lane?'juniper-ride-'+a.route:a.phase==='lane'?'juniper-lane-'+a.route:null;
      if(key&&!checkpointed.has(key)){
        say(key,a?.ship,a?.heard);checkpointed.add(key);await shot(key,s);await checkpoint(key);
      }
      if(key==='juniper-terrace'){stopReason='Juniper Rest · at the terrace';break}
    }
    if(opt['tin-kettle']&&s.mode==='flight'&&s.p?.kettle&&!s.f?.warp){
      const a=s.p.kettle;
      const key=a.leg==='kesselWater'?'forge-arrival':s.f?.transit?.lane?'kettle-ride':
        a.phase==='open'?'kettle-clear':a.hailed?'kettle-manifest':a.phase==='inspect'?'kettle-inspection':
        a.phase==='lane'?'kettle-relay':'kettle-launch';
      if(!checkpointed.has(key)){
        say(key,a.ship,a.heard);checkpointed.add(key);await shot(key,s);await checkpoint(key);
      }
      if(key==='forge-arrival'){
        if(!a.ship)throw Error('Marta was missing at the far gate');
        stopReason='Forge Vale · through with '+a.ship;break;
      }
    }
    if(opt.vahls&&s.mode==='station'&&s.p?.stall){
      const a=s.p.stall;
      const key=s.m?.step===5?'tin-kettle':s.dom.tab==='kessel'&&['scale','read','yes','stop','slate','terrace'].includes(a.key)?'emil-'+a.key:null;
      if(key&&!checkpointed.has(key)){
        checkpointed.add(key);await shot(key,s);await checkpoint(key);
      }
      if(key==='tin-kettle'){
        if(a.reading!==(opt.vahls==='ask'?'yes':'stop'))throw Error('The Vahls lost Rook’s answer');
        stopReason='Eisenmark · the Vahls · '+a.reading;break;
      }
    }
    if(opt['eisenmark-ring']){
      const a=s.p?.inbound;
      const key=s.mode==='station'&&s.m?.step===4&&s.p.port==='New Berlin'?'eisenmark-market':
        s.mode!=='flight'||!a?null:s.f?.transit?.lane?'eisenmark-ride':
        a.cleared?'eisenmark-ring':a.deployed?'eisenmark-relay':'eisenmark-fix';
      if(key&&!checkpointed.has(key)){
        say(key,a?.elapsed,s.p.hull);
        checkpointed.add(key);await shot(key,s);await checkpoint(key);
      }
      if(key==='eisenmark-market'){stopReason='Eisenmark · at the market';break}
    }
    if(opt['veil-fleet']&&s.mode==='flight'&&!s.f?.transit){
      const a=s.p?.veil;
      const key=s.m?.step===3?'eisenmark-inbound':!a?null:
        a.phase==='open'?'veil-alone':a.atHole?'veil-farewell':a.repaired?'veil-graves':a.recalled?'veil-withdraw':
        a.reserves?.some(Boolean)?'veil-reserves':a.engaged?'veil-screen':a.sighted?'veil-sighted':'veil-approach';
      if(key&&!checkpointed.has(key)){
        say(key,a?.scout,a?.losses,a?.heard);
        checkpointed.add(key);await shot(key,s);await checkpoint(key);
      }
      if(key==='eisenmark-inbound'){
        stopReason='Eisenmark · arrived alone';break;
      }
    }
    if(opt['veil-departure']&&s.mode==='flight'&&s.p?.veil&&!s.f?.transit){
      const a=s.p.veil;
      const key=a.leg==='kesselVeil'?'veil-through':a.phase==='open'?'veil-clear':a.across?'scout-through':
        a.sounding?'scout-sounding':a.formed?'veil-formed':'veil-launch';
      if(!checkpointed.has(key)){
        say(key,a.scout,a.heard);
        checkpointed.add(key);await shot(key,s);await checkpoint(key);
      }
      if(key==='veil-through'){
        if(!a.scout?.startsWith(a.relief?'Kaoru Imai':'Aki Noda'))throw Error('The scout did not rejoin across the passage');
        stopReason='Veil-13 · through with '+a.scout;break;
      }
    }
    if(opt['folded-address']&&s.mode==='station'&&s.p?.address){
      const a=s.p.address;
      const key=s.m?.step===1?'address-signed':s.dom.tab==='yardVisit'&&a.visit==='wake'?'onda-wake':
        s.dom.tab==='kessel'&&a.back?'address-reverse':
        s.dom.tab==='kessel'&&['offer','choiceAgain','address','recognition'].includes(a.line)?'hasumi-'+a.line:
        s.dom.tab==='concourse'&&a.conversation==='return'?'address-deferred':null;
      if(key&&!checkpointed.has(key)){
        await checkpoint(key);await shot(key,s);checkpointed.add(key);
      }
      if(key==='address-signed'){
        if(!a.wake||a.custody!=='Kade')throw Error('Missed the wake or lost track of the Folio');
        stopReason='Brass Spire · address aboard · Folio with Kade';break;
      }
    }
    if(opt['cedar-supper']&&s.mode==='station'&&s.p?.chapter===9){
      await checkpoint('cedar-supper');await shot('cedar-supper',s);
      stopReason='Brass Spire · supper · '+opt['cedar-supper'];break;
    }
    if(opt['cedar-west']){
      if(s.mode==='station'&&s.m?.step===6&&s.p.port==='Kyoto Base'){
        await checkpoint('cedar-home');await shot('cedar-home',s);
        stopReason='Brass Spire · back for supper';break;
      }
      if(s.mode==='flight'&&s.p?.west){
        const r=s.p.west,key=(r.leg==='archEscape'?'west-':'return-')+(r.waiting?'hold':r.tracks&&r.phase!=='berth'?'circuits':r.phase==='west'?'course':r.phase);
        if(!checkpointed.has(key)){
          checkpointed.add(key);say(key,s.p.hull,r.crossed,r.heard);
          await shot(key,s);await checkpoint(key);
        }
      }
    }
    if(opt['cedar-gallery']&&s.mode==='station'&&s.buttons.some(b=>b.action==='arch:release')&&!checkpointed.has('cedar-lift')){
      checkpointed.add('cedar-lift');await checkpoint('cedar-lift');
    }
    if(opt['cedar-gallery']&&s.mode==='flight'&&s.m?.step===4){
      await checkpoint('cedar-departed');await shot('cedar-departed',s);
      stopReason='Cedar Spire · Folio aboard · '+opt['cedar-gallery'];break;
    }
    if(opt['cedar-feeds']){
      if(s.mode==='station'&&s.m?.step===3&&s.p.port==="Takase's Arch"){
        await checkpoint('cedar-gallery');await shot('cedar-gallery',s);
        stopReason='Cedar Spire · inside the receiving deck';break;
      }
      if(s.mode==='flight'&&s.p?.channel){
        const r=s.p.channel,key='cedar-feed-'+r.feeds;
        if(!['siege','berth'].includes(r.phase))throw Error('The flight returned to '+r.phase+' before landing');
        if(r.feeds&&!checkpointed.has(key)){
          checkpointed.add(key);say(key,s.p.hull,s.p.shield,s.p.bats,s.p.bots);
          await shot(key,s);await checkpoint(key);
        }
      }
    }
    if(opt['cedar-bore']&&s.mode==='flight'&&s.p?.channel){
      const r=s.p.channel;
      const key=r.bore!=null?['bore-lower','bore-entrance','bore-shaft'][r.bore]:r.below?'bore-through':null;
      if(key&&!checkpointed.has(key)){
        say(key,s.p.hull,r.losses,'wing losses');
        checkpointed.add(key);await shot(key,s);await checkpoint(key);
      }
      if(r.phase!=='siege')throw Error('The gallery changed before the bore run ended');
      if(key==='bore-through'){
        stopReason='Cedar Spire · arrived at the upper shaft light';break;
      }
    }
    if(opt['silver-patrol']&&s.mode==='flight'&&s.p?.channel){
      const a=s.p.channel;
      const key=a.phase==='patrol'?(a.warning?'silver-recall':'silver-intercept'):
        a.phase==='ridge'?(a.sighted?'cedar-sighted':'cedar-ridge'):a.phase==='siege'?'cedar-shield':null;
      if(key&&!checkpointed.has(key)){
        say(key,a.heard,a.losses,'wing losses');
        checkpointed.add(key);await shot(key,s);await checkpoint(key);
      }
      if(a.phase==='siege'){
        stopReason='Cedar Spire · shield in sight · '+a.losses+' wing losses';break;
      }
    }
    if(opt['silver-lift']&&s.mode==='flight'&&s.p?.channel){
      const a=s.p.channel;
      const key=a.leg==='archDeparture'?(a.waiting?'onda-hold':a.phase==='open'?'onda-clear':a.marked?'onda-marked':'onda-wing'):
        a.joined?'silver-joined':a.inside?'silver-inside':a.near?'silver-near':a.half?'silver-half':a.marked?'silver-marked':'silver-crossing';
      if(!checkpointed.has(key)){
        say(key,a.heard,a.patrols,a.lift);
        checkpointed.add(key);await shot(key,s);await checkpoint(key);
      }
      if(a.joined){
        if(!a.inside||!a.heard.includes('silverChart'))throw Error('The ore lift did not confirm the rendezvous');
        stopReason='Silver Spire · joined the relief flights';break;
      }
    }
    if(opt['onda-table']&&s.mode==='station'&&s.p?.onda){
      const a=s.p.onda;
      const key=s.m?.step===1?'arch-signed':a.copied?'chart-copied':a.sheet?'channel-chart':
        s.dom.tab!=='arch'?a.deferred?'onda-later':null:
        a.key==='offer'?a.deferred?'onda-reoffer':'onda-offer':['rubbing','original'].includes(a.key)?'onda-'+a.key:null;
      if(key&&!checkpointed.has(key)){
        if(key==='channel-chart')await sleep(1900);
        await checkpoint(key);await shot(key,s);checkpointed.add(key);
      }
      if(key==='arch-signed'){
        if(!a.copied||opt.reoffer&&!checkpointed.has('onda-reoffer'))throw Error('Missing chart or missed return conversation');
        stopReason='Onda signed · eastern channel copied · '+a.slip;break;
      }
    }
    if(opt['inspection-slip']&&s.mode==='station'&&s.p?.inspection){
      const a=s.p.inspection,has=k=>s.buttons.some(b=>b.action==='yard:'+k);
      const windowKey=a.linked?'quay-linked':a.approach==='unloading'?'quay-alongside':a.approach==='quay'?'quay-inbound':'freight-quay';
      const key=s.dom.tab==='spireWindow-quay'?windowKey:has('tag')?a.read?'inspection-back':'inspection-front':
        has('lend')?'slip-choice':a.visited?'after-shift':s.dom.tab==='yardVisit'?'coat-pegs':a.secured?'slip-filed':null;
      if(key&&!checkpointed.has(key)){
        checkpointed.add(key);say(key,a.crew||[],a.slip,s.p.credits);
        await checkpoint(key);await shot(key,s);
      }
      if(a.visited){
        if(a.slip!==opt['inspection-slip']||!a.read)throw Error('Missing inspection record or wrong recipient');
        stopReason='Brass Spire after shift · '+a.slip;break;
      }
    }
    if(opt['spire-arrival']&&s.p){
      if(s.mode==='station'&&s.p.port==='Kyoto Base'&&s.m?.step===5){
        await checkpoint('spire-hold');await shot('spire-hold',s);
        stopReason='Glass Heron at Brass Spire receiving';break;
      }
      const r=s.p.spire;
      const key=!r||s.mode!=='flight'?null:r.permit?'spire-doors':r.moored?'spire-mast':r.inbound?'spire-wing':
        r.signal!=null?'spire-signal':'spire-watch';
      if(key&&!checkpointed.has(key)){
        checkpointed.add(key);say(key,r.heard.join(','));
        await checkpoint(key);await shot(key,s);
      }
    }
    if(opt['heron-escort']&&s.p){
      if(s.mode==='flight'&&s.m?.step===4&&s.p.system==='Chugoku'){
        await checkpoint('spire-picket');await shot('spire-picket',s);
        stopReason='Glass Heron reached the Brass Spire picket';break;
      }
      const r=s.p.heron;
      const key=!r||s.mode!=='flight'?null:r.cleared?'western-hole':r.atHole?'await-wing':r.fought?'heron-run':
        r.phase==='intercept'?'aft-contact':r.siding?'outer-cloud':'siding';
      if(key&&!checkpointed.has(key)){
        checkpointed.add(key);say(key,r.heard.join(','));
        await checkpoint(key);await shot(key,s);
      }
    }
    if(opt['quiet-landing']&&s.p){
      if(s.m?.step===3&&s.mode==='flight'){
        await checkpoint('heron-free');await shot('heron-free',s);
        stopReason='Glass Heron cleared the cradle';break;
      }
      const r=s.p.heartwater;
      if(r?.phase==='release'&&s.mode==='flight'){
        const still=r.age>=11?'stern-clear':r.age>=8?'heron-underway':r.age>=3?'bridge-clamps':null;
        if(still&&!checkpointed.has(still)){checkpointed.add(still);await shot(still,s)}
      }
      const rescue=r?.pull?'watch-pull':r?.workers?.length===2&&r.workers.every(w=>w.endsWith(' aboard'))?'crew-aboard':null;
      if(rescue&&s.mode==='flight'&&!checkpointed.has(rescue)){
        checkpointed.add(rescue);say(rescue,r.workers);
        await checkpoint(rescue);await shot(rescue,s);
      }
      const key=!r||s.mode!=='flight'?null:r.phase==='release'?'heron-release':r.phase==='board'?'heron-bridge':
        r.second?'platforms-clear':r.first?'bridge-pods':r.confirmed?'watch-confirmed':r.shortRoll?'watch-short-roll':r.firstFlash!=null?'watch-first-flash':r.weapons?'watch-open':
        r.revealed?'yard-sightline':r.marked?'transport-fix':null;
      if(key&&!checkpointed.has(key)){
        checkpointed.add(key);say(key,r.workers||[],r.heard?.at(-1));
        await checkpoint(key);await shot(key,s);
      }
    }
    if(opt['serpent-flight']&&s.p){
      const r=s.p.serpents;
      if(s.mode==='flight'&&s.m?.step===2&&s.p.system==='Honshu'){
        await checkpoint('heartwater');await shot('heartwater',s);
        stopReason='Onda’s wing reached Heartwater';break;
      }
      const key=s.mode==='station'&&ctx.state.serviced?'watch-refit':
        !r||s.mode!=='flight'?null:r.clear?'wing-clear':r.hole?'freight-hole':r.met?'serpent-watch':
        r.diverted?'side-road':r.pilotOut?'last-relay':s.f?.transit?.lane?'wing-ride':r.marked?'gate-line':null;
      if(key&&!checkpointed.has(key)){
        checkpointed.add(key);say(key,r?.heard?.join(',')||'');
        await checkpoint(key);await shot(key,s);
      }
    }
    if(opt['slate-arrival']&&s.p?.slate){
      const a=s.p.slate;
      const key=s.mode==='station'&&s.p.port==='Shinagawa Station'?'slate-concourse':
        s.mode==='flight'&&a.course&&a.called?(s.p.system==='Kyushu'?'kade-summons':'hoshin-inbound'):null;
      if(key&&!checkpointed.has(key)){
        checkpointed.add(key);await checkpoint(key);await shot(key,s);
      }
      if(key==='slate-concourse'&&(!a.card||a.letter)){
        if(!s.buttons.some(b=>b.action==='dock:yard'))throw Error('Kade is missing from arrivals');
        await checkpoint('slate-arrival');await shot('slate-arrival',s);
        stopReason='Slate Landing · '+(a.letter||'no ferry mail');break;
      }
    }
    if(opt['night-watch']&&s.p?.slate&&s.mode==='station'){
      const a=s.p.slate,has=k=>s.buttons.some(b=>b.action==='yard:'+k);
      const key=has('warn')?'scaffold-choice':has('sign')?a.deferred?'night-reoffer':'night-offer':
        a.deferred&&!s.m&&s.dom.tab==='concourse'?'night-deferred':null;
      if(key&&!checkpointed.has(key)){
        checkpointed.add(key);await checkpoint(key);await shot(key,s);
      }
      if(s.m?.step===1&&s.dom.tab==='concourse'){
        if(a.promise!==opt['night-watch']||opt.reoffer&&!checkpointed.has('night-reoffer'))throw Error('Lost the watch agreement');
        await checkpoint('night-signed');await shot('night-signed',s);
        stopReason='Slate Landing · signed for the night watch · '+a.promise;break;
      }
    }
    if((opt['coast-mail']||opt['spire-mail'])&&s.p){
      const leg=opt['spire-mail']?'spire':'coast';
      ctx.state.patrolPaid=true;
      if(s.mode==='station'&&!checkpointed.has(leg+'-return')){
        await checkpoint(leg+'-return');checkpointed.add(leg+'-return');
      }
      if(ctx.state.patrolLetter&&s.page==='notebook'&&s.crewNote){
        if(s.crewNote!==ctx.state.patrolLetter)throw Error('The notebook and the crew letter disagree');
        ctx.state.inspectLetter??=s.wall;
        if(s.wall-ctx.state.inspectLetter>=3000){
          await checkpoint(leg+'-filed');await shot(leg+'-filed',s);
          stopReason=opt['spire-mail']?'Crew mail filed at Brass Spire':'Coast patrol · crew mail filed at Azure Coast';break;
        }
      }
    }
    if((opt['spire-contract']||opt['coast-contract']||opt['silver-contract'])&&s.p){
      if(s.m){
        if(opt['silver-contract']&&s.m.kind==='freightRecovery'){
          const cargo=s.p.freight;
          const key=cargo?.identified&&cargo.phase==='intercept'?'identified':cargo?.phase;
          if(key&&!checkpointed.has(key)&&await checkpoint(key)){checkpointed.add(key);await shot(key,s)}
        }else if(!['bounty','terminalClosing'].includes(s.m.kind))throw Error('Unexpected contract step '+s.m.kind);
        ctx.state.patrolStart??=s.p.contracts;
      }else if(ctx.state.patrolStart!=null){
        if(s.p.contracts!==ctx.state.patrolStart+1)throw Error('Terminal contract ended without payment');
        if(opt['silver-contract']){
          const start=JSON.parse(saveJson);
          if(s.p.credits!==start.credits+start.mission.def.reward)throw Error('Silver Anchor receipt differs from the signed price');
          await checkpoint('silver-paid');await shot('silver-paid',s);
          stopReason='Silver Anchor paid · '+start.mission.def.barPatron.name+' · '+s.p.credits+' cr';break;
        }
        if(opt['spire-contract']){
          await checkpoint('spire-paid');await shot('spire-paid',s);
          stopReason='Brass Spire assignment paid · '+s.p.credits+' cr';break;
        }
        if(!ctx.state.patrolPaid){
          ctx.state.patrolPaid=true;
          await checkpoint('coast-paid');await shot('coast-paid',s);
        }
        if(s.mode==='station'&&s.p.port==='Kyushu'){
          await checkpoint('coast-return');await shot('coast-return',s);
          stopReason='Contract complete · Azure Coast · rank '+s.p.rank+' · '+s.p.credits+' cr';break;
        }
      }
    }
    if(opt['tide-board']&&s.mode==='station'){
      if(s.p?.report==='The shallow crossing'&&!s.m){
        await checkpoint('ferry-filed');await shot('ferry-filed',s);
        stopReason='School ferry · '+opt['tide-board']+' · '+s.p.credits+' cr';break;
      }
      const key=s.buttons.some(b=>b.action==='surveyhandoff:boat')?'sailing-card':null;
      if(key&&!checkpointed.has(key)){checkpointed.add(key);await checkpoint(key);await shot(key,s)}
    }
    if(opt['azure-crossing']&&s.p){
      const a=s.p.coast;
      let key;
      if(s.mode==='flight'&&a){
        if(s.m.step===9)key='coast-'+(a.turning?'farewell':a.waiting?'queued':a.course?'course':'departure');
        if(s.m.step===10)key='azure-'+(a.waiting?'queued':a.harbour?'harbour':a.tides?'vesper':a.outer?'outer':a.course?'course':'arrival')+
          '-'+(a.route??0)+(s.f?.transit?'-riding':'');
      }
      if(s.mode==='station'&&s.m?.step===11)key=s.dom.tab==='krell'?'ferry-bar':'ferry-port';
      if(key&&!checkpointed.has(key)){
        checkpointed.add(key);say(key,a?.call||'');
        await checkpoint(key);await shot(key,s);
      }
      if(s.p.chapter===7&&!s.m&&s.p.hasumi){
        await checkpoint('hasumi-paid');await shot('hasumi-paid',s);
        stopReason='Azure Coast · Hasumi · rank '+s.p.hasumi.rank;break;
      }
    }
    if(opt['verdant-flight']&&s.p?.verdant){
      const v=s.p.verdant;
      let key;
      if(s.mode==='flight'&&s.m.step===5&&v.phase){
        const part=v.phase==='start'?v.near?'reflection':v.away?'alone':v.course?'marked':'departure':
          v.phase==='fleet'?v.victory?'victory':v.battle?'engaged':v.hit?'breach':v.shear?'shear':'sighting':
          v.waiting?'queued':'entry';
        key='field-'+v.phase+'-'+part;
      }else if(s.mode==='flight'&&s.m.step===6){
        key='verdant-'+(v.landing?'landing':v.waiting?'queued':v.marked?'approach':'entry');
      }else if(s.mode==='station'&&s.m.step>=7){
        key=s.m.step===9?'verdant-keys':s.m.step===7?'verdant-arrival':
          s.buttons.some(b=>b.action==='krell:names')?'verdant-question':'verdant-chart-room';
      }
      if(key&&!checkpointed.has(key)){
        checkpointed.add(key);say(key,v.call||'');
        await checkpoint(key);await shot(key,s);
      }
      if(opt['through-breach']){
        if(v.battle){stopReason='Sundial · Shear flight released';break}
        if(key==='field-fleet-breach'){
          const t=[30,23,15,8,3].find(n=>v.ventAge>=n),sample='vent-'+t;
          if(t&&!checkpointed.has(sample)){checkpointed.add(sample);await shot(sample,s)}
        }
      }
      if(key==='verdant-keys'){
        if(!v.shelter||v.question!==opt['verdant-flight'])throw Error('Missing the refuge or Krell’s answer');
        stopReason='Verdant Gate · '+v.question+' · both keys';break;
      }
    }
    if(opt['cedar-flight']&&s.p?.cedar){
      const c=s.p.cedar;
      let key;
      if(s.mode==='flight'&&s.m.step===2&&c.phase){
        const part=s.f?.transit?'riding':c.waiting?'queued':c.phase==='start'&&c.lane?'lane':
          c.phase==='approach'&&c.outbound?'outbound':c.phase==='divert'&&c.construction?'coils':
          c.phase==='divert'&&c.inspected?'inspected':c.phase==='rally'&&c.debrief?'report':'entry';
        key='cedar-'+c.phase+'-'+part;
      }else if(s.mode==='flight'&&s.m.step===3){
        key='juniper-'+(c.landing?'landing':c.waiting?'queued':c.marked?'approach':'entry');
      }else if(s.mode==='station'){
        key=s.m.step===5?(c.read||!c.posted?'juniper-filed':s.dom.tab==='dispatch'?'juniper-replies':'juniper-counter'):
          s.buttons.some(b=>b.action==='krell:brass')?'juniper-evidence':'juniper-arrival';
      }
      if(key&&!checkpointed.has(key)){
        checkpointed.add(key);say(key,c.call||'');
        await checkpoint(key);await shot(key,s);
      }
      if(key==='juniper-filed'){
        if(c.wire!==opt['cedar-flight']||c.posted&&!c.forwarded)throw Error('Missing the relay exchange');
        stopReason='Juniper Hollow · '+c.wire+(c.read?' · replies filed':'');break;
      }
    }
    if(opt['drift-gate']&&s.mode==='flight'&&s.m?.index===6){
      if(s.m.step===2&&s.p.system==='Tau-31'&&!s.f?.transit&&!s.f?.warp){
        await checkpoint('drift-inbound');await shot('drift-inbound',s);
        stopReason='Passed the blockade · Drift-31';break;
      }
      const d=s.p.drift;
      if(d){
        const detail=d.phase==='pit'?d.retreat?'withdraw':d.watch?'cover':'hold':
          d.phase==='blockade'?d.waiting?'queued':d.cleared?'clear':d.help?'tugs':d.attack?'break':'cruiser':s.f?.transit?'riding':'entry';
        const key='drift-'+d.phase+'-'+detail;
        if(!checkpointed.has(key)){
          checkpointed.add(key);say(key,d.call||'');
          await checkpoint(key);await shot(key,s);
        }
      }
    }
    if(opt['shop-key']&&s.p?.shop){
      const k=s.p.shop;
      const key=s.mode==='flight'&&k.phase?'examiner-'+(k.withdrawing?'withdraw':k.phase):
        s.mode==='station'&&s.m?.step===1?'shop-farewell':s.buttons.some(b=>b.action==='krell:call')?'till-key':
        s.buttons.some(b=>b.action==='krell:sign')?k.deferred?'shop-reoffer':'shop-offer':k.deferred?'shop-deferred':null;
      if(key&&!checkpointed.has(key)){
        checkpointed.add(key);say(key,k.promise||'',k.heard?.join(',')||'');
        await checkpoint(key);await shot(key,s);
      }
      if(opt['watch-mail']&&s.mode==='station'&&s.dom.tab==='dispatch'&&k.letters===Math.max(1,k.lost.length)&&!checkpointed.has('bell-posted')){
        checkpointed.add('bell-posted');await checkpoint('bell-posted');await shot('bell-posted',s);
      }
      if(s.mode==='flight'&&k.phase==='firstLane'){
        if(opt['watch-mail']&&k.letters!==Math.max(1,k.lost.length))throw Error('Left private mail unsent');
        if(opt['watch-enclose']&&k.enclosed!==k.letters)throw Error('Missing landing card enclosure');
        if(k.promise!==opt['shop-key']||!k.heard?.includes('laneClear'))throw Error('Missing farewell or lane clearance');
        stopReason='Greyhaven patrol clear · '+k.promise+' · Cobalt Crossing lane available';break;
      }
    }
    if(opt['quill-home']&&s.p){
      if(s.p.quillReturned){
        await checkpoint('krell-invitation');await shot('krell-invitation',s);
        stopReason='Quill returned to Greyhaven · Krell’s coordinates recorded';break;
      }
      const c=s.p.inbound;
      const key=s.mode==='station'&&s.dom.tab==='bell'?'shop-reunion':s.mode==='flight'&&c?
        'inbound-'+c.route+'-'+(c.returning?'return':c.pad?'pad':c.relay?'relay':c.ordered?'lane':'formation'):null;
      if(key&&!checkpointed.has(key)){
        checkpointed.add(key);say(key,c?.heard||'',c?.lost.join(','));
        await checkpoint(key);await shot(key,s);
      }
    }
    if(opt['long-measure']&&s.mode==='flight'&&s.m?.index===5){
      if(s.m.step===6&&!s.f?.warp&&!s.f?.transit&&s.p.system==='Leeds'){
        await checkpoint('greyhaven-inbound');await shot('greyhaven-inbound',s);
        stopReason='Long Measure through the Greyhaven hole';break;
      }
      const c=s.p.convoy;
      if(c){
        const key='convoy-'+c.route+'-'+c.phase+(c.phase==='ambush'&&c.pump?'-restart':c.joined?'-joined':c.queued?'-queued':'');
        if(!checkpointed.has(key)){
          checkpointed.add(key);say(key,c.heard||'waiting',c.losses?.join(','));
          const saved=await checkpoint(key);
          if(c.queued&&JSON.parse(fs.readFileSync(saved,'utf8')).pilot.loc?.queuedDock?.key!=='gateQueued')
            throw Error('The jump is queued on the panel but missing from the pilot save');
          await shot(key,s);
        }
      }
    }
    if(opt['quill-proof']&&s.p?.quill){
      const q=s.p.quill;
      const key=s.buttons.some(b=>b.action==='bell:turn')?s.p.ticket?.side?'quill-log-'+s.p.ticket.brake:'quill-thumbprint':
        s.p.ticket?.side?'quill-ticket-'+s.p.ticket.side:q.agreed?'quill-agreed':s.buttons.some(b=>b.action==='bell:print')?'quill-choice':q.proof?'quill-'+q.proof:null;
      if(key&&!checkpointed.has(key)){
        checkpointed.add(key);await checkpoint(key);await shot(key,s);
      }
      if(ctx.state.readProof){
        if(q.proof!==opt['quill-proof']||!q.agreed)throw Error('Quill did not retain the chosen proof');
        stopReason='Quill agreed to leave · '+q.proof+' recorded in the Bellwether notebook';break;
      }
    }
    if(opt['bell-approach']&&s.m?.step===4){
      if(!checkpointed.has('mine-clear')){
        checkpointed.add('mine-clear');await checkpoint('mine-clear');await shot('mine-clear',s);
      }
      if(s.mode==='station'&&s.p.port==='Bellwether Mine'){
        await checkpoint('mine-berth');await shot('mine-berth',s);
        stopReason='Defended Bellwether and landed to meet Quill';break;
      }
    }
    if(opt['bell-approach']&&s.mode==='flight'&&s.p?.mine&&s.m?.step===3){
      const mine=s.p.mine;
      const key='mine-'+mine.route+'-'+mine.phase+'-'+mine.section;
      if(!checkpointed.has(key)){
        checkpointed.add(key);say(key,mine.heard||'awaiting the first call');
        await checkpoint(key);await shot(key,s);
      }
      if(mine.alarm&&!checkpointed.has('mine-defense')){
        checkpointed.add('mine-defense');await checkpoint('mine-defense');await shot('mine-defense',s);
      }
    }
    if(opt['hollis-chart']&&s.mode==='station'&&s.p?.wager){
      const w=s.p.wager;
      if(s.m?.step===3){
        if(w.copied!==opt['hollis-chart'])throw Error('Notebook does not carry the selected ore route');
        await checkpoint('bell-chart');await shot('bell-chart',s);
        stopReason='Copied the '+w.copied+' route to Bellwether after asking about the '+w.asked;break;
      }
      if(w.cue){
        const key='payout-'+w.cue+(w.cue==='fix'?s.routeFold?'-folded':'-'+w.route:'');
        if(!checkpointed.has(key)){
          checkpointed.add(key);say(key,w.asked);
          if(['paidClock','paidFare','fix','gap','parting'].includes(w.cue))await checkpoint(key);
          await shot(key,s);
        }
      }
    }
    if(opt['founders-heat']&&s.p){
      const r=s.p.heat;
      if(s.mode==='station'&&s.m?.step===2){
        await checkpoint('payout');await shot('payout',s);
        stopReason='Returned to the Wager'+(r?.finish?' · '+r.finish+' seconds':'');break;
      }
      if(r&&(s.mode==='flight'||s.page==='wagerStart')){
        if(r.phase==='grid'){
          const cut=[22,12,4,1].find(at=>r.time>=at&&r.time<at+1);
          const name='formation-'+cut;
          if(cut&&!checkpointed.has(name)){checkpointed.add(name);await shot(name,s)}
        }
        const mark='heat-'+r.attempt+'-'+r.phase+(r.phase==='lap'?'-'+r.passed+(r.missed===r.passed?'-miss':''):'');
        if(!checkpointed.has(mark)){
          checkpointed.add(mark);say(mark,'Hollis',r.rival,'speed',Math.round(s.f?.speed||0));
          if(r.phase!=='lap'||r.passed%5===0||r.missed===r.passed){
            await checkpoint(mark);await shot(mark,s);
          }
        }
        if(r.phase==='retry'&&r.attempt>2){stopReason='Both heats lost';exitCode=2;break}
      }
    }
    if(opt['hollis-visit']&&s.p){
      const w=s.p.wager;
      const name=s.mode==='flight'&&!s.f?.warp&&!s.f?.sequence?
        'route-'+s.p.system+(s.f?.transit?.lane?'-'+s.f.transit.name:''):
        s.mode==='station'&&!s.m?w.later?'hollis-declined':'wager-berth':
        s.buttons.some(b=>b.action==='wager:watch')?'hollis-question':
        s.buttons.some(b=>b.action==='wager:sign')?w.returning?'hollis-reoffer':'hollis-terms':null;
      if(name){
        const mark=name.replace(/[^a-zA-Z0-9]+/g,'-');
        if((!s.f?.transit?.lane||s.f.transit.age>=1)&&!checkpointed.has(mark)&&await checkpoint(mark)){
          checkpointed.add(mark);await shot(mark,s);
        }
      }
      if(s.mode==='station'&&s.m?.kind==='wagerRace'){
        if(w.asked!==opt['hollis-visit']||opt.reoffer&&!w.returning)throw Error('Hollis lost the question or the return visit');
        await checkpoint('wager-signed');await shot('wager-signed',s);
        stopReason='Hollis signed · '+w.asked+(w.returning?' on return':'');break;
      }
    }
    if(opt['crew-return']&&s.p){
      const w=s.p.wager;
      if(s.mode==='station'){
        if(s.dom.tab==='bar'&&!ctx.state.crewMail){
          if(!/Crew mail/i.test(s.dom.text))throw Error('Missing return sheet');
          await shot('crew-mail',s);ctx.state.crewMail=true;
        }
        const mark=s.p.cargo?'home-port':s.p.bats>=8?'refit':'freight-sold';
        if(!checkpointed.has(mark)&&await checkpoint(mark))checkpointed.add(mark);
      }
      if(s.mode==='flight'&&w?.called&&!checkpointed.has('summons')){
        checkpointed.add('summons');await shot('summons',s);
      }
      if(s.mode==='flight'&&w?.course&&!w.playing&&w.called&&ctx.state.crewMail){
        await checkpoint('wager-course');await shot('wager-course',s);
        stopReason='Kade received · rank '+s.p.rank+' · '+s.p.credits+' cr';break;
      }
    }
    if(opt['crew-patrol']&&s.p){
      const a=s.p.patrol,w=s.p.wager;
      if(a&&s.mode==='flight'){
        if(a.crew!==(ctx.state.selectedCrew??opt['crew-patrol']))throw Error('Wrong patrol crew');
        ctx.state.startContracts??=s.p.contracts;
        const mark=a.closing?'stand-down':a.relief?'reserve':a.joined?'wing':a.active?'first-contact':'patrol';
        if(!checkpointed.has(mark)&&await checkpoint(mark)){checkpointed.add(mark);await shot(mark,s)}
      }else if(ctx.state.startContracts!=null&&!s.m&&s.mode==='flight'){
        if(s.p.contracts!==ctx.state.startContracts+1)throw Error('Patrol recalled');
        if(!ctx.state.paid){
          ctx.state.paid=s.wall;await checkpoint('patrol-paid');await shot('patrol-paid',s);
        }
        if(w.called&&!checkpointed.has('summons')){
          checkpointed.add('summons');await shot('summons',s);
        }
        if(!w.playing&&(w.called&&w.course||s.p.rank<11&&(s.p.cargo>=20||s.wall-ctx.state.paid>15000))){
          const end=w.called&&w.course?'wager-course':'patrol-salvage';
          await checkpoint(end);await shot(end,s);
          stopReason=end+' · rank '+s.p.rank+' · '+s.p.credits+' cr';break;
        }
      }
    }
    if(opt.payroll&&s.p){
      const a=s.p.custody;
      if(a){
        ctx.state.startContracts??=s.p.contracts;
        const mark=s.mode==='station'&&a.phase==='aboard'?'custody-desk':
          a.ambush?'ambush':a.phase+'-'+s.p.system;
        if(!checkpointed.has(mark)&&await checkpoint(mark)){checkpointed.add(mark);await shot(mark,s)}
      }else if(ctx.state.startContracts!=null&&!s.m){
        if(s.p.contracts!==ctx.state.startContracts+1||s.p.port!=='Stokes Mining Station')throw Error('Custody recovery failed');
        if(!ctx.state.paid&&!s.audio?.speaking){
          await checkpoint('signed-'+opt.payroll);await shot('signed-'+opt.payroll,s);
          ctx.state.paid=true;
        }
        if(ctx.state.paid&&(opt.payroll==='company'||ctx.state.readBrass)){
          stopReason='Payroll sealed · '+opt.payroll+' · '+s.p.credits+' cr';break;
        }
      }
    }
    if(opt['sable-recovery']&&s.p){
      const cargo=s.p.freight;
      if(s.m&&cargo){
        ctx.state.startContracts??=s.p.contracts;
        const key=cargo.phase==='intercept'&&cargo.identified?'identified':cargo.phase;
        if(!checkpointed.has(key)&&await checkpoint(key)){checkpointed.add(key);await shot(key,s)}
      }else if(ctx.state.startContracts!=null&&!s.m){
        const start=JSON.parse(saveJson);
        if(s.p.contracts!==ctx.state.startContracts+1||s.p.credits!==start.credits+start.mission.def.reward)
          throw Error('The recovery job did not pay the agreed price');
        await checkpoint('paid');await shot('paid',s);
        stopReason='Sable Anchor recovery paid · '+s.p.credits+' cr';break;
      }
    }
    if(opt['low-water']&&s.p){
      const freight=s.p.freight;
      if(freight){
        ctx.state.startContracts??=s.p.contracts;
        const key=freight.reply?'night-shift':freight.phase==='pickup'?'seals-'+freight.aboard:
          freight.identified&&freight.phase==='intercept'?'manifest':freight.phase;
        if(!checkpointed.has(key)&&await checkpoint(key)){checkpointed.add(key);await shot(key,s)}
      }else if(ctx.state.startContracts!=null&&!s.m){
        if(s.p.contracts!==ctx.state.startContracts+1||s.p.port!=='Stokes Mining Station')throw Error('Lost the consignment');
        if(!s.p.pump)throw Error('No line to the night shift after delivery');
      }
      if(!s.m&&s.p.pump&&!s.p.pump.filed&&s.dom.tab==='dispatch'){
        for(const [name,pattern] of [['water-paid',/Patch Voss through/],['pump-rise',/shaft picks up/],['running',/Water comes through/]]){
          if(!checkpointed.has(name)&&pattern.test(s.dom.text)){
            checkpointed.add(name);if(name==='water-paid')await checkpoint(name);await shot(name,s);
          }
        }
        if(s.p.pump.heard&&!checkpointed.has('night-watch')){
          checkpointed.add('night-watch');await checkpoint('night-watch');await shot('night-watch',s);
        }
      }
      if(ctx.state.readPump){
        await checkpoint('shift-filed');await shot('shift-filed',s);
        stopReason='Low Water · night shift recorded · '+s.p.credits+' cr';break;
      }
    }
    if(opt['quay-log']&&s.page==='notebook'&&ctx.state.readQuay){
      stopReason='Notebook · receipt and private post checked';break;
    }
    if(opt['quay-post']&&s.mode==='station'&&s.p?.filed){
      await checkpoint('post-filed');await shot('post-filed',s);
      stopReason='Filed Tobin’s letter at '+s.p.port;break;
    }
    if(opt['quay-breakfast']&&s.mode==='station'&&s.p?.breakfast){
      if(s.p.breakfast!==opt['quay-breakfast']||s.buttons.some(b=>b.action?.startsWith('pantry:')))throw Error('Breakfast decision did not settle');
      await checkpoint('breakfast');await shot('breakfast',s);
      stopReason='Greyhaven · breakfast · '+s.p.breakfast;break;
    }
    if(opt['tobin-home']&&s.p?.senetHome){
      const d=s.p.senetHome;
      if(s.mode==='flight'&&d.call&&!checkpointed.has('call-'+d.call)){
        checkpointed.add('call-'+d.call);say('Greyhaven',d.call,s.radio?.line||'');await shot('call-'+d.call,s);
      }
      const mark=s.mode==='station'?(d.sheltered?'home-safe':d.reading?(d.numberUp?'field-number':'signatures'):d.shop):
        s.mode!=='flight'?null:s.m?.step===9?'landing':d.phase==='orbit'?'orbit':s.f?.transit?.lane?'relay-ride':
        d.open?'board':d.marked?'relay-three':d.released?'farewell':'approach';
      if(mark&&!checkpointed.has(mark)&&await checkpoint(mark)){
        checkpointed.add(mark);await shot(mark,s);
        if(mark==='home-safe'){
          if(d.panels!=='delivered')throw Error('Missing delivery at Tobin’s');
          stopReason='Greyhaven · Senet has the rack and a room';break;
        }
      }
    }
    if(opt['compare-calls']&&s.page==='recorder'){
      if(!s.dom.text.includes('The voice on the perimeter channel')||
        !['Open channel','Amber Crossing','Senet’s reply'].every(label=>s.buttons.some(b=>b.action?.startsWith('playcomm:')&&b.label.includes(label))))
        throw Error('Missing the three recordings from Wick Sound and Amber Crossing');
      await shot('perimeter-channel',s);stopReason='Pilot log · compared the three calls';break;
    }
    if(opt['amber-crossing']&&s.mode==='flight'){
      const d=s.p?.amber;
      if(d?.call&&!checkpointed.has('call-'+d.call)){
        checkpointed.add('call-'+d.call);say('Amber Crossing',d.call,s.radio?.line||'');await shot('call-'+d.call,s);
      }
      const crossed=s.p?.system==='Leeds'&&s.m?.step===8&&!s.f?.transit&&!s.f?.warp;
      const mark=crossed?'greyhaven-crossed':!d?null:d.phase==='start'?(d.route?'relay':'arrival'):
        d.phase==='intercept'&&d.run?(d.revealed?'revealed':'disappeared'):d.phase==='attack'&&d.fuse!=null?'abandon':d.phase;
      if(mark&&!checkpointed.has(mark)&&await checkpoint(mark)){
        checkpointed.add(mark);await shot(mark,s);
        if(crossed){stopReason='Amber Crossing · survey crew reached Greyhaven';break}
      }
      if(d?.phase==='hail'&&d.age>.47&&!checkpointed.has('hull-edge')){
        checkpointed.add('hull-edge');await shot('hull-edge',s);
      }
      if(d?.phase==='attack'&&d.fuse!=null){
        const seconds=Math.floor((d.age-d.fuse)/5)*5,key='rupture-'+seconds;
        if(seconds>0&&!checkpointed.has(key)){checkpointed.add(key);await shot(key,s)}
      }
    }
    if(opt['wick-escape']&&s.mode==='flight'){
      const d=s.p?.assault;
      if(d?.call&&!checkpointed.has('call-'+d.call)){
        if(d.call==='wickRefusal')await checkpoint('perimeter');
        checkpointed.add('call-'+d.call);say('survey call',d.call,s.radio?.line||'');await shot('call-'+d.call,s);
      }
      const crossed=s.p?.system==='Cambridge'&&s.m?.step===7&&!s.f?.transit&&!s.f?.warp;
      const mark=crossed?'survey-crossed':!d?null:d.phase!=='start'?(d.released?'released':d.open?'mouth':d.phase):
        d.broken?'gallery-lost':d.age>=9?'last-light':d.age>=5?'breakup':d.age>=2?'impact':'launch';
      // A camera frame between two autosaves is a shot, not a pilot checkpoint.
      const frameOnly=['impact','breakup','last-light'].includes(mark);
      if(mark&&!checkpointed.has(mark)&&(frameOnly||await checkpoint(mark))){
        checkpointed.add(mark);await shot(mark,s);
        if(crossed){stopReason='Survey hole · arrived in Scholar’s Reach';break}
      }
    }
    if(opt['wick-glass']&&s.mode==='station'&&s.p?.dig){
      const d=s.p.dig;
      const mark=s.p.ticket?.side?'ticket-'+s.p.ticket.side:s.dom.tab==='wickDeck'?'apron':d.alarm?'alarm':d.reading?'comparison':s.dom.h1==='Observation gallery'?'gallery':'bench';
      if(!checkpointed.has(mark)&&await checkpoint(mark)){
        checkpointed.add(mark);await shot(mark,s);
        if(mark==='apron'){
          if(!d.print||!d.comparison)throw Error('Lost Wick Sound comparison or field print');
          stopReason='Wick Sound · return to the apron · '+d.marks;break;
        }
      }
    }
    if(opt['wick-flight']&&s.p?.dig){
      const d=s.p.dig;
      if(s.mode==='flight'&&d.call&&!checkpointed.has('call-'+d.call)){
        checkpointed.add('call-'+d.call);say('evacuation call',d.call,s.radio?.line||'');await shot('call-'+d.call,s);
      }
      const mark=s.mode==='flight'?(s.m?.step===5?'wick-berth':d.escape?(d.phase==='start'?(d.route?'ice-run':d.broken?'fracture':'collar'):d.phase):null):
        s.mode==='station'&&s.p.port==='Wick Sound Survey Station'?'darkroom':null;
      if(mark&&!checkpointed.has(mark)&&await checkpoint(mark)){
        checkpointed.add(mark);await shot(mark,s);
        if(mark==='darkroom'){
          if(d.rack!=='aboard'||!d.broken)throw Error('Wick Sound arrival lost the panels or the broken collar');
          stopReason='Wick Sound · flight arrived · '+d.marks;break;
        }
      }
    }
    if(opt['golden-anchor']&&s.p?.dig){
      const d=s.p.dig;
      const record=async key=>{
        if(!key||checkpointed.has(key))return;
        if(await checkpoint(key)){checkpointed.add(key);await shot(key,s)}
      };
      if(s.mode==='flight'){
        if(d.call&&!checkpointed.has('call-'+d.call)){
          checkpointed.add('call-'+d.call);say('field call',d.call,s.radio?.line||'');await shot('call-'+d.call,s);
        }
        if(s.m?.step===2&&d.phase!=='start')await record(d.phase);
        if(d.signed)await record('signature');
        if(s.m?.step===3)await record('landing');
      }
      if(s.mode==='station'&&d.room){
        await record(d.room);
        if(d.room==='canyon')for(const [distance,label] of [[100,'wash'],[625,'cable'],[805,'causeway'],[875,'gear'],[895,'touchdown']]){
          if(d.travel>=distance&&!checkpointed.has(label)){checkpointed.add(label);await shot(label,s)}
        }
        if(d.light)await record('raking');
        if(d.brief){
          if(d.rack!=='aboard'||d.marks!==(opt['golden-anchor']==='give'?'tally':'rook'))throw Error('Unexpected evacuation receipt');
          await record('evacuation');stopReason='Golden Anchor · crew aboard · '+d.marks;break;
        }
      }
    }
    if(opt['rift-crossing']&&s.p&&s.mode==='flight'){
      const orders=s.p.outbound,call=orders?.current;
      if(call&&!checkpointed.has('radio-'+call)){
        checkpointed.add('radio-'+call);say('departure',call,s.radio?.line||'');
        if(['radioPaper','radioPilot','researchHail','riftClear'].includes(call))await shot('radio-'+call,s);
      }
      if(orders){
        const reply=s.p.voss.question==='paper'?'radioPaper':'radioPilot';
        const marks=[['kade-reply',orders.heard.includes(reply)],['research-watch',orders.heard.includes('secondLane')],['kade-crossed',orders.crossed]];
        for(const [key,seen] of marks)if(seen&&!checkpointed.has(key)&&await checkpoint(key)){
          checkpointed.add(key);await shot(key,s);
        }
      }
      if(s.p.system==='Omega-3'&&s.m?.step===2&&!s.f?.warp&&!s.f?.transit){
        const missing=['kade-reply','research-watch','kade-crossed'].filter(key=>!checkpointed.has(key));
        if(missing.length)throw Error('Missing departure evidence for '+missing.join(', '));
        await checkpoint('rift-arrival');await shot('rift-arrival',s);
        stopReason='Rift Three · crossed with Kade · '+s.p.voss.question;break;
      }
    }
    if(opt['four-birthdays']&&s.mode==='station'&&s.p?.birthday){
      const {active,count,choice,returned}=s.p.birthday,home=opt['four-birthdays']==='return';
      const key=home?(returned?'posted':s.p.port==='Leeds'?'bar':'reply'):choice?'signed':s.p.port==='Leeds'?active?'bag':'collection':count===4?'ferry':count?'card-'+count:'counter';
      if(!checkpointed.has(key)&&await checkpoint(key)){
        checkpointed.add(key);
        await shot(key,s);
      }
      if(home&&returned){stopReason='Four birthdays · reply posted';break}
      if(!home&&choice){
        if(choice!==opt['four-birthdays'])throw Error('Unexpected decision at the ferry');
        stopReason='Four birthdays · '+choice;break;
      }
    }
    if(opt['office-log']&&ctx.state.readOffice&&s.page==='notebook'){
      if(!s.dom.text.includes('Thirty-six bins'))throw Error('Missing mail depot notebook entry');
      await shot('office-record',s);
      stopReason='Notebook · Greyhaven sorting office';break;
    }
    if(opt['voss-visit']&&s.p?.voss){
      const v=s.p.voss,branch=opt['voss-visit'];
      const key=s.mode==='flight'&&!s.m?'inbound-'+s.p.system:
        s.buttons.some(b=>b.action==='expedition:join')?'interview':
        s.buttons.some(b=>b.action==='expedition:paper')?'docket':
        s.mode==='station'&&!s.m&&s.p.port==='Cambridge'?'university-bar':null;
      if(key&&!checkpointed.has(key)&&await checkpoint(key))checkpointed.add(key);
      const later=branch==='later'&&v.waiting&&!s.m;
      const met=branch!=='later'&&s.m?.source==='story'&&!v.atTable&&v.question===branch;
      if(s.mode==='station'&&s.dom.tab==='concourse'&&(later||met)){
        const end=later?'seat-held':'excavation';
        await checkpoint(end);await shot(end,s);
        stopReason='Scholar’s Reach · '+(later?'Kade held the seat':'Voss answered · '+branch);break;
      }
    }
    if(opt['dead-letters']&&s.p?.letters!=null&&!s.m){
      if(!checkpointed.has('mail-paid')){
        await checkpoint('mail-paid');await shot('mail-paid',s);checkpointed.add('mail-paid');
      }
      if(s.p.quillRoute||s.p.rank<9||!s.p.letters){
        stopReason='Dead letters · '+(s.p.letters?'sent':'lost')+' · rank '+s.p.rank+(s.p.quillRoute?' · Quill course plotted':'');
        if(!s.p.letters)exitCode=2;
        if(s.p.quillRoute){await checkpoint('university');await shot('university',s)}
        break;
      }
    }
    if(opt['noon-copy']&&s.mode==='station'&&s.m?.kind==='dock'&&!checkpointed.has('noon-desk')){
      await checkpoint('noon-desk');checkpointed.add('noon-desk');
    }
    if(opt['noon-copy']&&s.p?.report==='Three seconds to noon'&&s.mode==='station'&&!s.m){
      await checkpoint('noon-paid');await shot('noon-paid',s);
      stopReason='Greyhaven · returned the noon sheet · '+s.p.credits+' cr';break;
    }
    if(opt['greyhaven-home']&&s.p?.tobin){
      const t=s.p.tobin;
      const planet=s.contacts?.find(c=>c.id===s.f?.objective&&c.kind==='planet');
      if(s.mode==='flight'&&planet?.d<1000&&!checkpointed.has('greyhaven-final')){
        checkpointed.add('greyhaven-final');await shot('greyhaven-final',s);
      }
      for(const [key,seen] of Object.entries({clear:t.clear,door:s.p.port&&!t.paid,paid:t.paid,spoken:t.reply,slip:t.delivered,tray:t.lifted,counter:t.counter})){
        const mark='tobin-'+key;
        if(seen&&!checkpointed.has(mark)){checkpointed.add(mark);await checkpoint(mark)}
      }
      if(s.p.chapter===4&&s.mode==='station'){
        if(!t.paid||t.reply!==opt['greyhaven-home']||s.p.inquiry==='carry'&&!t.delivered||
           s.p.inquiry==='wire'&&!['counter','hoist'].includes(t.relay))throw Error('Incomplete Greyhaven handoff');
        await checkpoint('home');await shot('greyhaven-home',s);
        stopReason='Greyhaven · '+t.reply+' · '+s.p.credits+' cr';break;
      }
    }
    if(opt['lantern-sortie']&&s.mode==='flight'&&s.f&&!s.f.sequence&&!s.f.warp&&!s.f.transit){
      if(s.p.system==='Leeds'){
        await checkpoint('greyhaven');await shot('greyhaven',s);
        stopReason='Greyhaven · through the hole after parting with Kade';break;
      }
      for(const [key,seen] of Object.entries(s.p.raid||{})){
        const mark='raid-'+key;
        if(seen&&!checkpointed.has(mark)){
          checkpointed.add(mark);await shot(mark,s);await checkpoint(mark);
        }
      }
    }
    if(opt['lantern-refit']&&s.mode==='station'&&s.p){
      const mark=s.p.desk&&(s.p.inquiry?'enquiry':'lookout');
      if(mark&&!checkpointed.has(mark)){checkpointed.add(mark);await checkpoint(mark)}
      const stock=['repair','bats','bots'].map(k=>s.buttons.find(b=>b.action==='supply:'+k));
      if(stock.every(b=>b?.disabled)){
        if(s.p.inquiry!==opt['lantern-refit']||s.p.hull<s.maxHull||s.p.projector<1||
            !['Intact','No hull work'].includes(stock[0].label)||stock.slice(1).some(b=>b.label!=='Full'))throw Error('Lantern refit incomplete');
        await checkpoint('refitted');await shot('lantern-refitted',s);
        stopReason='Lantern Anchor · '+s.p.inquiry+' · refitted · '+s.p.credits+' cr';break;
      }
    }
    if(opt['wayfarer-rescue']&&s.p){
      if(s.mode==='station'&&s.p.port==='Mactan Base'){
        if(opt['answer-lamp']&&!s.p.ice?.answered)throw Error('Landed without answering the lookout');
        await checkpoint('lantern');await shot('lantern',s);
        stopReason='Lantern Anchor · at the repair press';break;
      }
      if(s.mode==='flight'&&s.p.ice&&!s.f?.sequence){
        const berth=s.contacts.find(c=>c.id===s.f.objective&&c.kind==='station');
        const final=s.p.ice.approach&&berth?.d<850;
        for(const [key,seen] of Object.entries({...s.p.ice,final})){
          const mark='ice-'+key;
          if(seen&&!checkpointed.has(mark)){
            checkpointed.add(mark);await shot(mark,s);await checkpoint(mark);
          }
        }
      }
    }
    if(opt['beckford-flight']&&s.mode==='flight'&&s.p&&s.f&&!s.f.transit&&!s.f.warp&&!s.f.sequence){
      if(s.p.system==='Magellan'){
        await checkpoint('wayfarer');await shot('wayfarer',s);
        stopReason='Wayfarer · through the survey gate';break;
      }
      const c=s.p.collector;
      if(c)for(const [key,seen] of Object.entries({attack:c.attack,impact:c.hits,wreck:c.lost,pursuit:c.chase,holding:c.waiting,clear:c.clear})){
        const mark='collector-'+key;
        if(seen&&!checkpointed.has(mark)){
          checkpointed.add(mark);await shot(mark,s);await checkpoint(mark);
        }
      }
    }
    if(opt['beckford-exam']&&s.p){
      if(s.p.exam!=null&&!checkpointed.has('examined')){
        checkpointed.add('examined');await shot('examined',s);await checkpoint('examined');
      }
      if(s.mode==='flight'&&s.p.referral&&s.m?.kind==='outlaw'&&!s.f?.sequence){
        if(s.p.exam==null)throw Error('Departed without comparing the stone');
        await checkpoint('lower-collar');await shot('lower-collar',s);
        stopReason='Beckford · comparison at '+s.p.exam+' degrees · '+s.p.evidence;break;
      }
    }
    if(opt['hearth-escape']&&s.p){
      if(s.mode==='station'&&s.p.port==='Beckford Research Station'){
        await checkpoint('beckford');await shot('beckford',s);
        stopReason='Beckford · '+(s.p.recovered||0)+' boat crews aboard';break;
      }
      if(s.mode==='flight'&&!s.f?.sequence&&s.p.cordon){
        for(const key of [s.p.cordon,s.p.distress,s.p.boatTow?'under-tow':null,s.p.recovered?'crew-'+s.p.recovered:null]){
          if(key&&!checkpointed.has(key)){
            checkpointed.add(key);await shot('cordon-'+key,s);await checkpoint('cordon-'+key);
          }
        }
      }
    }
    if(opt['hearth-witness']&&s.mode==='station'&&s.p){
      if(s.p.evidence){
        const expected=opt['hearth-witness']==='buyer'?'ticket':'ladder';
        if(opt['tune-cradle']&&!s.p.tuned)throw Error('Missing receiver tuning');
        if(s.p.evidence!==expected||opt.reoffer&&!checkpointed.has('declined'))throw Error('Unexpected outcome of the meeting with Kez');
        await checkpoint('stone-'+expected);await shot('stone-'+expected,s);
        stopReason='Kez Marr · '+expected+' · Milo '+s.p.witness;break;
      }
      const key=s.p.reoffer?'declined':s.p.apron;
      if(key&&!checkpointed.has(key)){
        checkpointed.add(key);await checkpoint(key);await shot(key,s);
      }
    }
    if(opt['hearth-ledger']&&s.p){
      if(s.p.apron==='offer'&&s.mode==='station'&&s.dom.tab==='departure'){
        await checkpoint('private-plan');await shot('private-plan',s);
        stopReason='Hearth · reached Kade’s private flight plan';break;
      }
      const key=s.p.apron==='ledger'?'ledger':s.p.apronCourse?'course-'+s.p.system:s.p.apronCall?'apron-call':null;
      if(key&&!checkpointed.has(key)){
        checkpointed.add(key);await shot(key,s);await checkpoint(key);
      }
    }
    if((opt['pale-patrol']||opt['spire-contract']||opt['silver-contract'])&&s.p?.warned&&!checkpointed.has('patrol-warned')){
      checkpointed.add('patrol-warned');await shot('patrol-warned',s);await checkpoint('patrol-warned');
    }
    if(opt['pale-patrol']&&s.mode==='flight'&&!s.m&&s.p?.rank>=7){
      await checkpoint('patrol-paid');await shot('patrol-paid',s);
      stopReason='Rank '+s.p.rank+' after patrol · '+s.p.credits+' cr';break;
    }
    if((opt['pale-work']||opt['tide-board'])&&s.towing&&!checkpointed.has('recorder-tow')){
      checkpointed.add('recorder-tow');await shot('recorder-tow',s);
    }
    if(opt['tide-board']&&s.towing&&s.haul!=null&&s.haul<.65&&!checkpointed.has('recorder-haul')){
      checkpointed.add('recorder-haul');await shot('recorder-haul',s);
    }
    if(opt['pale-work']&&s.mode==='station'&&!s.m&&s.p?.rank>=7){
      await checkpoint('rank-seven');await shot('rank-seven',s);
      stopReason='Rank '+s.p.rank+' after '+s.p.report+' · '+s.p.credits+' cr';break;
    }
    if(opt['pale-search']&&s.p){
      if(s.mode==='station'&&s.buttons.some(b=>b.action==='surveyhandoff:tag')&&!checkpointed.has('suit-tag')){
        if(await checkpoint('suit-tag')){checkpointed.add('suit-tag');await shot('suit-tag',s)}
      }
      if(s.p.suit&&s.mode==='station'&&!s.m){
        await checkpoint('infirmary');await shot('pale-infirmary',s);
        stopReason='Suit 16 · survivor from '+s.p.suit+' delivered · '+s.p.credits+' cr';break;
      }
      const key=s.towing?'tow':s.m?.readings&&'bearing-'+s.m.readings;
      if(key&&!checkpointed.has(key)){
        checkpointed.add(key);await shot(key,s);
        if(!s.towing)await checkpoint(key);
      }
    }
    if(opt['pale-relief']&&s.p?.rescue&&s.mode==='station'){
      if(s.p.port!=='Willard Research Station')throw Error('Wrong repair berth');
      const repair=s.buttons.find(b=>b.action==='supply:repair');
      const damage=s.buttons.filter(b=>/^(repairgun:|repairlauncher:|thruster:repair\/)/.test(b.action));
      if(damage.some(b=>b.disabled))throw Error('Cannot afford equipment repairs');
      if(repair?.disabled&&!damage.length){
        if(opt['watch-copy']&&s.p.watch!==opt['watch-copy'])throw Error('Missing relief register copy');
        if(!['Intact','No hull work'].includes(repair.label)||s.p.hull<s.maxHull)throw Error('Repairs unavailable');
        await checkpoint('serviced');await shot('pale-serviced',s);
        stopReason='Pale Reach repair deck · '+s.p.rescue+' · '+s.p.credits+' cr';break;
      }
    }
    if(opt['pale-relief']&&chapter===3&&s.mode==='flight'){
      const d=s.p.relief;
      if(!d)throw Error('Start with the diverted cruiser squadron');
      const marks=[s.m.kind==='cruiserRun'&&'leg-'+d.leg,d.phase!=='secured'&&d.phase,d.flag&&d.phase==='battle'&&'flagship',d.bombers&&d.phase==='battle'&&'bombers',
        d.torpedoes&&'torpedo',d.loss&&'command-loss',s.m.kind==='standDown'&&'report',s.p.queued&&'berth-queued'];
      for(const mark of marks){
        if(!mark||checkpointed.has(mark))continue;
        if(await checkpoint(mark)){
          checkpointed.add(mark);await shot('pale-'+mark,s);
          ledger.event(s,'relief',mark+' '+JSON.stringify(d));
        }
      }
      if(s.radio&&!checkpointed.has(s.radio.line)){
        checkpointed.add(s.radio.line);await shot('pale-'+s.radio.speaker,s);
      }
    }
    if(opt['until-pale-diversion']&&chapter===3&&s.mode==='flight'){
      if(s.m?.kind!=='cruiserRun')throw Error('Start at Strider’s cruiser rendezvous');
      const phase=s.p.crossing;
      if(phase&&!checkpointed.has(phase)&&await checkpoint(phase)){
        checkpointed.add(phase);await shot('greyfin-'+phase,s);
      }
      if(phase==='relief'){stopReason='Greyfin diverted to Pale Reach';break}
      if(s.radio&&!checkpointed.has(s.radio.line)){
        checkpointed.add(s.radio.line);await shot(phase+'-'+s.radio.speaker,s);
      }
    }
    if(opt['kade-return']&&chapter===3){
      const phase=s.p?.crossing;
      let key;
      if(s.mode==='flight'&&phase&&s.m?.kind==='returnPatrol'){
        key='return-'+phase;
        if(phase==='combat')key+='-'+s.hostiles;
        if(phase==='hails'){
          if(s.p.secondHail)key='second-hail';
          else if(s.p.sampled===3)key='clock-strip';
          else if(s.p.crossingAge>=9)key='lead-fighter';
        }
      }
      if(s.mode==='station'&&s.p.port==='California Minor'){
        if(s.m?.kind==='cruiserRun'){
          if(s.p.reply!==opt['kade-return']||s.p.firstShot!==opt['challenge-patrol']||opt['listen-clocks']&&!s.p.signed)exitCode=2;
          await shot('strider-rendezvous',s);stopReason='Strider · '+s.p.reply;break;
        }
        if(s.buttons.some(b=>b.action==='captain:freedom'))key='commission';
        else if(s.buttons.some(b=>b.action==='captain:open'))key='canteen';
        else if(s.p.signed)key='signed-strip';
      }
      if(key&&!checkpointed.has(key)&&await checkpoint(key)){
        checkpointed.add(key);await shot(key,s);
      }
      if(s.radio&&phase&&phase!=='combat'){
        const call=s.radio.speaker+' '+s.radio.line;
        if(!checkpointed.has(call)){checkpointed.add(call);await shot(phase+'-'+s.radio.speaker,s)}
      }
    }
    if(opt['sable-escort']&&chapter===3){
      const leg=s.p?.passage;
      if(opt['scan-iona']&&s.p?.scanned&&!checkpointed.has('iona')&&await checkpoint('iona')){
        checkpointed.add('iona');await shot('cargo-receipt',s);
      }
      if(leg&&s.mode==='flight'&&!checkpointed.has(leg)&&await checkpoint('passage-'+leg)){
        checkpointed.add(leg);await shot('passage-'+leg,s);
      }
      if(s.mode==='station'&&s.p?.port==='Willard Research Station'&&s.p.arrival){
        const choice=opt['freight-desk'];
        if((opt['scan-iona']||choice==='read')&&!s.p.scanned){
          exitCode=2;stopReason='No cargo scan on arrival';break;
        }
        if(!checkpointed.has('berth')&&await checkpoint('berth')){
          checkpointed.add('berth');await shot('research-berth',s);
        }
        if(!choice||s.p.statement&&!s.audio?.speaking){
          if(choice&&s.p.statement!==choice)exitCode=2;
          if(choice)await shot('freight-statement',s);
          stopReason='Pale Reach · '+s.p.arrival+(choice?' · '+s.p.statement:'');break;
        }
      }
    }
    if(opt['copper-table']&&chapter===3&&s.mode==='station'){
      if(s.buttons.some(b=>b.action==='warning:accept')||s.m?.kind==='escort'||(!s.m&&s.p.roster==='reoffer'&&opt['copper-table']==='decline')){
        if(opt['bench-record']&&s.p.disclosure!==opt['bench-record'])throw Error('Market disclosure differs or the pilot did not arrange the fare');
        if(opt['gate-statement']&&s.p.signature!==(opt['gate-statement']==='sign'))throw Error('Gate signature differs from the requested decision');
      }
      if(s.buttons.some(b=>b.action==='warning:accept')&&!checkpointed.has('roster')&&await checkpoint('roster'))checkpointed.add('roster');
      if(opt['copper-table']==='decline'&&!s.m&&s.p.roster==='reoffer'){
        if(s.p.bulletin)throw Error('Bulletin arrived before signing');
        await shot('roster-held',s);stopReason='Copper Reach · Kade held the roster';break;
      }
      if(s.m?.kind==='escort'&&s.m.source==='story'){
        if(!s.p.bulletin)throw Error('Left the table without the bulletin');
        await shot('signed',s);stopReason='Copper Reach · signed after '+s.p.witness;break;
      }
    }
    if(opt['hearth-return']&&chapter===3&&s.mode==='station'&&s.m?.source==='story'&&s.m.kind==='witness'){
      await shot('bar-directions',s);stopReason='Hearth · bartender redirected Rook to Copper Reach';break;
    }
    if((opt['observe-witness']||opt['relay-clearance'])&&s.mode==='flight'&&s.m?.kind==='witness'&&s.p.system==='California'&&s.radio){
      const key=s.radio.speaker+' '+s.radio.line;
      if(!checkpointed.has('civilian-channel')&&await checkpoint('civilian-channel'))checkpointed.add('civilian-channel');
      if(!checkpointed.has(key)){checkpointed.add(key);await shot('crossing-'+s.radio.speaker.replaceAll(' ','-'),s)}
    }
    if((opt['observe-witness']||opt['relay-clearance'])&&chapter===3&&s.mode==='flight'&&s.p?.witness&&s.m?.kind==='dock'){
      if(opt['relay-clearance']&&(!s.p.receipt||s.p.witness!=='saved'))exitCode=2;
      await shot('witness-result',s);stopReason='Milo Rell · '+s.p.witness;break;
    }
    if(opt['berth-inquiry']&&s.p?.fenn?.inquiry&&!s.m){
      if(!checkpointed.has('berth-paid')&&await checkpoint('berth-paid'))checkpointed.add('berth-paid');
      if(s.mode==='flight'&&s.p.kade&&!s.radio){
        await shot('kade-invitation',s);stopReason='Tow slips filed and Kade invitation received';break;
      }
    }
    if(opt['fenn-visit']&&s.mode==='station'&&s.p?.fenn?.kept&&s.dom?.tab==='dispatch'){
      if(s.p.fenn.decision!==opt['fenn-visit'])throw Error('Unexpected ledger decision');
      say('Dispatch offers',s.buttons.filter(b=>b.offer).map(b=>b.offer));
      await shot('after-nell',s);stopReason='Nell at Verdant Reach · '+s.p.fenn.decision;break;
    }
    if (s.p && chapter > chapterTo && s.mode !== 'cine') { stopReason = 'chapters ' + opt.chapters + ' complete'; break; }
    if (Date.now() - started > maxMs) { stopReason = '--max-minutes ' + opt['max-minutes'] + ' reached'; break; }
    if (stopping) break;

    // Stall watch: mission position, page, or anything measurable must move.
    const objective = s.contacts && s.f ? s.contacts.find(c => c.id === (s.f.objective ?? s.f.route)) : null;
    const signature = [s.mode, s.page, stepKey, s.m && s.m.n, s.m?.readings, s.m?.customs, s.p?.passage, s.p?.cordon, s.p?.distress, s.p?.recovered, s.p && s.p.kills, s.p && s.p.system, s.p && s.p.port, s.cine && s.cine.index, s.mode !== 'flight' && s.dom ? s.dom.text.slice(0, 200) : '', s.f && s.f.transit ? 'transit' : '', s.hostiles || 0].join('|');
    const caption = s.radio || s.cine || s.dialogue; let moved = signature !== progress.signature;
    if (caption && !progress.seenCaptions.has(caption.line)) { progress.seenCaptions.add(caption.line); moved = true; }
    if (objective && objective.d < progress.bestDistance - 60) { progress.bestDistance = objective.d; moved = true; }
    if (s.hostiles && s.hostileHealth < progress.hostileHealth - 1) { progress.hostileHealth = s.hostileHealth; moved = true; }
    if (moved) { if (signature !== progress.signature) { progress.bestDistance = objective ? objective.d : Infinity; progress.hostileHealth = s.hostiles ? s.hostileHealth : Infinity; } progress.signature = signature; progress.at = Date.now(); }
    if (Date.now() - progress.at > stallMs) {
      const diagnosis = 'No progress for ' + opt['stall-minutes'] + ' min · mode ' + s.mode + '/' + s.page + ' · step ' + stepKey + ' ' + (s.m ? s.m.kind + ' "' + s.m.text + '"' : '') + ' · HUD objective "' + (s.dom && s.dom.objective || '') + '" · objective contact ' + (objective ? objective.name + ' at ' + Math.round(objective.d) + ' m' : 'none') + ' · maneuver ' + (s.f ? s.f.maneuver : '-') + ' · hostiles ' + (s.hostiles || 0);
      say('STALL', diagnosis); await shot('STALL', s); ledger.anomaly(s, 'stall', diagnosis);
      fs.writeFileSync(path.join(opt.out, 'stall-state.json'), JSON.stringify({ diagnosis, state: s, recentInput: input.actions }, null, 1));
      stopReason = 'stall'; exitCode = 2; break;
    }
    if (tickStart - lastStatus > 30000) {
      lastStatus = tickStart;
      say('status', 'ch' + chapter, 'mode', s.mode + (s.page ? '/' + s.page : ''), 'step', stepKey, s.m ? s.m.kind : '', '· fps', s.fps ? s.fps.toFixed(0) : '?', ...(s.software?['(WebGL lost, drawing in software)']:[]), 'sim/wall', s.simRate ? s.simRate.toFixed(2) : '?',
        s.p ? '· hull ' + Math.round(s.p.hull) + ' shield ' + Math.round(s.p.shield) + ' cr ' + s.p.credits : '', s.f ? '· ' + s.f.maneuver + (s.f.cruise ? '+cruise' : '') + ' v' + Math.round(s.f.speed) : '', objective ? '· obj ' + objective.name + ' ' + Math.round(objective.d) + 'm' : '', s.hostiles ? '· hostiles ' + s.hostiles : '');
    }

    // Keep the order plate beside the story step. A missing plate, or one that
    // never changes through a step, is worth reading.
    if(s.mode==='flight'&&!s.page&&s.p&&!s.broadcast){
      const {cap,verb,object,goal,progress,note}=s.plate?.shown?s.plate:{},text=s.plate?.shown?[cap&&'['+cap+']',verb,object,'|',goal,progress&&'('+progress+')'].filter(Boolean).join(' '):'';
      const same=text.replace(/[0-9][0-9,.]*/g,'#');
      if(text&&!note&&same!==plateSeen){plateSeen=same;say('PLATE',stepKey,text)}
      if(text||s.f?.transit)plateGone=null;
      else if(plateGone===null)plateGone=Date.now();
      else if(plateGone&&Date.now()-plateGone>4000){plateGone=0;await shot('plate-blank',s);ledger.anomaly(s,'plate-blank','step '+stepKey+' · '+(s.m?.text||'free flight'))}
    }

    // Interrupt a line part way through, then see where Continue resumes.
    const spoken=s.mode==='cine'?s.cine:s.mode==='station'?s.dialogue:null;
    if(reloaded&&s.mode!=='home'&&s.p&&!['home','campaigns'].includes(s.page)&&Date.now()-reloaded.at>4000){
      const now=spoken?.line||'',same=now===reloaded.line&&stepKey===reloaded.step&&s.p.credits===reloaded.credits;
      const note=reloaded.mode+' '+reloaded.step+' "'+reloaded.line.slice(0,70)+'" > '+s.mode+' '+stepKey+' "'+now.slice(0,70)+'" · credits '+reloaded.credits+' > '+s.p.credits;
      say(same?'RELOAD ok':'RELOAD moved',note);
      if(!same){await shot('reload-moved',s);ledger.anomaly(s,'reload-moved',note)}
      reloaded=null;
    }
    if(opt['reload-every']&&spoken?.line&&!reloaded&&!heard.has(spoken.line)){
      heard.add(spoken.line);
      if(heard.size%Number(opt['reload-every'])===0){
        await sleep(900);
        reloaded={line:spoken.line,step:stepKey,mode:s.mode,credits:s.p.credits,at:Infinity};
        await input.reload();reloaded.at=Date.now();prev=null;continue;
      }
    }

    // Act.
    try {
      if (s.mode === 'flight') await flightPolicy(ctx, s, prev);
      else {
        if (input.held.size || input.pointer.buttons) await input.releaseAll();
        ctx.state.combat = null;
        if (s.mode === 'cine') {
          if (!prev || !prev.cine || prev.cine.index !== s.cine.index || prev.cine.title !== s.cine.title) { ctx.state.cineSince = Date.now(); ctx.state.cineShot = false; }
          if (!ctx.state.cineShot && Date.now() - ctx.state.cineSince > 900) { ctx.state.cineShot = true; shot('scene-' + s.cine.shot + '-f' + s.cine.index, s); }
          if (opt['skip-scenes'] && Date.now() - ctx.state.cineSince > 1200) { await input.tap('Escape', 'skip scene (--skip-scenes)'); await sleep(300); }
        } else if (s.mode === 'approach') {
          const q = s.f && s.f.sequence; if (q) { const part = q.t / q.duration, label = part < .34 ? 'far' : part < .75 ? 'near' : 'inside', key = q.kind + ':' + q.port + ':' + label; if (ctx.state.approachKey !== key) { ctx.state.approachKey = key; shot(q.kind + '-approach-' + label, s); } }
        } else if (s.mode === 'dead') {
          if (ctx.state.deadSince == null) { ctx.state.deadSince = Date.now(); ledger.death(s); await shot('DEATH', s); say('PILOT LOST', s.dom && s.dom.h1); }
          else if (Date.now() - ctx.state.deadSince > 2500) {
            const b=ctx.state.retryButton??=retryChoice(ctx.state,s);
            if (await input.click(b, 'retry after death')) {
              say('Recorder',b.action,b.text);
              ctx.state.deadSince = null; await sleep(600);
            }
          }
        } else await dockedPolicy(ctx, s, prev);
        if (s.mode !== 'dead') {ctx.state.deadSince = null;delete ctx.state.retryButton}
      }
      ctx.state.policyErrors=0;
    } catch (error) {
      say('policy error', error.stack || error.message); ledger.anomaly(s, 'driver-error', error.message);
      ctx.state.policyErrors=(ctx.state.policyErrors||0)+1;
      if(ctx.state.policyErrors>=3){stopReason='Repeated control error · '+error.message;exitCode=2;break}
    }
    prev = s;
    await sleep(Math.max(12, (ctx.state.combat ? 60 : 120) - (Date.now() - tickStart)));
  }
  await input.releaseAll().catch(() => {});
  if(opt['cpu-profile']){
    const {profile}=await game.cdp.send('Profiler.stop');
    fs.writeFileSync(path.join(opt.out,'flight.cpuprofile'),JSON.stringify(profile));
    await game.cdp.send('Profiler.disable');
  }
  const last = await game.observe().catch(() => prev);
  if (opt['story-log']) { storyRows.push(...await game.read('story').catch(() => [])); writeStoryLog(); }
  if (last) { last.wall = Date.now(); last.chapter = prev ? prev.chapter : 1; await shot('final', last); }
  await shotQueue;
  const file = await checkpoint('last').catch(() => null);
  ledger.finish(last || prev, stopReason, file);
  const study=opt['amber-crossing']?{label:'call doubt',title:'Amber Crossing',reference:path.join(repo,'docs/art-reference/amber-crossing.webp')}:
    opt['founders-heat']?{label:'heat 1 clearance',title:'Founders’ starting grid',reference:path.join(repo,'assets/art/hovis.webp')}:null;
  writeFlightReview(opt.out, frames, stopReason || 'Campaign flight',study);
  say('STOP', stopReason, '· exit', exitCode, '· wall', ((Date.now() - started) / 60000).toFixed(1), 'min');
  return exitCode;
}

let code = 1;
try { code = await main(); } catch (error) { console.error('[' + stamp() + '] FATAL', error.stack || error); code = 1; }
await shutdown();
process.exit(code);
