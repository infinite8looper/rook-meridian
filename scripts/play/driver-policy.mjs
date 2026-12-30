/*
 * What the campaign driver does with what it sees. These functions receive an observed state
 * (read-only snapshot) and act only through ctx.input (real key and mouse events).
 * They never talk to the browser directly.
 */
const sleep = ms => new Promise(r => setTimeout(r, ms));
const every = (st, name, ms) => { const now = Date.now(); if (now - (st[name] || 0) < ms) return false; st[name] = now; return true; };
const hash = text => { let h = 0; for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) | 0; return h; };
const PORT = ['station', 'planet'], PASSAGE = ['gate', 'hole', 'lane'], SHIP = ['escort', 'traffic'];
const MANEUVER_KEY = { goto: 'F2', dock: 'F3', wing: 'F4' };

/* ---------- flight ---------- */
// Repeating a depleted recorder save can strand the test pilot indefinitely.
// Count actual losses at the same milestone. Never change the stored ship.
export function retryChoice(state,s){
 const primary=s.buttons.find(b=>b.hit&&/primary/.test(b.cls));
 const start=s.buttons.find(b=>b.hit&&b.action==='respawn');
 if(primary?.action!=='retrysphere'||!start){delete state.sphereFailure;return primary||start}
 const mark=s.p?.wall?'wall'+s.p.wall.feeds:'city'+s.p?.city?.supplies;
 if(state.sphereFailure===mark){delete state.sphereFailure;return start}
 state.sphereFailure=mark;
 return primary;
}

async function replenishEscort({input,state:st},s){
  if(s.p.shield<s.maxShield*.3&&s.p.bats&&every(st,'lastBat',5000))await input.tap('KeyF','shield battery');
  if(s.p.hull<s.maxHull*.55&&s.p.bots&&every(st,'lastBot',5000))await input.tap('KeyG','nanobots');
}

export async function flightPolicy(ctx, s) {
  const { input, state: st, say, shot, ledger, W, H } = ctx, f = s.f;
  if (!f) return;
  const now = Date.now();
  if (every(st, 'flightShot', 20000)) shot('flight', s);

  // Lanes, jumps and berth sequences fly themselves. Hands off, eyes open.
  if (f.transit || f.warp || f.sequence) {
    const key = f.sequence ? 'seq:' + f.sequence.kind : f.warp ? 'jump' : (f.transit.lane ? 'lane:' : 'gate:') + f.transit.name;
    if (st.transitKey !== key) { st.transitKey = key; say('transit', key); shot(f.sequence ? f.sequence.kind + '-sequence' : f.warp || !f.transit.lane ? 'jump-entry' : 'lane-entry', s); ledger.event(s, 'transit', key); }
    await leaveCombat(ctx, s);
    await input.hold([], f.keys);
    return;
  }
  st.transitKey = null;
  if(ctx.opt['cedar-west']){
    const r=s.p.west;
    if(!r||r.waiting)return input.hold([],f.keys);
    if(r.phase==='rescue'){
      const attackers=s.contacts.filter(c=>c.hostile&&c.mission&&c.name.startsWith('Directorate '));
      if(attackers.length)return fight(ctx,s,attackers);
    }
    await leaveCombat(ctx,s);
    if(f.mouseFlight)return input.tap('Space','hand back to escort');
    await replenishEscort(ctx,s);
    if(r.leg==='archEscape'&&['start','contact'].includes(r.phase))return input.hold([],f.keys);
    return navigate(ctx,s);
  }
  if(ctx.opt['cedar-feeds']||s.p?.channel?.leg==='archAttack'&&['siege','berth'].includes(s.p.channel.phase)){
    const r=s.p.channel;
    if(!r)return input.hold([],f.keys);
    if(r.phase==='siege'){
      // A lead pip is visible through the mountain. Obey the exposed
      // target or climbing order before taking the guns back.
      const plate=s.plate;
      if(plate?.shown&&/^(Climb(?:ing)? above the rim|Select exposed generator)/i.test(plate.verb+' '+plate.object)){
        await leaveCombat(ctx,s);
        await replenishEscort(ctx,s);
        if(f.mouseFlight)return input.tap('Space','release helm to clear the rim');
        if(plate.cap==='N'&&every(st,'lastN',900))return input.tap('KeyN','select exposed generator');
        if(plate.cap==='F2'&&f.auto!==f.objective&&every(st,'lastClimb',1200))return input.tap('F2','climb above the rim');
        return;
      }
      const targets=s.contacts.filter(c=>c.hostile&&c.mission&&c.name.endsWith(' shield generator'));
      if(targets.length&&targets.some(c=>c.id===f.objective))return fight(ctx,s,targets);
    }
    await leaveCombat(ctx,s);
    if(f.mouseFlight)return input.tap('Space','release helm for the receiving gallery');
    await replenishEscort(ctx,s);
    return navigate(ctx,s);
  }
  if(ctx.opt['cedar-bore']){
    const r=s.p.channel;
    await input.hold([],f.keys);
    if(!r||r.phase!=='siege')return;
    await replenishEscort(ctx,s);
    if(r.bore!=null){
      if(!f.auto)return navigate(ctx,s);
      return;
    }
    if(r.below||!every(st,'plotBore',1400))return;
    const visible=action=>s.buttons.find(b=>b.action===action&&b.hit&&!b.disabled);
    if(visible('resumeflightview'))return;
    const orders=visible('deckpage:orders');
    const button=visible('archroute')||(orders?.pressed!=='true'&&orders);
    if(!button)throw Error('Cannot find the lower service bore on the Orders panel');
    await shot('bore-'+button.action.replace(':','-'),s);
    await input.click(button,'plot service bore');return;
  }
  if(ctx.opt['silver-patrol']){
    const r=s.p.channel;
    if(!r?.joined)return input.hold([],f.keys);
    if(r.phase==='patrol'){
      const targets=s.contacts.filter(c=>c.hostile&&c.mission&&c.name.startsWith('Jade advance patrol'));
      if(targets.length)return fight(ctx,s,targets);
      return input.hold([],f.keys);
    }
    await leaveCombat(ctx,s);
    if(f.mouseFlight)return input.tap('Space','release helm to rejoin Onda');
    return navigate(ctx,s);
  }
  if(ctx.opt['badlands-watch']){
    const a=s.p.dispatchWing,watch=s.contacts.filter(c=>c.hostile&&c.mission&&/^Border picket /.test(c.name));
    if(a?.phase==='ambush'&&watch.length)return fight(ctx,s,watch);
    await leaveCombat(ctx,s);
    if(f.mouseFlight)return input.tap('Space','return to the repair berth course');
    await replenishEscort(ctx,s);
    if(!a||a.waiting||!['approach','berth'].includes(a.phase))return input.hold([],f.keys);
    return navigate(ctx,s);
  }
  if(ctx.opt['choir-city']||s.p?.city){
    const a=s.p.city;
    if(!a||!a.bearing||a.opened){
      await leaveCombat(ctx,s);return input.hold([],f.keys);
    }
    await replenishEscort(ctx,s);
    if(a.phase==='feeds'){
      const supplies=s.contacts.filter(c=>c.hostile&&c.name.startsWith('City power crystal '));
      if(supplies.some(c=>c.id===f.objective))return fight(ctx,s,supplies);
      return input.hold([],f.keys);
    }
    if(a.near){
      // Don't wait for the assignments at a dead stop in the patrol.
      if(f.auto!=null||f.cruise||f.charge)return input.tap('Escape','take the helm on the perimeter');
      const wave=Math.floor(s.now/2200);
      return input.hold(['KeyS',wave%2?'KeyA':'KeyD',wave%4<2?'KeyI':'KeyK'],f.keys);
    }
    return navigate(ctx,s);
  }
  if(ctx.opt['outer-wall']||s.p?.wall?.course){
    const a=s.p.wall;
    await replenishEscort(ctx,s);
    if(!a||!a.course||a.lock||a.docking)return input.hold([],f.keys);
    if(a.cut){
      await leaveCombat(ctx,s);
      if(f.mouseFlight)return input.tap('Space','release helm for the airlock');
      if(f.focus!==f.objective)return input.tap('KeyN','select the airlock');
      if(every(st,'wallDock',1600))await input.tap('F3','request airlock clearance');
      return input.hold([],f.keys);
    }
    const mark=s.contacts.find(c=>c.id===f.objective);
    if(!mark)return input.hold([],f.keys);
    // Leave the recessed well before crossing to the next generator.
    // The fighter can be nearly inverted at the end of a pass.
    if(a.marked&&a.up&&mark.hostile&&mark.d>=1300&&f.pos[1]<240){
      await leaveCombat(ctx,s);
      if(f.mouseFlight)return input.tap('Space','release the helm over the well');
      const [right,up,forward]=a.up,keys=[];
      if(Math.abs(right)>.35)keys.push(right>0?'KeyD':'KeyA');
      if(Math.abs(up)>.35)keys.push(up>0?'KeyI':'KeyK');
      if(forward<-.35)keys.push('KeyX');
      keys.push(forward>.35?'KeyW':'KeyS');
      if(every(st,'wellLift',8000))say('climbing out of the well',f.pos.map(Math.round));
      return input.hold(keys,f.keys);
    }
    if(a.marked&&mark.hostile&&mark.d<1300)return fight(ctx,s,[mark]);
    await leaveCombat(ctx,s);
    // Go To is unavailable above the wall. Steer by the bearing and
    // brake before the lip of the well, keeping the marker in view.
    if(f.mouseFlight)return input.tap('Space','steer by hand');
    if(f.auto!=null)return input.tap('Escape','leave the wing');
    const [x,y,z]=mark.local,keys=[];
    if(z<0||Math.abs(x)>.12*mark.d)keys.push(x>=0?'ArrowRight':'ArrowLeft');
    if(Math.abs(y)>.12*mark.d)keys.push(y>=0?'ArrowUp':'ArrowDown');
    if(mark.d>2600&&z>.91*mark.d&&!f.cruise&&!f.charge&&!f.cruiseDisabled&&every(st,'wallCruise',3000))
      await input.tap('KeyC','close on '+mark.name);
    if(mark.d<1650&&(f.cruise||f.charge))await input.tap('Escape','brake above the wall');
    if(z>0&&mark.d>370)keys.push('KeyW');else keys.push('KeyS');
    if(!f.cruise&&z>.90*mark.d&&f.thruster>30&&mark.d>900)keys.push('Tab');
    return input.hold(keys,f.keys);
  }
  if(ctx.opt['home-gate']||s.p?.sortie){
    await replenishEscort(ctx,s);
    const a=s.p.sortie;
    if(!a||a.phase==='guard'&&!a.marked)return input.hold([],f.keys);
    if(a.phase==='guard'){
      const guards=s.contacts.filter(c=>c.hostile&&c.mission);
      if(guards.some(c=>c.id===f.objective))return fight(ctx,s,guards);
      return input.hold([],f.keys);
    }
    await leaveCombat(ctx,s);
    if(f.mouseFlight)return input.tap('Space','release the helm for Alpha');
    return navigate(ctx,s);
  }
  if(s.p?.lift?.arrival&&!s.p.lift.docked)return input.hold([],f.keys);
  if(ctx.opt['lighter-escort']){
    await replenishEscort(ctx,s);
    const a=s.p.lift;
    if(!a)return input.hold([],f.keys);
    return navigate(ctx,s);
  }
  if(ctx.opt['juniper-recovery']||ctx.opt['ridge-defense']){
    const a=ctx.opt['ridge-defense']?s.p.defense:s.p.juniper;
    await replenishEscort(ctx,s);
    if(!a)return input.hold([],f.keys);
    if(['homeward','berth'].includes(a.phase)){
      await leaveCombat(ctx,s);
      if(f.mouseFlight)return input.tap('Space','release the helm for Juniper');
      return navigate(ctx,s);
    }
    const guards=s.contacts.filter(e=>e.hostile&&e.mission);
    if(guards.length)return fight(ctx,s,guards);
    await leaveCombat(ctx,s);
    return input.hold([],f.keys);
  }
  if(ctx.opt['cell-escape']&&!['passage','core','coreExit'].includes(s.p.plasma?.phase)){
    const a=s.p.plasma;
    await replenishEscort(ctx,s);
    if(a?.phase==='keel'&&!a.lock){
      // Clear the underside of the lock first. Keep moving under the
      // attack flight until Ward opens a course to the passage.
      if(f.cruise||f.charge>0)return input.hold([],f.keys);
      if(!f.cruiseDisabled&&every(st,'keelCruise',3000))await input.tap('KeyC','clear the lower lock');
      return input.hold(['KeyW','KeyA',...(f.thruster>20&&f.cruiseDisabled?['Tab']:[])],f.keys);
    }
    if(!a||a.lock||a.phase!=='open')return input.hold([],f.keys);
    return navigate(ctx,s);
  }
  if(ctx.opt['cell-chamber']||ctx.opt['cell-escape']){
    const a=s.p.plasma;
    if(a&&every(st,'galleryShot',1300))shot('gallery-'+a.phase,s);
    if(!a||a.lock||s.towing)return input.hold([],f.keys);
    await replenishEscort(ctx,s);
    if(f.mouseFlight)return input.tap('Space','release the helm for the vent');
    if(a.phase==='core'&&s.contacts.some(c=>c.id===f.objective&&c.tractor)){
      if(every(st,'lastB',1500))await input.tap('KeyB','recover the live cell');
      return input.hold([],f.keys);
    }
    return navigate(ctx,s);
  }
  if(ctx.opt['shell-feeds']){
    await replenishEscort(ctx,s);
    const feeds=s.contacts.filter(c=>c.hostile&&/^Lair shield generator /.test(c.name));
    if(feeds.length&&s.p.plasma?.phase==='feeds')return fight(ctx,s,feeds);
    await leaveCombat(ctx,s);
    return input.hold([],f.keys);
  }
  if(ctx.opt['plasma-survey']){
    const a=s.p.plasma;
    if(a?.contact)await replenishEscort(ctx,s);
    if(!a||!a.heard.includes('flank')||a.contact){
      if(a&&every(st,'watchCamera',2600))shot('carrier-departure',s);
      return input.hold([],f.keys);
    }
    return navigate(ctx,s);
  }
  if(ctx.opt['carrier-return']){
    const a=s.p.dispatchWing;
    if(!a||a.waiting||!a.heard.includes('homePursuit'))return input.hold([],f.keys);
    if(a.phase==='reveal'&&every(st,'revealCamera',1700))shot('night-ferry-reveal',s);
    if(a.phase==='challenge'){
      const flight=s.contacts.filter(c=>c.mission&&c.hostile&&c.d<1800&&!c.name.startsWith('CNS '));
      if(flight.length)return fight(ctx,s,flight);
    }
    await leaveCombat(ctx,s);
    if(f.mouseFlight)return input.tap('Space','release the helm for recovery');
    await replenishEscort(ctx,s);
    if(a.phase==='pursuit'||a.phase==='berth')return navigate(ctx,s);
    return input.hold([],f.keys);
  }
  if(ctx.opt['ward-outbound']){
    const a=s.p.dispatchWing;
    if(!a||a.phase==='start'||a.phase==='run'&&!a.heard.includes('wakeLights'))return input.hold([],f.keys);
    if(a.phase==='sacrifice'){
      await leaveCombat(ctx,s);
      if(every(st,'gateCamera',2200))shot('greyfin-last-watch',s);
      return input.hold([],f.keys);
    }
    if(a.phase==='blockade'||a.phase==='evacuate'){
      const pursuit=s.contacts.filter(c=>c.mission&&c.hostile&&c.d<2600&&
        /^(?:(?:West|North|High) gate watch|Ward patrol|Ward pursuit|Choir pursuit) /.test(c.name));
      if(pursuit.length)return fight(ctx,s,pursuit);
    }
    await leaveCombat(ctx,s);
    if(f.mouseFlight)return input.tap('Space','release the helm for the passage');
    await replenishEscort(ctx,s);
    if(a.phase==='run'||a.phase==='open')return navigate(ctx,s);
    return input.hold([],f.keys);
  }
  if(ctx.opt['gate-watch']||ctx.opt['prison-inbound']){
    const a=s.p.dispatchWing;
    if(!a||a.waiting||a.phase==='start')return input.hold([],f.keys);
    if(a.phase==='prototypes'&&!a.heard.includes('fenceBreak'))return input.hold([],f.keys);
    if(a.phase==='prototypes'||a.phase==='codes'){
      const defenders=s.contacts.filter(c=>c.mission&&c.hostile&&
        (/^(Frostline gate watch|Directorate trials flight) /.test(c.name)||
          a.phase==='codes'&&/^Frostline (relief|gate platform) /.test(c.name)&&c.d<2000));
      if(defenders.length)return fight(ctx,s,defenders);
    }
    await leaveCombat(ctx,s);
    if(f.mouseFlight)return input.tap('Space','release the helm after the gate watch');
    await replenishEscort(ctx,s);
    if(['prototypes','codes'].includes(a.phase))return input.hold([],f.keys);
    return navigate(ctx,s);
  }
  if(ctx.opt['frostline-convoy']){
    if(s.p.dispatchWing?.phase==='fence'&&every(st,'sternShot',1800))shot('greyfin-turn',s);
    await replenishEscort(ctx,s);
    if(f.mouseFlight)return input.tap('Space','release the helm for Greyfin');
    if(s.p.dispatchWing?.phase!=='muster'||f.autoMode==='formation')return input.hold([],f.keys);
    return navigate(ctx,s);
  }
  if(ctx.opt['receiver-watch']){
    const a=s.p.dispatchWing;
    if(!a||['start','reception','confirmation','muster'].includes(a.phase))return leaveCombat(ctx,s);
    const ships=s.contacts.filter(c=>c.hostile&&c.mission&&/^Receiver intercept /.test(c.name));
    const receiver=s.contacts.find(c=>c.hostile&&c.name==='Wake-tracking gas collector');
    if(a.phase==='scramble'){
      if(ships.length)return fight(ctx,s,ships);
      if(receiver&&receiver.d<1600)return fight(ctx,s,[receiver]);
    }
    await leaveCombat(ctx,s);
    if(f.mouseFlight)return input.tap('Space','reacquire the receiver');
    await replenishEscort(ctx,s);
    return navigate(ctx,s);
  }
  if(ctx.opt['vigil-launch']||ctx.opt['inner-fold']){
    const a=s.p.dispatchWing;
    if(!a||a.phase==='start'||a.waiting)return input.hold([],f.keys);
    return navigate(ctx,s);
  }
  if(ctx.opt['night-ferry']){
    await replenishEscort(ctx,s);
    const a=s.p.ferry;
    if(!a||a.phase!=='berth'||a.waiting)return input.hold([],f.keys);
    return navigate(ctx,s);
  }
  if(ctx.opt['forge-yard']&&s.p.yard?.phase==='attack'){
    const a=s.p.yard;
    const targets=s.contacts.filter(c=>c.hostile&&c.mission&&(!a.first?/^Experimental battleship /.test(c.name):!/^Experimental battleship /.test(c.name)));
    if(targets.length)return fight(ctx,s,targets);
    return input.hold([],f.keys);
  }
  if(ctx.opt['forge-lights']||ctx.opt['forge-yard']){
    await leaveCombat(ctx,s);
    if(f.mouseFlight)return input.tap('Space','follow the survey lights');
    await replenishEscort(ctx,s);
    if(!s.p.yard||s.p.yard.waiting||f.autoMode==='formation')return input.hold([],f.keys);
    return navigate(ctx,s);
  }
  if(ctx.opt['amber-rest']){
    const a=s.p.press;
    if(!a)return input.hold([],f.keys);
    if(a.broken&&a.phase!=='berth'){
      const attackers=s.contacts.filter(c=>c.hostile&&c.mission&&/^Directorate (heavy|reserve) /.test(c.name));
      if(attackers.length)return fight(ctx,s,attackers);
    }
    await leaveCombat(ctx,s);
    if(f.mouseFlight)return input.tap('Space','hand back to the print works approach');
    await replenishEscort(ctx,s);
    return navigate(ctx,s);
  }
  if(ctx.opt['juniper-ring']){
    const a=s.p.kettle;
    if(!a||a.phase==='start'||a.waiting)return input.hold([],f.keys);
    return navigate(ctx,s);
  }
  if(ctx.opt['tin-kettle']){
    const a=s.p.kettle;
    if(!a||a.phase==='start'||a.phase==='inspect'&&a.hailed)return input.hold([],f.keys);
    return navigate(ctx,s);
  }
  if(ctx.opt['eisenmark-ring']){
    if(!s.p.inbound?.deployed)return input.hold([],f.keys);
    return navigate(ctx,s);
  }
  if(ctx.opt['veil-fleet']||s.p?.veil?.recalled){
    const r=s.p.veil;
    if(!r||r.waiting||!r.formed&&!r.recalled)return input.hold([],f.keys);
    if(r.engaged&&!r.recalled){
      const ships=s.contacts.filter(c=>c.mission&&c.hostile);
      if(ships.length)return fight(ctx,s,ships);
    }
    await leaveCombat(ctx,s);
    if(f.mouseFlight)return input.tap('Space','return to the passage bearing');
    await replenishEscort(ctx,s);
    return navigate(ctx,s);
  }
  if(ctx.opt['veil-departure']){
    const r=s.p.veil;
    if(!r?.formed||r.waiting||r.leg!=='kesselDepart')return input.hold([],f.keys);
    return navigate(ctx,s);
  }
  if(ctx.opt['silver-lift']){
    const r=s.p.channel;
    if(!r?.marked||r.waiting||r.inside)return input.hold([],f.keys);
    return navigate(ctx,s);
  }
  if(ctx.opt['spire-arrival']){
    const r=s.p.spire;
    if(!r?.inbound&&!r?.permit)return input.hold([],f.keys);
    return navigate(ctx,s);
  }
  if(ctx.opt['heron-escort']){
    const r=s.p.heron;
    const targets=s.contacts.filter(c=>c.hostile&&c.mission);
    if(r?.phase==='intercept'&&targets.length)return fight(ctx,s,targets);
    await leaveCombat(ctx,s);
    if(!r||r.waiting)return input.hold([],f.keys);
    if(f.mouseFlight)return input.tap('Space','release helm to rejoin Glass Heron');
    return navigate(ctx,s);
  }
  if(ctx.opt['quiet-landing']){
    const r=s.p.heartwater;
    if(!r?.marked)return input.hold([],f.keys);
    const pods=s.contacts.filter(c=>c.mission&&c.kind==='salvage'&&c.name.includes('escape pod'));
    if(!r.requestPending&&pods.some(c=>c.tractor)&&every(st,'rescuePod',1300))await input.tap('KeyB','recover the bridge crew');
    if(r.weapons&&r.confirmed&&r.phase!=='release'){
      const targets=s.contacts.filter(c=>c.hostile&&c.mission&&(!r.six||c.name.includes('yard battery')));
      if(targets.length)return fight(ctx,s,targets);
    }
    await leaveCombat(ctx,s);
    if(r.phase==='release')return input.hold([],f.keys);
    const watch=s.contacts.find(c=>c.id===f.objective&&c.kind==='beacon');
    if(watch&&watch.d<640&&f.focus===watch.id){
      if(r.watchAction!==null&&every(st,'signalWatch',1500))await input.tap('KeyO',r.watchAction||'contact the night watch');
      return;
    }
    if(r.confirmed)return input.hold([],f.keys);
    return navigate(ctx,s);
  }
  if(ctx.opt['serpent-flight']){
    const r=s.p.serpents;
    if(!r?.marked||r.waiting||r.pilotOut&&!r.diverted||r.met&&!r.hole)return input.hold([],f.keys);
    return navigate(ctx,s);
  }
  if(ctx.opt['slate-arrival']){
    if(!s.p.slate?.course)return input.hold([],f.keys);
    if(f.mouseFlight)return input.tap('Space','release helm for Slate Landing');
    return navigate(ctx,s);
  }
  if(ctx.opt['azure-crossing']){
    const a=s.p.coast;
    if(!a||a.waiting||s.m.step!==11&&!a.course)return input.hold([],f.keys);
    return navigate(ctx,s);
  }
  if(ctx.opt['verdant-flight']){
    const v=s.p.verdant;
    if(!v||v.waiting)return input.hold([],f.keys);
    if(v.phase==='fleet'&&v.battle&&!v.victory){
      const threats=s.contacts.filter(q=>q.mission&&q.hostile);
      if(threats.length)return fight(ctx,s,threats);
    }
    await leaveCombat(ctx,s);
    if(f.mouseFlight)return input.tap('Space','resume the passage with Shear');
    await replenishEscort(ctx,s);
    if(s.m.step===5&&(v.phase==='start'&&!v.course||v.phase==='fleet')||
        s.m.step===6&&!v.marked)return input.hold([],f.keys);
    return navigate(ctx,s);
  }
  if(ctx.opt['cedar-flight']){
    const c=s.p.cedar;
    if(!c||c.waiting)return input.hold([],f.keys);
    if(c.phase==='rearguard'){
      const threats=s.contacts.filter(q=>q.mission&&q.hostile&&q.name.startsWith('Construction lane gunboat'));
      if(threats.length)return fight(ctx,s,threats);
    }
    await leaveCombat(ctx,s);
    if(f.mouseFlight)return input.tap('Space','release helm for the ice passage');
    await replenishEscort(ctx,s);
    if(s.m.step===2&&(c.phase==='start'&&!c.lane||c.phase==='approach'&&!c.outbound||
        c.phase==='divert'&&c.inspected&&!c.construction||c.phase==='rearguard')||
        s.m.step===3&&!c.marked)return input.hold([],f.keys);
    return navigate(ctx,s);
  }
  if(ctx.opt['drift-gate']){
    const d=s.p.drift;
    if(!d||d.waiting)return input.hold([],f.keys);
    if(d.phase==='pit'&&d.watch||d.phase==='blockade'&&d.attack&&!d.cleared){
      const threats=s.contacts.filter(c=>c.hostile&&c.mission);
      if(threats.length)return fight(ctx,s,threats);
    }
    await leaveCombat(ctx,s);
    if(f.mouseFlight)return input.tap('Space','release helm for the convoy');
    if(d.phase==='pit'||d.phase==='blockade'&&!d.cleared)return input.hold([],f.keys);
    return navigate(ctx,s);
  }
  if(ctx.opt['shop-key']){
    const k=s.p.shop;
    if(k.phase==='agents'&&!k.withdrawing){
      const threats=s.contacts.filter(c=>c.hostile&&c.mission);
      if(threats.length)return fight(ctx,s,threats);
    }
    await leaveCombat(ctx,s);
    return input.hold([],f.keys);
  }
  if(ctx.opt['quill-home']){
    const c=s.p.inbound;
    if(c?.relay&&!c.pad)return input.hold([],f.keys);
    return navigate(ctx,s);
  }
  if(ctx.opt['long-measure']){
    if(s.p.convoy?.queued)return input.hold([],f.keys);
    const threats=s.contacts.filter(c=>c.hostile&&c.mission);
    if(threats.length)return fight(ctx,s,threats);
    await leaveCombat(ctx,s);
    if(f.mouseFlight)return input.tap('Space','resume the Long Measure escort');
    return navigate(ctx,s);
  }
  if(ctx.opt['bell-approach']){
    if(s.m?.step===3&&s.p.mine?.phase==='battle'){
      const threats=s.contacts.filter(c=>c.hostile&&c.mission);
      if(threats.length)return fight(ctx,s,threats);
      return leaveCombat(ctx,s);
    }
    await leaveCombat(ctx,s);
    if(f.mouseFlight)return input.tap('Space','release the helm for Bellwether');
    return navigate(ctx,s);
  }
  // The campaign's own race needs the same helm as the separate heat.
  if((ctx.opt['founders-heat']||s.m?.kind==='wagerRace')&&s.p?.heat)return flyFoundersHeat(ctx,s);
  if(ctx.opt['hollis-visit']||(!s.m&&s.p?.wager?.course&&f.objective!=null)){
    if(s.p.wager?.playing)return;
    await replenishEscort(ctx,s);
    if(f.mouseFlight)return input.tap('Space','release helm for the Wager route');
    return navigate(ctx,s);
  }
  if(ctx.opt['crew-patrol']){
    if(s.p.patrol&&!s.p.patrol.active&&!s.p.patrol.closing)return plotContract(ctx,s,'patrol');
    if(s.contacts.some(c=>c.kind==='salvage'&&c.tractor)&&every(st,'lastB',1500))await input.tap('KeyB','recover nearby salvage');
    if(st.paid||s.p.patrol?.closing){
      await leaveCombat(ctx,s);
      if(!s.p.wager.playing&&!s.p.wager.called&&await loot(ctx,s))return;
      return input.hold(f.throttle>.05?['KeyS']:[],f.keys);
    }
  }
  if(ctx.opt.payroll&&s.p.custody)return payrollFlight(ctx,s);
  if((ctx.opt['sable-recovery']||ctx.opt['silver-contract'])&&s.m?.kind==='terminalClosing'){
    await leaveCombat(ctx,s);
    return input.hold([],f.keys);
  }
  if((ctx.opt['low-water']||ctx.opt['sable-recovery']||ctx.opt['silver-contract'])&&s.p.freight){
    const job=s.p.freight,target=s.contacts.find(c=>c.id===f.objective);
    if(job.phase==='log'&&target&&target.id===f.focus&&target.d<520){
      if(every(st,'readLog',1200))await input.tap('KeyO','read the freight register');
      return;
    }
    if(job.phase==='log'||job.phase==='trail')return plotContract(ctx,s,job.phase);
    if(job.phase==='intercept'&&target&&target.id===f.focus){
      if(!job.identified&&target.d<700){
        await input.hold([],f.keys);
        if(every(st,'readSeal',800))await input.tap('KeyO','identify the cases');
        return;
      }
      if(job.identified&&target.d<900&&(target.shield===0||!s.contacts.some(c=>c.name==='Tern Nine'))){
        await input.hold([],f.keys);
        if(every(st,'hailCarrier',800))await input.tap('KeyP','request a handover');
        return;
      }
    }
    if(job.phase==='pickup'||job.phase==='return'){
      await leaveCombat(ctx,s);
      if(f.mouseFlight)return input.tap('Space','hands off for recovery');
      if(job.phase==='return'&&(f.localCourse||f.autoMode!=='dock'||f.auto!==f.objective)&&(!target||target.d>3200))return plotContract(ctx,s,'return');
      if(job.phase==='pickup'&&target?.tractor){
        if(every(st,'pullCases',1300))await input.tap('KeyB','bring the cases aboard');
        return;
      }
      return navigate(ctx,s);
    }
  }
  if(ctx.opt['crew-return']){
    if(st.crewMail||s.p.wager.playing)return;
    await replenishEscort(ctx,s);
    if(f.mouseFlight)return input.tap('Space','leave manual flight');
  }
  if(st.patrolPaid){
    await leaveCombat(ctx,s);
    if(f.mouseFlight)return input.tap('Space','release helm for the harbour');
  }
  if(ctx.opt['quay-post']||ctx.opt['crew-return']||ctx.opt['greyfin-letter']||st.patrolPaid){
    const port=s.contacts.find(e=>e.id===f.focus&&e.name===(ctx.opt['greyfin-letter']?'Manhattan':ctx.opt['spire-mail']?'Kyoto Base':st.patrolPaid?'Kyushu':'Stokes Mining Station'));
    if(f.autoMode==='dock')return;
    if(port&&(f.localCourse||port.d<3000)&&every(st,'postDock',2000))return input.tap('F3','request a berth at the home port');
    if(!f.localCourse&&every(st,'postMap',2500))return input.tap('KeyM','plot a local course');
    return;
  }
  if(ctx.opt['tobin-home']&&s.p?.senetHome){
    const d=s.p.senetHome;
    if(s.m?.kind==='dock')return navigate(ctx,s);
    if(!d.marked||d.phase==='orbit')return;
    if(d.open)return navigate(ctx,s);
    if(f.objective==null||f.auto===f.objective||!every(st,'homeRing',1500))return;
    return input.tap(f.focus===f.objective?'F2':'KeyN','approach relay three');
  }
  if(ctx.opt['amber-crossing']&&s.p?.amber){
    const d=s.p.amber;
    if(d.phase==='guide'&&ctx.opt['compare-calls']){
      if(!every(st,'openRecorder',900))return;
      const key=['flightcmd:log','console:Ship','console:Helm'].map(a=>s.buttons.find(b=>b.action===a&&b.hit&&!b.disabled)).find(Boolean);
      if(key&&await input.click(key,'open pilot log'))ledger.event(s,'press',key.label);
      return;
    }
    if(d.phase!=='battle'||d.secure){
      await leaveCombat(ctx,s);
      st.lootUntil=0;
      await input.hold([],f.keys);
      if(d.phase==='hole')return navigate(ctx,s);
      // Fly toward the rendezvous fixes without attempting to enter the
      // lane or jump ahead of the survey crew. Let Voll make the pass.
      if(d.phase==='start'&&d.route||d.phase==='guide'){
        const fix=f.objective;
        if(fix==null||f.auto===fix||!every(st,'amberFix',1500))return;
        if(f.focus!==fix)return input.tap('KeyN','select the rendezvous');
        await input.tap('F2','approach the rendezvous');
      }
      return;
    }
  }
  if(s.p?.assault){
    const d=s.p.assault;
    if(d.phase==='start'&&d.age<11)return;
    if(d.phase==='clear'||d.phase==='hole'){
      await leaveCombat(ctx,s);
      st.lootUntil=0;
      await input.hold([],f.keys);
      if(d.released||d.phase==='hole'&&s.plate?.cap==='F2'&&s.plate.shown)return navigate(ctx,s);
      return;
    }
  }
  if(ctx.opt['wick-flight']&&s.m?.kind==='expedition'&&s.p?.dig?.escape){
    // The freighter needs a route out, even when there are endless
    // reinforcements. Leave Kade's automatic formation intact in the ice.
    await replenishEscort(ctx,s);
    if(s.p.dig.phase==='start'&&s.p.dig.route)return navigate(ctx,s);
    await input.hold([],f.keys);
    return;
  }
  if(ctx.opt['four-birthdays']&&!s.p.birthday.active&&(f.localCourse||f.auto!=null||st.awaitingBerth))return;
  if(ctx.opt['office-log']||ctx.opt['four-birthdays']&&!s.p.birthday.active){
    if(!every(st,'openNotebook',900))return;
    const key=['flightcmd:notebook','console:Ship','console:Helm'].map(a=>s.buttons.find(b=>b.action===a&&b.hit&&!b.disabled)).find(Boolean);
    if(key&&await input.click(key,'inspect the sorting office'))ledger.event(s,'press',key.label);
    return;
  }
  if((ctx.opt['dead-letters']||ctx.opt['silver-contract']||ctx.opt['spire-contract']||ctx.opt['coast-contract'])&&s.m?.kind==='bounty'&&s.contacts.some(c=>c.id===f.objective&&c.kind==='waypoint')){
    return plotContract(ctx,s,ctx.opt['silver-contract']?'silver':ctx.opt['spire-contract']?'spire':ctx.opt['coast-contract']?'coast':'mail');
  }
  if(ctx.opt['greyhaven-home']&&s.p.tobin)return navigate(ctx,s);
  if(ctx.opt['lantern-sortie']&&s.p.raid){
    const raid=s.p.raid;
    const threats=s.contacts.filter(c=>c.kind==='enemy'&&c.mission&&c.hostile);
    if(raid.battle&&!raid.split&&threats.length)return fight(ctx,s,threats);
    await leaveCombat(ctx,s);
    if(f.mouseFlight&&every(st,'lastSpace',700))return input.tap('Space','centre the helm');
    if(raid.split)return navigate(ctx,s);
    // Kade launches after Rook. Wait clear of the doors until the two pairs close.
    await input.hold(f.throttle>.05?['KeyS']:[],f.keys);
    return;
  }
  if(ctx.opt['wayfarer-rescue']&&s.p.ice){
    const u=s.p.ice;
    if(u.approach){
      if(ctx.opt['answer-lamp']&&u.light&&!u.answered){
        const lamp=s.buttons.find(b=>b.action==='sensorcmd:BracketRight'&&b.hit&&!b.disabled);
        if(lamp&&every(st,'signalSent',1000)){
          await shot('answer-lookout',s);
          if(await input.click(lamp,'answer the hoist lamp'))ledger.event(s,'press',lamp.label);
          return;
        }
      }
      if(u.waiting||s.p.queued)return;
      return navigate(ctx,s);
    }
    if(!u.hail)return navigate(ctx,s);
    if(!u.battle)return;
    const hunters=s.contacts.filter(c=>c.mission&&c.kind==='enemy'&&c.hostile);
    if(!u.departure&&hunters.length)return fight(ctx,s,hunters);
    await leaveCombat(ctx,s);
    if(f.mouseFlight&&every(st,'lastSpace',700))return input.tap('Space','return to the escort course');
    await input.hold(f.throttle>.05?['KeyS']:[],f.keys);
    return;
  }
  if(ctx.opt['beckford-flight']&&s.p.collector){
    // Kade holds still to talk. Break formation when the attack starts,
    // keep moving around the collar, then lead her to the gate.
    await replenishEscort(ctx,s);
    const wing=s.contacts.find(c=>c.id===f.objective&&SHIP.includes(c.kind));
    if(wing&&s.p.collector.attack&&!s.p.collector.lost){
      if(f.auto!=null){
        const manual=s.buttons?.find(b=>b.action==='sensorcmd:manual'&&b.hit&&!b.disabled);
        // Continue can restore the autopilot a frame before the glass controls.
        st.formationSeen??=now;
        if(!manual&&s.buttons&&now-st.formationSeen<800)return;
        if(!every(st,'breakAway',1000))return;
        if(manual){
          await shot('break-formation',s);
          if(await input.click(manual,'break formation'))ledger.event(s,'press',manual.label);
        }else{
          say('No formation switch in reach. Using Escape.');
          await input.tap('Escape','break formation under fire');
        }
        return;
      }
      delete st.formationSeen;
      const [x,y,z]=wing.local,keys=['KeyW'];
      // Fly a wide circuit. Turn in before the 2.5 km escort warning.
      if(wing.d>1500)st.turnBack=true;
      if(wing.d<850)st.turnBack=false;
      if(st.turnBack){
        if(z<0||Math.abs(x)>wing.d*.15)keys.push(x>0?'ArrowRight':'ArrowLeft');
        if(Math.abs(y)>wing.d*.15)keys.push(y>0?'ArrowUp':'ArrowDown');
      }
      keys.push(Math.floor(now/1900)%2?'KeyA':'KeyD');
      if(f.thruster>35&&f.lastHitAgo<2)keys.push('Tab');
      await input.hold(keys,f.keys);
      return;
    }
    if(s.p.collector.waiting||s.p.queued)return;
    return navigate(ctx,s);
  }
  if(s.m?.kind==='escapeCordon'){
    const phase=s.p.cordon,flag=s.contacts.find(c=>c.id===f.objective&&c.name==='CNS Resolute');
    if(phase==='rescue'&&flag&&!s.p.distress&&flag.d<1200&&flag.hostile)return fight(ctx,s,[flag]);
    await leaveCombat(ctx,s);
    if(f.mouseFlight){if(every(st,'lastSpace',700))await input.tap('Space','return to the escape course');return}
    await replenishEscort(ctx,s);
    if(ctx.opt['hearth-escape']==='boats'&&['rescue','academy'].includes(phase)&&s.p.boats>s.p.recovered){
      if(s.p.boatTow)return;
      const boat=s.contacts.find(c=>c.id===f.focus&&c.name.startsWith('Resolute · lifeboat'));
      if(!boat){
        if(!every(st,'openCradle',650))return;
        const b=['flightcmd:lifeboat','console:Nav','console:Helm'].map(action=>s.buttons.find(b=>b.action===action&&b.hit)).find(Boolean);
        if(!b)throw Error('No rescue cradle control');
        if(b.action==='flightcmd:lifeboat')await shot('lifeboat-console',s);
        if(await input.click(b,'locate lifeboat'))ledger.event(s,'press',b.label);
        return;
      }
      if(boat.d<1430){
        if(every(st,'boatTractor',1100)){
          ledger.event(s,'rescue',boat.name+' at '+Math.round(boat.d)+' m');
          await input.tap('KeyE','bring in '+boat.name);
        }
      }else if(f.auto!==boat.id&&every(st,'boatCourse',1800))await input.tap('F2','approach '+boat.name);
      return;
    }
    if(phase==='rescue'&&s.p.distress)return;
    if(phase==='siege'&&flag&&flag.d<800){
      if(f.auto!=null&&every(st,'lastEsc',1300))await input.tap('Escape','hold near the flagship');
      else await input.hold(f.throttle>.05?['KeyS']:[],f.keys);
      return;
    }
    return navigate(ctx,s);
  }
  if(ctx.opt['pale-relief']&&((ctx.opt['pale-relief']==='ahead'&&s.m?.kind==='cruiserRun')||(s.p.rescue&&!s.m))){
    const port=s.contacts.find(c=>c.name==='Willard Research Station');
    if(!port)throw Error('No Pale Reach contact');
    if(f.auto===port.id||f.dockingWait!=null)return;
    if(every(st,'openLab',2000))await input.tap('KeyL','open station contacts');
    return;
  }
  if(ctx.opt['pale-relief']&&s.m?.kind==='standDown'){
    await leaveCombat(ctx,s);
    if(s.p.queued)return;
    if(!s.contacts.some(c=>c.id===f.objective&&c.kind==='station'))return;
    if(f.focus!==f.objective)return input.tap('KeyN','select Pale Reach');
    if(every(st,'requestLab',2000))await input.tap('F3','request a repair berth');
    return;
  }
  if((ctx.opt['until-pale-diversion']||ctx.opt['pale-relief'])&&s.m?.kind==='cruiserRun')return navigate(ctx,s);
  if(ctx.opt['kade-return']&&s.m?.kind==='returnPatrol'){
    if(s.p.crossing==='hails'){
      if(ctx.opt['challenge-patrol']&&(!ctx.opt['listen-clocks']||s.p.sampled===3)){
        const patrol=s.contacts.find(c=>c.mission&&c.id===f.objective&&c.name.startsWith('Directorate flight · '));
        if(!patrol)return;
        const helm=s.buttons.find(b=>b.action==='resumeflightview'&&b.hit);
        if(helm)return deskControl(ctx,s,helm.action,'challenge');
        if(patrol.id!==f.focus)return input.tap('KeyN','select the patrol');
        return fight(ctx,s,[patrol]);
      }
      if(ctx.opt['listen-clocks']){
        const pulse=s.buttons.find(b=>b.action?.startsWith('sync:')&&b.hit&&!b.disabled);
        if(pulse&&every(st,'clockSample',400)&&await input.click(pulse,'sample clock'))ledger.event(s,'press',pulse.label+' ['+pulse.action+']');
      }
      return;
    }
    if(['crossing','report'].includes(s.p.crossing)){
      await leaveCombat(ctx,s);
      if(s.p.queued||!s.contacts.some(c=>c.id===f.objective&&c.name==='California Minor'))return;
      if(f.focus!==f.objective)return input.tap('KeyN','select Copper Reach');
      if(every(st,'requestMoon',2000))await input.tap('F3','request Copper Reach landing');
      return;
    }
  }
  if(ctx.opt['scan-iona']&&!s.p.scanned&&s.p.passage?.startsWith('travel-')){
    const scan=s.buttons.find(b=>b.action==='carrierscan'&&b.hit&&!b.disabled);
    if(scan)return deskControl(ctx,s,scan.action,'manifest');
    const orders=s.buttons.find(b=>b.hit&&b.action==='deckpage:orders'&&b.pressed==='false');
    if(orders)return deskControl(ctx,s,orders.action,'manifest');
  }
  if(ctx.opt['berth-inquiry']||ctx.opt['pale-work']||ctx.opt['tide-board']){
    if(ctx.opt['berth-inquiry']&&s.p?.fenn?.inquiry&&!s.m)return;
    if(s.m?.kind==='fieldSurvey'&&await checkClocks(ctx,s))return;
  }
  const address=f.objective??f.route;
  const crossing=(ctx.opt['observe-witness']||ctx.opt['relay-clearance'])&&s.m?.kind==='witness';
  if(crossing&&s.p.system==='California'){
    if(ctx.opt['relay-clearance']){
      const link=s.buttons.find(b=>b.hit&&!b.disabled&&['rell:join','rell:file'].includes(b.action));
      if(link&&every(st,'civilianLink',1500))await deskControl(ctx,s,link.action,'relay');
    }
    return;
  }
  if(ctx.opt['hearth-ledger']&&!s.p.apronCourse)return;
  const errand=!s.m&&(ctx.opt['hearth-ledger']&&s.p.apronCourse||ctx.opt['fenn-visit']&&s.p?.fenn?.course||ctx.opt['hearth-return']&&s.p?.kade||ctx.opt['voss-visit']&&s.p?.quillRoute);
  if((errand||crossing||(ctx.opt['four-birthdays']||ctx.opt['copper-table'])&&s.m?.kind==='dock')&&address!=null){
    if(f.localCourse){st.chartLeg=s.p.system;return}
    if(st.chartLeg!==s.p.system){
      if(f.focus!==address){if(every(st,'lastN',1250))await input.tap('KeyN','focus plotted address');return}
      st.chartTarget=address;
      if(every(st,'openLocal',1500))await input.tap('KeyM','open local chart for the address');
      return;
    }
  }

  if(s.m?.kind==='boardPrisoner'&&s.plate?.shown&&s.plate.verb==='Accept'&&s.plate.object==='surrender'){
    await leaveCombat(ctx,s);
    await input.hold([],f.keys);
    if(every(st,'takeSurrender',750))await input.tap('KeyP','accept surrender');
    return;
  }
  // A live beacon takes priority over pursuing the remaining escorts.
  // Use the selected tractor only. Other cargo can wait.
  const rescue=(s.m?.kind==='salvage'&&/escape pod/i.test(s.m.text)||s.m?.kind==='boardPrisoner')&&
    s.contacts.find(c=>c.id===f.objective&&c.kind==='salvage');
  if(rescue){
    await leaveCombat(ctx,s);
    st.lootUntil=0;
    if(!rescue.tractor)return navigate(ctx,s);
    await input.hold([],f.keys);
    if(f.focus!==rescue.id){
      if(every(st,'selectPod',1000))await input.tap('KeyN','select live pod');
    }else if(every(st,'collectPod',2500)){
      ledger.event(s,'rescue',rescue.name+' at '+Math.round(rescue.d)+' m');
      await input.tap('KeyE','tractor '+rescue.name);
    }
    return;
  }

  if(ctx.opt['send-forecast']&&ctx.opt['weather-run']&&s.m?.kind==='dock'&&!st.sentPost){
    if(!every(st,'forecastButton',950))return;
    const actions=s.p.post?.early?['console:close']:s.buttons.some(b=>b.action==='post:send')?
      ['post:send']:['console:Receiver','console:Nav','console:Helm'];
    const button=actions.map(a=>s.buttons.find(b=>b.action===a&&b.hit&&!b.disabled)).find(Boolean);
    if(!button){say('Waiting for weather control',s.buttons.filter(b=>/^(console|post):/.test(b.action)).map(b=>b.action+(b.hit?'':'!')));return}
    await shot('forecast-'+button.action.replace(':','-'),s);
    say('forecast',button.action);
    if(await input.click(button,'send forecast')&&button.action==='console:close')st.sentPost=true;
    return;
  }
  // Mission allies that turn hostile (stray fire) are not targets: a pilot knows his own wing.
  // The marked survey pilot resists the order to stop. Ward can disable
  // the ship while we follow, even when we never fire on the civilian.
  const resisting = c=>['order','disable'].includes(s.m?.customs)&&c.id===f.objective&&c.kind==='traffic';
  // Ashby patrol is responsible for civilian traffic as well as its own
  // section. The patrol ships lose their mission flag after handoff.
  const protectedTraffic = c=>s.m?.source==='story'&&s.m.index===1&&c.kind==='traffic';
  const turned = s.contacts.filter(c => c.hostile && (c.mission||c.formerWing||protectedTraffic(c)) && !['enemy','torpedo'].includes(c.kind)&&!resisting(c));
  for (const c of turned) if (!(st.turned ??= new Set()).has(c.name)) { st.turned.add(c.name); ledger.anomaly(s, 'ally-turned-hostile', c.name + ' (' + c.kind + ') is reading hostile at ' + Math.round(c.d) + ' m; the driver will not engage it'); }
  // The warrant card offers Hail, Scan and Tractor only in range.
  // Do not start a fight with a holding flight before identifying it.
  if(s.m?.kind==='boardWarrant'&&!['engage','escape'].includes(s.m.warrant)){
    const helm=s.buttons.find(b=>b.hit&&!b.disabled&&b.action?.startsWith('warranthelm:'));
    await leaveCombat(ctx,s);
    if(helm){
      await input.hold([],f.keys);
      if(every(st,'warrantHelm',1250)){
        ledger.event(s,'warrant',helm.label);
        await input.click(helm,'follow warrant order');
      }
      return;
    }
    if(s.m.warrant==='inspect'&&s.plate?.cap==='O'&&f.focus===f.objective){
      if(every(st,'warrantHelm',1250))await input.tap('KeyO','read the marked drive');
      return;
    }
    return navigate(ctx,s);
  }
  // The same friendly that turned under stray fire keeps its identity after
  // being released from mission duty. Do not pursue it away from the berth.
  const alliedContacts = st.turnedContacts ??= new Set();
  const contactKey = c => [s.p.chapter, s.p.system, c.id, c.name].join('/');
  for (const c of turned) alliedContacts.add(contactKey(c));
  const hostiles = s.contacts.filter(c => c.hostile && !resisting(c) && !alliedContacts.has(contactKey(c))), nearest = hostiles[0];
  let fighting = nearest && (nearest.d < 900 || nearest.mission && nearest.d < 1500 || f.lastHitAgo < 5 && nearest.d < 1900 || st.combat && nearest.d < 2600);
  if(fighting&&st.scopeClearUntil>Date.now()&&f.lastHitAgo>=5&&!hostiles.some(c=>c.id===f.focus))fighting=false;
  // Convoy discipline: on an escort leg the transports leave through the lane with whoever is in
  // formation, so stay on a short leash and only fight what comes to the convoy.
  const ward = s.contacts.find(c => c.id === f.objective);
  // Keep the plotted crossing when only local traffic is firing. A hostile
  // port's whole merchant fleet can otherwise draw us off the route.
  if(fighting && PASSAGE.includes((ward??s.contacts.find(c=>c.id===address))?.kind) &&
    hostiles.every(c=>c.kind==='traffic'&&!c.mission)){
    await leaveCombat(ctx,s);
    return navigate(ctx,s);
  }
  // When the plate puts a crossing, a berth or a marked course ahead of the
  // ships in pursuit, leave.
  if(fighting&&s.m&&[...PASSAGE,...PORT,'waypoint'].includes(ward?.kind)&&(f.auto===ward.id&&f.autoMode==='dock'||s.plate?.shown&&
    (s.plate.cap==='F3'||s.plate.cap==='N'&&s.plate.verb==='Select'&&f.focus!==ward.id||
      s.plate.cap==='F2'&&!/^(Track|Target|Close|Fire|Keep)/.test(s.plate.verb||'')||f.auto===ward.id&&s.plate.verb==='Hold course'))){
    await leaveCombat(ctx,s);
    if(f.mouseFlight){if(every(st,'lastSpace',700))await input.tap('Space','release the helm for the crossing');return}
    return navigate(ctx,s);
  }
  if(ctx.opt['sable-escort']&&s.p.passage==='fight-4'&&ward?.hostile&&ward.mission){
    // Hold the convoy's position while the marked attackers close. Chasing
    // the first distant contact leaves the transport alone at the depot.
    if(ward.d>1150){
      await input.hold(f.throttle>.1?['KeyS']:[],f.keys);
      if((f.auto!=null||f.cruise)&&every(st,'lastEsc',900))await input.tap('Escape','stay with the carriers');
      return;
    }
    fighting=true;
  }
  if (s.m && ['escort', 'escape'].includes(s.m.kind) && ward && !ward.hostile && SHIP.includes(ward.kind)) {
    if (ward.d > 330) st.rejoin = true; else if (ward.d < 140) st.rejoin = false;
    if (st.rejoin || !nearest || nearest.d > 520) { if (fighting && st.rejoin && every(st, 'rejoinLog', 15000)) { say('convoy leash · breaking off to rejoin', ward.name, Math.round(ward.d) + ' m'); ledger.event(s, 'rejoin', 'broke off combat to rejoin ' + ward.name + ' at ' + Math.round(ward.d) + ' m'); } fighting = false; }
  } else st.rejoin = false;
  // A signal the order asks for can end the fight. Once the plate has offered
  // it, send it from inside its range before turning back to the guards.
  if(fighting&&s.m){
    if(s.plate?.shown&&s.plate.cap==='O'&&f.objective!=null)st.signal=f.objective;
    const mark=st.signal===f.objective&&s.contacts.find(c=>c.id===st.signal&&c.kind==='beacon');
    if(mark&&mark.d<640){
      if(!every(st,'signalKey',500))return;
      return input.tap(f.focus===mark.id?'KeyO':'KeyN',f.focus===mark.id?s.plate?.verb||'signal':'select the signal');
    }
  }
  if (fighting) { await fight(ctx, s, hostiles); return; }
  await leaveCombat(ctx, s);
  if (await loot(ctx, s)) return;
  if (f.mouseFlight) { if (every(st, 'lastSpace', 700)) await input.tap('Space', 'mouse flight off'); return; }
  await navigate(ctx, s);
}

// Follow the selected hoop and compensate for lateral drift. The
// observation contains the pilot's speed and the current sight bearing.
async function flyFoundersHeat(ctx,s){
  const {state:st,input,W,H}=ctx,f=s.f,r=s.p.heat;
  const goal=s.contacts.find(e=>e.id===f.objective);
  if(r.phase!=='lap'){
    await input.hold([],f.keys);
    if(f.mouseFlight)return input.tap('Space','release the racing helm');
    if(r.phase==='grid'||r.phase==='retry'||r.phase==='won'&&r.clear)return navigate(ctx,s);
    return;
  }
  if(!goal||goal.kind!=='ring')return;
  if(!f.mouseFlight){
    await input.move(W/2,H/2);
    if(every(st,'raceHelm',750))await input.tap('Space','race helm');
    return;
  }
  const miss=r.missed===r.passed&&goal.axis;
  if(!miss)st.resetGate=null;
  // Return upstream of the scoring plane before turning back into the hoop.
  if(miss&&goal.local.reduce((sum,v,i)=>sum+v*goal.axis[i],0)>215)st.resetGate=goal.id;
  const recover=miss&&st.resetGate!==goal.id;
  // Lead the bend once the current velocity carries us through the aperture.
  const lead=!miss&&goal.d<f.speed*.58&&s.contacts.find(e=>e.id===f.nextRing);
  const aim=lead||goal;
  const [x,y,z]=recover?goal.local.map((v,i)=>v-350*goal.axis[i]):aim.local,[vx,vy]=f.drift;
  if(miss&&(recover||z<0)){
    await input.hold(f.cruise||f.charge||z<0?['KeyS']:['KeyW'],f.keys);
    if(z<0)return input.move(W*(x<0 ? .025 : .975),H/2);
  }else{
    if(f.thruster<2)st.boostCooling=true;
    if(f.thruster>18)st.boostCooling=false;
    await input.hold(f.cruise?[]:st.boostCooling?['KeyW']:['KeyW','Tab'],f.keys);
    if(!f.cruise&&!f.charge&&!f.cruiseDisabled&&every(st,'raceCruise',800))await input.tap('KeyC','engage race cruise');
  }
  const lag=Math.min(.56,aim.d/Math.max(1,f.speed)*.68);
  const yaw=Math.atan2(x-vx*lag,Math.max(35,z)),pitch=Math.atan2(y-vy*lag,Math.max(35,z));
  const axis=a=>Math.sign(a)*Math.min(.95,.055+.945*Math.pow(Math.abs(a)*(f.cruise?3.9:2),1/1.2));
  await input.move(W*(.5+.5*axis(yaw)),H*(.5-.5*axis(pitch/.85)));
}

async function payrollFlight(ctx,s){
  const {input,state:st,shot}=ctx,f=s.f,job=s.p.custody;
  const target=s.contacts.find(c=>c.id===f.objective);
  if(s.p.shield<s.maxShield*.4&&s.p.bats>0&&every(st,'stock',4800))await input.tap('KeyF','restore shields');
  if(s.p.hull<s.maxHull*.55&&s.p.bots>0&&every(st,'bot',4800))await input.tap('KeyG','repair the hull');
  if(job.phase==='lead'&&target?.d<690&&target.id===f.focus){
    if(every(st,'relay',900))await input.tap('KeyO','read the payroll relay');
    return;
  }
  if(job.phase==='contact'){
    if(!target)return;
    if(f.focus!==target.id)return input.tap('KeyN','select the payroll courier');
    if(target.disrupted&&target.d<700){
      await input.hold([],f.keys);
      if(every(st,'terms',650))await input.tap('KeyP','accept surrender with the original');
      return;
    }
    if(f.auto!==target.id&&every(st,'close',1500))await input.tap('F2','pursue the payroll courier');
    if(!target.disrupted&&target.d<1800&&!f.cruise&&!f.charge&&every(st,'interrupt',1350)){
      if(!st.firstPass){st.firstPass=true;shot('runner',s)}
      await input.tap('KeyQ','interrupt the crossing');
    }
    return;
  }
  if(job.phase==='pod'){
    if(!job.sheet)throw Error('Lost the original sheet');
    if(target?.tractor&&f.focus===target.id){
      if(every(st,'recover',800))await input.tap('KeyE','recover the live capsule');
      return;
    }
    return navigate(ctx,s);
  }
  const berth=target&&(PASSAGE.includes(target.kind)||PORT.includes(target.kind));
  if(berth&&(target.d<3200||f.autoMode==='dock'&&f.auto===target.id))return navigate(ctx,s);
  return plotContract(ctx,s,'custody');
}

async function plotContract(ctx,s,task){
  const {state:st,shot,input,say,ledger}=ctx,f=s.f;
  const visible=action=>s.buttons.find(b=>b.hit&&!b.disabled&&b.action===action);
  if(f.localCourse&&!visible('console:close'))return;
  if(!every(st,'mailPlot',800))return;
  const actions=f.localCourse?['console:close']:['flightcmd:intercept','console:Nav','console:Helm'];
  const button=actions.map(visible).find(Boolean);
  if(!button)return;
  if(button.action==='flightcmd:intercept')await shot('plot-'+task,s);
  if(await input.click(button,task+' route')){
    say(task,button.label);
    ledger.event(s,'press',button.label);
  }
}

async function leaveCombat(ctx, s) {
  const { input, state: st, say, ledger, W, H } = ctx;
  if (st.combat) { say('combat over ·', ((Date.now() - st.combat.since) / 1000).toFixed(0) + ' s · hull', Math.round(s.p.hull), 'shield', Math.round(s.p.shield)); ledger.event(s, 'combat-end', 'after ' + ((Date.now() - st.combat.since) / 1000).toFixed(0) + ' s'); st.combat = null; st.lastNav = 0; st.lootUntil = Date.now() + 35000; await input.hold([], s.f.keys); await input.move(W / 2, H / 2); }
}

// After a fight a pilot sweeps up the repair supplies the wrecks dropped (nanobots, shield batteries).
async function loot(ctx, s) {
  const { input, state: st, say, ledger, W, H } = ctx, f = s.f, item = s.loot;
  if (!st.lootUntil || Date.now() > st.lootUntil || !item || item.d > 900 || !ctx.opt['crew-patrol'] && s.p.bots >= 5 && s.p.bats >= 5) { if (st.looting) { st.looting = false; await input.hold([], f.keys); await input.move(W / 2, H / 2); } st.lootUntil = 0; return false; }
  if (!st.looting) { st.looting = true; say('salvage sweep ·', item.name, Math.round(item.d) + ' m'); ledger.event(s, 'salvage', 'flying to ' + item.name + ' at ' + Math.round(item.d) + ' m'); }
  if (item.tractor && every(st, 'lastB', 1500)) await input.tap('KeyB', 'tractor ' + item.name);
  if (f.auto != null || f.cruise || f.charge > 0) { if (every(st, 'lastEsc', 900)) await input.tap('Escape', 'manual flight for salvage'); return true; }
  if (!f.mouseFlight) { if (every(st, 'lastSpace', 700)) await input.tap('Space', 'mouse flight on'); }
  let x, y; const onScreen = item.z > 1 && item.x > .03 && item.x < .97 && item.y > .03 && item.y < .97;
  if (onScreen) { x = item.x * W; y = item.y * H; } else { const [lx, ly] = item.local, n = Math.hypot(lx, ly) || 1; x = W / 2 + lx / n * W * .47; y = H / 2 - ly / n * H * .47; }
  await input.move(x, y);
  const wanted = !onScreen ? .25 : item.d > 220 ? .7 : .3, keys = [];
  if (f.throttle < wanted - .08) keys.push('KeyW'); else if (f.throttle > wanted + .08) keys.push('KeyS');
  await input.hold(keys, f.keys);
  return true;
}

async function fight(ctx, s, hostiles) {
  const { input, state: st, say, shot, ledger, W, H } = ctx, f = s.f, nearest = hostiles[0];
  if (!st.combat) {
    st.combat = { since: Date.now() }; st.fightShot = Date.now();
    const disposition=nearest.hostile?'hostile':'challenged';
    say('CONTACT', hostiles.length, disposition+' ·', nearest.name, '(' + nearest.kind + ', ' + (nearest.faction || 'no faction') + ')', Math.round(nearest.d) + ' m'); shot('fight-first-contact', s); ledger.event(s, 'combat-start', hostiles.length + ' '+disposition+', nearest ' + nearest.name + ' (' + nearest.kind + ', ' + (nearest.faction || 'no faction') + ') at ' + Math.round(nearest.d) + ' m');
  } else if (every(st, 'fightShot', 12000)) shot('fight-mid', s);
  // Reserves, the way a pilot under fire uses them.
  // The patrol leads straight to the cruiser. Keep two shield refills in reserve.
  const saveForClimb=ctx.opt['silver-patrol']&&s.p.hull>.55*s.maxHull;
  if (s.p.shield < .25 * s.maxShield && s.p.bats > (saveForClimb?6:0) && f.lastHitAgo < 6 && every(st, 'lastBat', 5000)) { await input.tap('KeyF', 'shield battery'); ledger.event(s, 'supply', 'shield battery at shield ' + Math.round(s.p.shield)); }
  if (s.p.hull < (saveForClimb?.8:.5) * s.maxHull && s.p.bots > 0 && every(st, 'lastBot', 5000)) { await input.tap('KeyG', 'nanobots'); ledger.event(s, 'supply', 'nanobots at hull ' + Math.round(s.p.hull)); }
  if (s.radio && /incoming missile/i.test(s.radio.line) && every(st, 'lastCm', 2500)) await input.tap('KeyY', 'countermeasure');
  // Select the nearest hostile (R), unless the current hostile selection is still a sensible one.
  const focus = hostiles.find(c => c.id === f.focus);
  if(ctx.opt['dead-letters']&&focus?.mission&&focus.d<450&&every(st,'sortingShot',4000))shot('sorting-office',s);
  if(ctx.opt['dead-letters']&&focus?.mission&&focus.d<1970&&/Scan the platform/i.test(s.dom.objective)&&every(st,'mailScan',1200)){
    await input.tap('KeyO','transmit the forwarding list');
    ledger.event(s,'scan','forwarding list from '+focus.name);
  }
  const readClearance=ctx.opt['pale-patrol']&&!ctx.opt['skip-ferry-scan']||ctx.opt['spire-contract']||ctx.opt['silver-contract'];
  if(readClearance&&focus?.mission&&focus.d<1800&&/Scan a marked ship to warn/i.test(s.dom.objective)&&every(st,'patrolScan',2000)){
    await input.tap('KeyO','read the disputed clearance on '+focus.name);
    ledger.event(s,'scan','clearance on '+focus.name);
  }
  const marked = hostiles.find(c => c.id === f.objective);
  const armor = 'Armored freight depot';
  const order = s.m?.kind==='assault' && ctx.opt['depot-priority'];
  const battery = c => c && /^(West|East) battery$/.test(c.name);
  const fighter = c => c && /^(Rogue scout|Depot guard|Depot relief|Depot reserve) /.test(c.name);
  // R selects the nearest red contact, which can be Ward or a freighter
  // after a bad pass. N still selects the actual remaining attacker.
  const firstRed=s.contacts.find(c=>c.hostile);
  const defend=marked&&(s.m?.customs==='defend'&&
    (/is hitting the/.test(s.dom.objective)||firstRed?.kind!=='enemy')||
    s.m?.kind==='custody'&&/is pursuing Ward/.test(s.dom.objective));
  const convoy=ctx.opt['sable-escort']&&s.p.passage==='fight-4'&&marked;
  // R prioritizes marked ships over nearby unmarked contacts. Keep the
  // bomber lock instead of requesting the same target on every tick.
  const relief=s.m?.kind==='stationDefense';
  const incoming=relief&&nearest.kind==='torpedo'&&nearest.d<=f.gunRange;
  const pilotTarget = (s.p.city||s.p.wall?.marked||ctx.opt['choir-city']||ctx.opt['outer-wall']||ctx.opt['home-gate']||s.p.sortie?.marked||ctx.opt['ridge-defense']||ctx.opt['juniper-recovery']||ctx.opt['shell-feeds']||ctx.opt['gate-watch']||ctx.opt['forge-yard']||ctx.opt['veil-fleet']||ctx.opt['cedar-feeds']||ctx.opt['low-water']||ctx.opt['crew-patrol']||ctx.opt['silver-contract']||ctx.opt['spire-contract']||ctx.opt['coast-contract']||ctx.opt['quiet-landing']||ctx.opt['verdant-flight'])&&marked?marked:incoming?nearest:relief&&(marked||focus)?marked||focus:
    convoy||defend||s.m?.kind==='boardWarrant'&&marked?marked:
    order==='platforms' && battery(marked) ? marked :
    order==='fighters' && hostiles.some(c=>fighter(c)&&c.d<1500) ? (fighter(focus)&&focus.d<1500?focus:hostiles.find(c=>fighter(c)&&c.d<1500)) : null;
  if(pilotTarget&&pilotTarget!==focus){
    await input.hold([],f.keys);
    if(every(st,'lastDepotSelect',220)){
      const key=pilotTarget===marked?'KeyN':pilotTarget===nearest?'KeyR':'KeyT';
      await input.tap(key,'select '+pilotTarget.name+' on the scope');
    }
    return;
  }
  if (s.m?.kind === 'assault' && marked && marked.name !== armor && (focus?.name === armor || !focus && nearest.name === armor)) {
    await input.hold([], f.keys);
    if (every(st, 'lastN', 900)) await input.tap('KeyN', 'engage the marked ' + marked.name);
    return;
  }
  if (!focus || !pilotTarget && focus.d > nearest.d * 2 + 300 && (nearest.name !== armor || focus !== marked) &&
      (focus.id!==st.lastNearestFocus||s.now-st.lastNearestAt>3000)) {
    // R can choose the same mission ship. Do not leave the cursor at
    // full deflection while waiting for a different lock.
    await input.hold([], f.keys);
    if(f.mouseFlight)await input.move(W/2,H/2);
    if (every(st, 'lastR', 600)){
      st.lastNearestFocus=focus?.id;st.lastNearestAt=s.now;
      // R answers "Sensors clear" when the ships still about are out of
      // scanner range. After three empty scans, get on with the order.
      st.emptyScans=focus?0:(st.emptyScans||0)+1;
      if(st.emptyScans>=3){st.emptyScans=0;st.scopeClearUntil=Date.now()+15000;say('nothing on the scope · back to the order')}
      await input.tap('KeyR', 'nearest hostile');
    }
    return;
  }
  // A distant hostile is closed with the pursuit autopilot (F2 on a hostile), not by hand.
  // An incoming hit is no reason to abandon the plotted course around
  // the shell. The straight line to the next marker goes through the rim.
  const chasing=s.m?.warrant==='escape'&&focus===marked;
  if (chasing ? focus.d>700 : ctx.opt['shell-feeds'] ? focus.d>1300 : focus.d > 1500 && f.lastHitAgo > 4) {
    await input.hold([], f.keys);
    if (f.mouseFlight) { if (every(st, 'lastSpace', 700)) await input.tap('Space', 'mouse flight off for pursuit'); return; }
    if (f.auto !== focus.id && every(st, 'lastPursuit', 2500)) await input.tap('F2', 'pursue ' + focus.name);
    return;
  }
  // Take the helm back from the autopilot.
  if (f.auto != null || f.cruise || f.charge > 0) { if (every(st, 'lastEsc', 900)) await input.tap('Escape', 'manual flight for combat'); return; }
  if (!f.mouseFlight) { if (every(st, 'lastSpace', 700)) await input.tap('Space', 'mouse flight on'); }
  // Put the cursor on the lead marker (or the hull); behind us, push the cursor to the edge that turns fastest.
  const aim = s.aim && s.aim.id === focus.id ? s.aim : null;
  const point = aim && aim.lead && aim.lead.z > 1 ? aim.lead : aim && aim.z > 1 ? aim : null;
  let x, y, onScreen = false;
  if (point) {
    // Lead the lead marker by the time the cursor takes to get there (observation plus input latency).
    let px = point.x, py = point.y; const last = st.lastPoint;
    if (last && last.id === focus.id && s.now - last.now < 400 && s.now > last.now) { const k = 110 / (s.now - last.now); px += Math.max(-.08, Math.min(.08, (point.x - last.x) * k)); py += Math.max(-.08, Math.min(.08, (point.y - last.y) * k)); }
    st.lastPoint = { id: focus.id, now: s.now, x: point.x, y: point.y };
    x = px * W; y = py * H; onScreen = point.x > .02 && point.x < .98 && point.y > .02 && point.y < .98;
  } else st.lastPoint = null;
  if (!onScreen) { const [lx, ly] = focus.local, n = Math.hypot(lx, ly) || 1; x = W / 2 + lx / n * W * .47; y = H / 2 - ly / n * H * .47; }
  await input.move(Math.max(W * .03, Math.min(W * .97, x)), Math.max(H * .03, Math.min(H * .97, y)));
  const keys = [], offCentre = point ? Math.hypot(point.x - .5, point.y - .5) : 1;
  // Protect ships between the muzzle and the lead pip. Slide to uncover
  // the target, even when the freighter is taking all of the incoming fire.
  const aimVector = point?.local || focus.local, length = Math.hypot(...aimVector) || 1;
  const direction = aimVector.map(v => v / length);
  const along = c => c.local.reduce((sum, v, i) => sum + v * direction[i], 0);
  const blocked = s.contacts.find(c => {
    if (!['traffic', 'escort', 'station'].includes(c.kind)||c===focus||c.hostile&&hostiles.includes(c)) return false;
    if(c.occludesTarget!=null)return c.occludesTarget;
    const depth = along(c);
    if (depth <= 0 || depth - c.r > length) return false;
    return Math.hypot(...c.local.map((v, i) => v - direction[i] * depth)) < c.r + 6;
  });
  if (blocked) {
    keys.push(blocked.local[0] > direction[0] * along(blocked) ? 'KeyA' : 'KeyD');
    if (every(st, 'blockedLog', 8000)) say('sliding to clear', blocked.name, 'before firing');
  }
  const lance=(s.p.city||s.p.wall||ctx.opt['choir-city']||ctx.opt['outer-wall']||ctx.opt['ridge-defense']||ctx.opt['shell-feeds']||ctx.opt['juniper-recovery'])&&s.p.fittings?.primary[0]===172;
  if(lance){
    if(f.energy<28)st.chargeLance=true;
    if(f.energy>=80)st.chargeLance=false;
  }
  const firingRange=Math.min(f.gunRange*.95,lance?1350:650);
  const shift=s.plate?.shown&&s.plate.verb==='Move clear of'&&s.plate.cap.match(/^HOLD ([IKAD])$/i);
  if(shift)keys.push('Key'+shift[1].toUpperCase());
  if (!shift && onScreen && !blocked && focus.d < firingRange &&
      f.energy > 6 && !(lance&&st.chargeLance)) keys.push('KeyJ');
  if (!shift && !ctx.opt['crew-patrol'] && s.p.missiles > 0 && onScreen && !blocked && offCentre < .3 && focus.d < 900 && focus.d > 120 && every(st, 'lastMissile', 2600)) await input.tap('KeyQ', 'missile at ' + focus.name);
  // Stand off at 250-500 m: close passes swing the target across the glass faster than the guns can follow.
  // A picket can match full throttle just outside the pilot's firing
  // envelope. Close with the thruster even when the gun can reach farther.
  const wanted = chasing||focus.d > firingRange * .84 ? 1 : focus.d > 450 ? .6 : focus.d > 260 + focus.r ? .3 : .08;
  if (f.throttle < wanted - .08) keys.push('KeyW'); else if (f.throttle > wanted + .08) keys.push('KeyS');
  if (onScreen && offCentre < .25 && focus.d > firingRange && f.thruster > 20) keys.push('Tab');
  if (focus.d < 150 + focus.r) keys.push('KeyX'); // back off a collision course
  // At the gate, keep sliding across the echo until it returns. The
  // ordinary damage response reverses twice in the 4.6-second warning.
  if (!blocked && s.p.sortie?.marked && focus===marked && focus.d<1100) {
    keys.push('KeyD');
  } else if (!blocked && ((ctx.opt['spire-contract']||ctx.opt['silver-contract']) && hostiles.length>1 && focus.d<900 ||
       s.p.wall?.marked&&focus.d<1100)) {
    // Stagger the two axes so the ship never stops for both reversals.
    const beat=Math.floor((Date.now()-st.combat.since)/720)%4;
    keys.push(beat<2?'KeyA':'KeyD',beat===1||beat===2?'KeyI':'KeyK');
  } else if (!shift && !blocked && f.lastHitAgo < 2.5) keys.push(Math.floor(Date.now() / 1700) % 2 ? 'KeyA' : 'KeyD'); // under fire: slide
  const c = st.combat; c.ticks = (c.ticks || 0) + 1; if (keys.includes('KeyJ')) c.firing = (c.firing || 0) + 1;
  if (every(st, 'combatLog', 10000)) say('fight ·', focus.name, Math.round(focus.d) + ' m', 'hp', Math.round(focus.health ?? -1) + '/' + Math.round(focus.maxHealth ?? -1), '· energy', Math.round(f.energy), '· trigger held', Math.round(100 * (c.firing || 0) / c.ticks) + '% of fight', '· hostiles', hostiles.length, '· on screen', onScreen, 'off-centre', offCentre.toFixed(2));
  await input.hold(keys, f.keys);
}

async function navigate(ctx, s) {
  const { input, state: st, say, ledger } = ctx, f = s.f;
  await input.hold([], f.keys);
  const id = f.objective ?? f.route;
  if (id == null && !s.m && s.plate?.shown) {
    // Between chapters there is no mission marker. Press what the order plate asks for.
    if(s.p.earning&&!f.localCourse&&f.auto==null){
      if(every(st,'findWork',3000))await input.tap('KeyL','find a port for the next assignment');
      return;
    }
    const key = {Enter:'Enter',F2:'F2',F3:'F3',F4:'F4'}[s.plate.cap];
    if (key && every(st, 'plateKey', 2500)) await input.tap(key, s.plate.verb + ' ' + s.plate.object);
    return;
  }
  // Between chapters the plate offers the whole crossing on Enter, by trade
  // lane where that is quicker. Take it, then leave the plotted course alone.
  if(!s.m&&f.localCourse&&f.auto!=null)return;
  if(!s.m&&s.plate?.shown&&s.plate.cap==='Enter'&&!f.localCourse&&f.dockingWait==null){
    if(every(st,'plateKey',2500))await input.tap('Enter',s.plate.verb+' '+s.plate.object);
    return;
  }
  if (id == null) return; // nothing marked: the story is talking, or there is nowhere to go yet
  const contact = s.contacts.find(c => c.id === id);
  if (f.focus !== id) { if (every(st, 'lastN', 1200)) await input.tap('KeyN', 'select mission objective'); return; }
  if (!contact) return;
  if(s.m?.customs==='inspect'&&contact.kind==='traffic'&&contact.mission&&contact.d<=700){
    if(every(st,'scanBond',1500)){
      say('scan cargo', contact.name, Math.round(contact.d)+' m');
      ledger.event(s,'scan',contact.name+' at '+Math.round(contact.d)+' m');
      await input.tap('KeyO','read bonded manifest');
    }
    return;
  }
  let desired = 'goto';
  if((ctx.opt['prison-inbound']||ctx.opt['carrier-return'])&&contact.kind==='station'&&s.p.dispatchWing.phase==='berth')desired='dock';
  if(ctx.opt['badlands-watch']&&contact.kind==='station'&&s.p.dispatchWing.phase==='berth')desired='dock';
  if(ctx.opt['night-ferry']&&s.p.ferry.phase==='berth')desired='dock';
  if(contact.kind==='station'&&((ctx.opt['cedar-feeds']||s.p?.channel?.leg==='archAttack')&&s.p.channel.phase==='berth'||ctx.opt['amber-rest']&&s.p.press.phase==='berth'))desired='dock';
  if((ctx.opt['azure-crossing']||ctx.opt['eisenmark-ring']||ctx.opt['juniper-ring']&&contact.d<2500)&&contact.kind==='planet')desired='dock';
  if(contact.kind==='planet'&&(ctx.opt['juniper-recovery']&&s.p.juniper.phase==='berth'||ctx.opt['ridge-defense']&&s.p.defense.phase==='berth'))desired='dock';
  if(ctx.opt['spire-arrival']&&contact.kind==='station'&&s.p.spire.permit)desired='dock';
  if(contact.kind==='station'&&(ctx.opt['cedar-flight']&&s.m?.step===3||ctx.opt['verdant-flight']&&s.m?.step===6))desired='dock';
  // Expedition steps can end with a landing without changing step kind.
  // Follow the visible helm instruction for the selected destination.
  if(PORT.includes(contact.kind)&&f.focus===id&&f.objective===id&&
     (s.plate?.shown&&s.plate.cap==='F3'||f.maneuver==='dock'&&f.auto===id))desired='dock';
  const raceReturn=(ctx.opt['founders-heat']||s.m?.kind==='wagerRace')&&s.p.heat?.phase==='won'&&s.p.heat.clear;
  if (PASSAGE.includes(contact.kind) || PORT.includes(contact.kind) && (raceReturn || !s.m || s.m.kind === 'dock' || f.objective == null || ctx.opt['sable-escort']&&s.m.kind==='escort')) desired = 'dock';
  else if (!contact.hostile && SHIP.includes(contact.kind) && s.m?.kind!=='boardWarrant') desired = 'wing';
  if(ctx.opt['lighter-escort']&&contact.kind==='station'&&s.p.lift.phase==='berth')desired='dock';
  if(ctx.opt['ward-outbound']&&s.p.dispatchWing.phase==='run')desired='goto';
  // The order is to follow the cleared course, not to jump yet.
  if(s.plate?.shown&&s.plate.cap==='F2'&&f.focus===id&&f.objective===id&&PASSAGE.includes(contact.kind))desired='goto';
  // The F2 line goes away once the autopilot has it. Stay on that course
  // until the plate asks for the gate itself. Each new command restarts the cruise charge.
  if(PASSAGE.includes(contact.kind)&&f.maneuver==='goto'&&f.auto===id&&s.plate?.cap!=='F3')desired='goto';
  if(ctx.opt['cedar-west']){
    if(s.p.west.phase==='rendezvous')desired='goto';
    if(contact.kind==='station')desired='dock';
  }
  if(ctx.opt['quiet-landing']&&contact.name==='Glass Heron')desired='goto';
  if(s.p?.assault?.phase==='hole'&&!s.p.assault.released&&contact.kind==='hole')desired='goto';
  const control = name => s.buttons.find(b => b.dmode === name);
  if (desired === 'wing' && control('wing') && control('wing').disabled) desired = 'goto';
  // The berth is asked for and the ship holds its course until it's in range.
  // A Go To here would cancel the request.
  if (f.heldDock === id) return;
  if (f.dockingWait != null) return; // holding for a berth
  const active = f.maneuver === desired && f.auto === id;
  if (active) { st.arrivedAt = null; return; }
  const arrived = desired === 'goto' && contact.d < (contact.kind === 'planet' ? 0 : contact.r) + 160;
  if (arrived) {
    if (!st.arrivedAt) st.arrivedAt = Date.now();
    if (s.m?.kind==='fieldSurvey' && contact.kind==='beacon') {
      if (every(st,'lastSurvey',5600)) {
        ledger.event(s,'scan',contact.name+' at '+Math.round(contact.d)+' m');
        await input.tap('KeyO','scan '+contact.name);
      }
      return;
    }
    if (['beacon', 'wreck', 'salvage'].includes(contact.kind) && every(st, 'lastE', 4000)) await input.tap('KeyE', 'interact with ' + contact.name);
    return;
  }
  if (every(st, 'lastNav', 2500)) {
    if (st.navLog !== desired + ':' + id) { st.navLog = desired + ':' + id; say('nav', desired, '→', contact.name, '(' + contact.kind + ')', Math.round(contact.d) + ' m'); ledger.event(s, 'nav', desired + ' → ' + contact.name + ' at ' + Math.round(contact.d) + ' m'); }
    await input.tap(MANEUVER_KEY[desired], desired + ' ' + contact.name);
  }
}

// On the repair counter: mend the hull, refill nanobots and shield batteries, then spend what is left on shield and armor.
function shopChoice(s, find, tried) {
  const pick = (action, why, limit = 1) => { const b = find(action); return b && tried(b) < limit ? [b, why] : null; };
  return (s.p.hull < s.maxHull - .5 ? pick('supply:repair', 'repair hull') : null)
    || (s.p.bots < 5 ? pick('supply:bots', 'buy nanobots', 3) : null) || (s.p.bats < 5 ? pick('supply:bats', 'buy shield batteries', 3) : null)
    || (s.p.credits > 2500 ? pick('upgrade:reactor', 'buy a power plant upgrade') || pick('upgrade:shield', 'buy a shield upgrade') : null);
}

// The same counter continues below the fold. Scroll to what is short, and mend
// worn guns and the projector when the whole bill is small change.
function serviceStock(s){
  if(!s.p||s.mode!=='station'||s.p.recruitment||!s.buttons.some(b=>b.action==='supply:bats'))return null;
  const offered=a=>s.buttons.find(b=>b.action===a&&!b.disabled);
  const cost=b=>Number(/([\d,]+) cr/.exec(b.label)?.[1].replaceAll(',',''));
  const all=s.buttons.find(b=>b.action?.startsWith('allrepairs:')&&!b.disabled);
  if(all&&cost(all)<=s.p.credits*.1)return all.action;
  if(s.p.bats<5&&offered('supply:bats'))return 'supply:bats';
  if(s.p.bots<5&&offered('supply:bots'))return 'supply:bots';
  return null;
}

// Replay the independent interval from Lena's delivery. A weather survey
// pays less than the required gain, so sell the recovered cargo first.
async function weatherDesk(ctx,s){
  const {state:st}=ctx;
  const button=action=>s.buttons.find(b=>b.action===action);
  let action;
  if(s.m&&!ctx.opt['serpent-flight']){
    if(s.m.kind!=='dock')action='launch';
    else if(s.dom.tab!=='dispatch')action='dock:dispatch';
    else action=st.weatherAsked?'surveyhandoff:deliver':'surveyhandoff:ask';
  }else if(s.p.cargo){
    if(s.dom.tab!=='market')action='dock:market';
    else if(!button('stock:hold')?.cls.includes('active'))action='stock:hold';
    else {
      const count=Number(button('transact')?.label.match(/^Sell (\d+)/)?.[1]);
      const units=Number(s.buttons.find(b=>b.action?.startsWith('pickware:')&&b.cls.includes('active'))?.label.match(/(\d+) units/)?.[1]);
      action=count<units?'lot:max':'transact';
    }
  }else if(s.dom.tab!=='dispatch')action='dock:dispatch';
  else action=s.buttons.find(b=>b.offer?.includes('weather archive'))?.action;
  return deskControl(ctx,s,action,ctx.opt['serpent-flight']?'Slate market':ctx.opt['crew-patrol']||ctx.opt['crew-return']?'patrol':ctx.opt['berth-inquiry']?'tug':'weather');
}

// Read the three frequencies shown in Orders. Never read the mission's
// answer. The receiver can plot either repeater even when N marks the other.
async function checkClocks(ctx,s){
  const {input,state:st,say,shot}=ctx,f=s.f;
  if(st.clockStep!==s.m.step){
    st.clockStep=s.m.step;st.clockSince=Date.now();
  }
  const elapsed=Date.now()-st.clockSince;
  if(/recorder/i.test(s.m.text)&&s.contacts.some(c=>c.id===f.objective&&c.kind==='salvage'&&c.tractor)){
    if(s.p.freeHold<=0)throw Error('Recorder needs one free cargo unit. Open Ship → Cargo or resume at the market.');
    if(elapsed<2600)return true;
    if(every(st,'takeRecorder',1400))await input.tap(f.focus===f.objective?'KeyE':'KeyN','secure timing recorder');
    return true;
  }
  if(!/outside tolerance|marked repeater/.test(s.m.text))return false;
  const readings=s.dom.objective.match(/Standard ([\d.]+) Hz.*West ([\d.]+) Hz.*East ([\d.]+) Hz/i);
  if(!readings)return true;
  const [,standard,west,east]=readings.map(Number);
  if(elapsed<4500)return true;
  const name=Math.abs(standard-west)>.05?'west':'east';
  const site=s.contacts.find(c=>c.name.toLowerCase()===name+' repeater');
  if(!every(st,'surveyControl',1000))return true;
  const get=key=>s.buttons.find(b=>b.action===key&&b.hit&&!b.disabled);
  if(site&&f.focus===site.id&&site.d<400){
    if(get('console:close'))await input.click(get('console:close'),'return to the helm');
    else await input.tap('KeyE','release '+name+' recorder');
  }else if(!site||f.auto!==site.id){
    const control=['surveyplot:'+name,'console:Receiver','console:Nav','console:Helm'].map(get).find(Boolean);
    if(control){
      say('compare',standard,west,east,control.action);
      await shot('clock-'+name,s);await input.click(control,'read the field receiver');
    }
  }
  return true;
}

async function tugDesk(ctx,s){
  const tab=s.dom.tab,claim=s.p.fenn;
  const has=action=>s.buttons.some(b=>b.action===action);
  if(!claim?.kept)throw Error('Start after keeping the carbon at the Verdant Reach bar');
  let action;
  if(claim.inquiry){
    action=tab==='bar'?'launch':'dock:bar';
  }else if(s.m){
    if(s.m.kind!=='dock')action='launch';
    else if(tab!=='dispatch')action='dock:dispatch';
    else if(has('surveyhandoff:ask'))action='surveyhandoff:ask';
    else if(has('surveyhandoff:deliver'))action='surveyhandoff:deliver';
    else throw Error('No corrected arrival at the tug office');
  }else if(s.p.cargo)return weatherDesk(ctx,s);
  else if(tab!=='dispatch')action='dock:dispatch';
  else action=s.buttons.find(b=>b.offer?.includes('One berth, two tugs'))?.action;
  return deskControl(ctx,s,action,'tug');
}

// Repeat the chapter 12 refit on the same Lintel Rook bought at Brass Spire.
// Derive each next click from the current receipt so reloads cannot rebuy gear.
function watchRefit(s){
  const {up,cm,owned,turrets,models}=s.p.refit,bank=s.p.fittings.primary;
  const find=a=>s.buttons.find(b=>b.action===a),active=a=>find(a)?.cls.includes('active');
  const {primary,spare,turret}=models;
  if(primary==null)throw Error('No eligible lead emitter at Night Ferry');
  const add=spare!=null&&bank.filter(Number.isInteger).length<4;
  const addTurret=turret!=null&&!turrets.some(Number.isInteger);
  if(bank[0]===primary&&!add&&!addTurret)return null;
  if(!find('armtab:guns'))return 'service';
  if(!owned.includes(primary)){
    if(active('armtab:upgrades')){
      for(const k of [...bank.slice(1),spare,turret].filter(Number.isInteger).map(i=>'repairgun:'+i+':0')){
        if(find(k))return k;
      }
      const launcher=s.buttons.find(b=>!b.disabled&&b.action.startsWith('repairlauncher:'));
      if(launcher)return launcher.action;
      for(const [k,level] of Object.entries({armor:3,shield:4,reactor:5}))if(up[k]<level)return 'upgrade:'+k;
      if(s.p.bats<22)return 'supply:bats';
      if(s.p.missiles<8)return 'supply:missiles';
      if(cm<6)return 'supply:cm';
    }else if(up.armor<3||up.shield<4||up.reactor<5||s.p.bats<22||s.p.missiles<8||cm<6)return 'armtab:upgrades';
  }
  if(!active('armtab:guns'))return 'armtab:guns';
  const stock=owned.includes(primary)?'stock:hold':'stock:dealer';
  if(!active(stock))return stock;
  const id=bank[0]!==primary?primary:add?spare:turret;
  if(!active('pickware:'+id))return 'pickware:'+id;
  return !owned.includes(id)?'transact':id===primary?'fit:primary':id===spare?'fit:add':'fit:turret';
}

async function deskControl(ctx,s,action,task){
  const {state:st,input,ledger,shot,say}=ctx;
  const target=s.buttons.find(b=>b.action===action&&b.hit&&!b.disabled)??s.buttons.find(b=>b.action===action);
  if(!target||target.disabled)throw Error('No available '+task+' control '+action);
  if(!target.hit){
    const panel=s.panel;
    if(!panel)throw Error('Covered '+task+' control '+action);
    if(task==='letters'){
      if(st.mailScrollAction!==action){st.mailScrollAction=action;st.mailScrolls=0}
      if(++st.mailScrolls>12)throw Error('Cannot scroll to '+action+' on the Greyhaven board');
    }
    const list=action.startsWith('readposting:')?s.postings:action.startsWith('pickware:')?s.catalog:null;
    if(list){
      if(Math.abs(list.y-panel.y)<panel.h*.45){
        await input.move(list.x,list.y);
        await input.wheel(target.y-list.y);
        await sleep(350);return;
      }
    }
    // The item preview captures wheel events for zoom. Scroll from the
    // lower margin beside the price and quantity controls.
    // The posting list consumes wheel events separately from the board.
    const column=task==='letters'?.47:action.startsWith('supply:')?.31:0;
    await input.move(panel.x+panel.w*column,panel.y+panel.h*.42);
    const y=task==='letters'&&list?list.y:target.y;
    await input.wheel(Math.sign(y-panel.y)*Math.min(panel.h*.76,Math.abs(y-panel.y)));
    await sleep(350);return;
  }
  if(!every(st,'deskAction',1300))return;
  say(task,action,target.label);
  ledger.event(s,'press',target.label+' ['+action+']');
  await shot(task+'-'+action.replace(':','-'),s);
  if(await input.click(target,task)){
    if(task==='outbound'&&action==='transact')st.outbound.bought=true;
    if(task==='outbound'&&action.startsWith('dock:'))delete st.outbound;
    if(task==='letters')st.mailScrolls=0;
    if(action==='birthday:home')st.awaitingBerth=true;
    if(action==='retryslatedock')st.slateRetries=(st.slateRetries||0)+1;
    if(action==='evac:flip')st.boardTurns=(st.boardTurns||0)+1;
    if(action==='evac:near')st.checkedNear=true;
    if(action==='ticket:close')st.checkedTicket=true;
    if(action==='surveyhandoff:ask')st.weatherAsked=true;
    if(action==='refreshjobs'&&task==='letters')st.mailRefreshes=(st.mailRefreshes||0)+1;
    if(action.startsWith('localcourse:'))st.chartLeg=s.p.system;
  }
  await sleep(350);
}

function localPlotAction(ctx,s){
  const course='localcourse:'+ctx.state.chartTarget;
  return s.buttons.some(b=>b.action===course)?course:'navlevel:local';
}
async function visitNell(ctx,s){
  const claim=s.p?.fenn;
  if(!claim?.sent)throw Error('Load the signed Slate pilot');
  const tab=s.dom.tab;
  let action;
  if(s.page==='map'){
    action=s.p.port?'fenn:course':localPlotAction(ctx,s);
  }else if(s.p.port==='Battleship Platte'){
    action=claim.course?'launch':tab==='concourse'?'fenn:map':'dock:concourse';
  }else if(s.p.port==='Pueblo Station'){
    action=claim.kept?'dock:dispatch':tab!=='bar'?'dock:bar':
      !claim.met?'fenn:meet':!claim.decision?'fenn:'+ctx.opt['fenn-visit']:'fenn:keep';
  }else throw Error('Unexpected berth on the way to Nell');
  return deskControl(ctx,s,action,'fenn');
}

/* ---------- everything that is not flight: home, menus, docked rooms ---------- */
const NEVER = new Set(['abandon', 'home', 'export', 'restore', 'full', 'about', 'musichome', 'voicehome', 'options', 'manual', 'saves', 'log', 'cargo', 'map', 'contacts']);
export async function dockedPolicy(ctx, s) {
  const { input, state: st, say, shot, ledger, opt } = ctx;
  const skip = opt['skip-scenes'], text = s.dom ? s.dom.text : '';
  const sig = [s.mode, s.page, s.dom && s.dom.tab, hash(opt['low-water']?text.replace(/\d+ kPa/g,'kPa'):text)].join('|');
  if (sig !== st.pageSig) {
    st.pageSig = sig; st.pageSince = Date.now(); st.pageShot = false; st.pageSpoke = false; st.pageTries = {};
    say('PAGE', s.mode + '/' + s.page, s.dom && s.dom.tab || '', '·', (s.dom && s.dom.h1) || '', s.dialogue ? '· ' + s.dialogue.speaker + ': ' + s.dialogue.line.slice(0, 90) : '',
      '· buttons', s.buttons.filter(b => b.action).map(b => (b.hit ? '' : '!') + b.action + (b.disabled ? '(off)' : '')).join(' '));
  }
  const age = Date.now() - st.pageSince;
  if (!st.pageShot && age > 800) { st.pageShot = true; shot((s.mode === 'station' ? 'room-' + (s.dom.tab || 'port') : s.mode + '-' + (s.page || 'page')), s); }
  if (s.audio && s.audio.speaking) st.pageSpoke = true;
  // A person reads or listens before pressing on.
  const line = s.dialogue ? s.dialogue.line : '';
  if (age < (skip ? 500 : 1500)) return;
  if (!skip && line) {
    if (s.audio && s.audio.speaking && age < 60000) return;
    if (!st.pageSpoke && age < Math.min(12000, 1500 + line.length * 45)) return;
  }
  if(s.page==='slateDiversion'&&s.mode==='menu'){
    if((st.slateRetries||0)>=2)throw Error('Repeated prisoner escort failure');
    return deskControl(ctx,s,'retryslatedock','Retry the prisoner escort');
  }
  if(ctx.opt['weather-run']&&s.mode==='station')return weatherDesk(ctx,s);
  if(opt['pump-keeper']&&s.mode==='station')
    return deskControl(ctx,s,s.dom.tab==='kessel'?'kessel:next':'dock:kessel','The pump keeper');
  if(opt['print-room']&&s.mode==='station')
    return deskControl(ctx,s,s.dom.tab==='kessel'?'kessel:next':'dock:kessel','The print room');
  if(opt['after-watch']&&s.mode==='station'&&s.p.reunion?.line){
    const action=s.dom.tab!=='evac'?'dock:evac':s.p.reunion.line==='terms'?'evac:'+opt['after-watch']:'evac:next';
    return deskControl(ctx,s,action,'After the watch');
  }
  if(opt['four-flights']&&s.mode==='station'&&s.p.flightDeck){
    if(s.dom.tab==='evac'&&s.p.flightDeck.line==='alpha'&&(st.boardTurns||0)<2){
      const label=st.boardTurns?'Launch order':'Deck count';
      if(!s.buttons.some(b=>b.action==='evac:flip'&&b.label===label))throw Error('Missing board control '+label);
      return deskControl(ctx,s,'evac:flip','Four flights');
    }
    return deskControl(ctx,s,s.dom.tab==='evac'?'evac:next':'dock:evac','Four flights');
  }
  if(opt['home-gate']&&s.mode==='station'&&s.m?.step===5)
    return deskControl(ctx,s,'launch','Alpha');
  if(opt['lighter-escort']&&s.mode==='station'&&s.m?.step===3)
    return deskControl(ctx,s,'launch','Lighter');
  if(opt['last-lighter']&&s.mode==='station'&&s.p.ridge?.room==='pad')
    return deskControl(ctx,s,s.dom.tab!=='evac'?'dock:evac':s.p.ridge.line==='confirm'?'evac:'+(s.p.ridge.input||'secure'):'evac:next','Lighter');
  if(opt['ridge-defense']&&s.mode==='station'&&s.m?.step===1)
    return deskControl(ctx,s,'launch','Ridge');
  if(opt['ridge-stores']&&s.mode==='station'&&s.p.ridge?.room==='offer'){
    const {line,deferred}=s.p.ridge,refit=opt['ridge-stores']==='refit';
    const press=a=>deskControl(ctx,s,a,'Ridge');
    if(s.dom.tab==='evac'&&['benchTape','benchPhoto'].includes(line)){
      if(opt['ridge-stores']==='inspect'&&!st.checkedNear)return press('evac:near')
      return press(line==='benchTape'?'evac:echo':'evac:lamp');
    }
    if(s.dom.tab==='evac')return press(line==='hull'?(refit&&!deferred?'evac:later':'evac:sign'):'evac:next');
    if(refit&&line==='secondLook'&&deferred){
      if(s.dom.tab==='ships'||s.dom.tab==='concourse'&&!st.ridgeServiced)return press('service');
      if(s.dom.tab==='outfit'){
        const active=a=>s.buttons.some(b=>b.action===a&&!b.disabled);
        for(const k of ['repair','bats','bots'])if(active('supply:'+k))return press('supply:'+k);
        // A basic decoy pack has no magazine-full flag. Buy two packs for the sortie.
        if(s.p.missiles<12&&active('supply:missiles'))return press('supply:missiles');
        if(s.p.ridge.cm<12&&active('supply:cm'))return press('supply:cm');
        const worn=s.buttons.find(b=>!b.disabled&&/^(repairgun:|repairlauncher:|thruster:repair\/)/.test(b.action));
        if(worn)return press(worn.action);
        st.ridgeServiced=true;
        return press('dock:concourse');
      }
    }
    return press('dock:evac');
  }
  if(opt['folio-bench']&&s.mode==='station'&&s.p.bench?.room){
    const key=s.p.bench.line,trace=key==='leaf'&&opt['trace-glider']&&!s.p.bench.leaf;
    const guided=opt['crew-reading']&&['negative','recorder'].includes(key);
    const action=guided?(s.buttons.some(b=>b.action==='lair:crew')?'crew':'file'):trace?'trace':key==='choose'?opt['folio-bench']:key==='sound'?'sound':
      key==='negative'?(s.p.bench.turn===2?'file':'turn'):
      key==='recorder'?(s.p.bench.cue===1?'file':s.p.bench.cue==null?'cue0':'cue1'):'next';
    return deskControl(ctx,s,s.dom.tab==='lair'?'lair:'+action:'dock:lair','Folio');
  }
  if(opt['watch-mess']&&s.mode==='station'&&s.p.messLine){
    if(opt['watch-mess']==='lintel'&&s.p.messLine==='messRefit'){
      const action=watchRefit(s);
      if(action)return deskControl(ctx,s,action,'Night Ferry refit');
      if(s.dom.tab==='outfit')return deskControl(ctx,s,'dock:concourse','Leave the dealer');
    }
    const action=s.p.messLine==='offer'?(opt['watch-mess']==='refit'?'later':'sign'):'next';
    return deskControl(ctx,s,s.dom.tab==='lair'?'lair:'+action:'dock:lair','Watch mess');
  }
  if(opt['greyfin-letter']&&s.mode==='station'){
    const action=s.p.port!=='Manhattan'?'launch':s.dom.tab!=='concourse'?'dock:concourse':
      'greyfinPost:'+(s.p.greyfinPost==='waiting'?'open':opt['greyfin-letter']);
    return deskControl(ctx,s,action,'Passenger enquiries');
  }
  if(opt['recovery-report']&&s.mode==='station'&&s.p.reportLine)
    return deskControl(ctx,s,s.dom.tab==='president'?'president:next':'dock:president','Recovery deck');
  if(opt['visitors-ward']&&s.mode==='station'&&s.p.wardLine){
    const action=s.p.wardLine==='alarm'?'shutter':'next';
    return deskControl(ctx,s,s.dom.tab==='president'?'president:'+action:'dock:president','Visitors’ ward');
  }
  if(opt['empty-bunks']&&s.mode==='station'){
    if(s.p.bunks==='choose')return deskControl(ctx,s,'president:'+opt['empty-bunks'],'Strider’s question');
    if(s.dom.tab!=='president'&&s.p.bunks)return deskControl(ctx,s,'dock:president','Strider’s repair berth');
    return; // The crew speak on their own clock.
  }
  if(opt['laundry-ticket']&&s.mode==='station'&&s.p.ticket){
    const action=s.p.ticket.line==='offer'?(opt['laundry-ticket']==='refit'?'later':'sign'):'next';
    return deskControl(ctx,s,s.dom.tab==='president'?'president:'+action:'dock:president','The laundry ticket');
  }
  if(opt['night-ferry']&&s.mode==='station'&&s.p.deckLine){
    const action=opt['carry-key']&&s.p.deckLine==='missing'?'kessel:carry':'kessel:next';
    return deskControl(ctx,s,s.dom.tab==='kessel'?action:'dock:kessel','The pressure deck');
  }
  if(opt.vahls&&s.mode==='station'&&s.p.stall){
    const act=s.p.stall.key==='read'?(opt.vahls==='ask'?'yes':'stop'):'next';
    return deskControl(ctx,s,s.dom.tab==='kessel'?'kessel:'+act:'dock:kessel','The scales');
  }
  if(opt['folded-address']&&s.mode==='station'&&s.p.address){
    const a=s.p.address;
    if(s.dom.tab==='yardVisit')return deskControl(ctx,s,'yardVisit:next','The wake');
    if(s.dom.tab!=='kessel')return deskControl(ctx,s,a.wake?'dock:bar':'dock:yardVisit','Brass Spire');
    if(a.line==='address'&&a.paper&&!a.back)return deskControl(ctx,s,'kessel:turn','The folded address');
    const offer=s.buttons.some(b=>b.action==='kessel:sign');
    const action=offer?(opt.reoffer&&a.line==='offer'?'later':'sign'):'next';
    return deskControl(ctx,s,'kessel:'+action,'The folded address');
  }
  if(opt['cedar-supper']&&s.mode==='station'&&s.m?.step===6){
    const action=[opt['cedar-supper'],'wire','next'].find(k=>s.buttons.some(b=>b.action==='arch:'+k));
    return deskControl(ctx,s,action?'arch:'+action:'dock:arch','Supper');
  }
  if(opt['cedar-gallery']&&s.mode==='station'&&s.m?.step===3){
    const has=k=>s.buttons.some(b=>b.action==='arch:'+k);
    const action=[opt['cedar-gallery'],'galleryDoor','backLift','release','next'].find(has);
    return deskControl(ctx,s,action?'arch:'+action:'dock:arch','Gallery');
  }
  if(opt['silver-refit']&&(s.mode==='station'||s.page==='shipExchange')){
    const press=action=>deskControl(ctx,s,action,'Lintel');
    if(s.page==='shipExchange')return press('exchangecomplete');
    if(s.dom.tab!=='ships')return press(s.buttons.some(b=>b.action==='silverhull')?'silverhull':'dock:ships');
    const hull=s.buttons.find(b=>b.action?.startsWith('pickware:')&&b.label.startsWith('Lintel'));
    if(!hull)throw Error('No Lintel on the dealer’s pad');
    return press(hull.cls.includes('active')?'transact':hull.action);
  }
  if(opt['onda-table']&&s.mode==='station'){
    if(!s.m&&s.p.cargo)return weatherDesk(ctx,s);
    const a=s.p.onda,has=k=>s.buttons.some(b=>b.action==='arch:'+k);
    if(!s.m&&s.p.rank<16)throw Error('The pilot still needs independent earnings before Onda’s invitation');
    const action=s.dom.tab!=='arch'?(s.buttons.some(b=>b.action==='dock:arch')?'dock:arch':'dock:bar'):has('sign')?(opt.reoffer&&!a.deferred?'arch:later':'arch:sign'):
      has('trace')?'arch:trace':has('copy')?'arch:copy':'arch:next';
    return deskControl(ctx,s,action,'Onda');
  }
  if(opt['inspection-slip']&&s.mode==='station'){
    const a=s.p.inspection,has=k=>s.buttons.some(b=>b.action===k);
    let action;
    if(s.dom.tab==='spireWindow-quay'){
      if(a.approach&&!a.linked&&age<60000)return;
      st.sawQuay=true;action='dock:yard';
    }
    else if(s.dom.tab==='yardVisit')action='yardVisit:next';
    else if(a.secured)action='dock:yardVisit';
    else if(s.dom.tab!=='yard')action='dock:yard';
    else if(!st.sawQuay&&has('dock:spireWindow-quay'))action='dock:spireWindow-quay';
    else if(has('yard:tag')&&!a.read)action='yard:tag';
    else action=has('yard:lend')?'yard:'+opt['inspection-slip']:'yard:next';
    return deskControl(ctx,s,action,'Brass Spire hold');
  }
  if(opt['slate-arrival']&&s.mode==='station'){
    if(s.p.port==='Shinagawa Station')return deskControl(ctx,s,'tidemail','ferry post');
    if(s.p.slate.course)return deskControl(ctx,s,'launch','Slate Landing');
    return deskControl(ctx,s,s.dom.tab==='dispatch'?'acceptstory':'dock:dispatch','Slate Landing');
  }
  if(opt['night-watch']&&s.mode==='station'){
    const has=k=>s.buttons.some(b=>b.action==='yard:'+k);
    const turn=s.buttons.find(b=>b.action==='yard:turn');
    if(turn&&turn.label==='Turn the pass over')return deskControl(ctx,s,'yard:turn','night watch');
    const action=s.dom.tab!=='yard'?'dock:yard':has('warn')?'yard:'+opt['night-watch']:
      has('sign')?(opt.reoffer&&!s.p.slate.deferred?'yard:later':'yard:sign'):'yard:next';
    return deskControl(ctx,s,action,'night watch');
  }
  const collectingMail=opt['coast-mail']||opt['spire-mail'];
  if(collectingMail&&s.mode==='station'){
    if(st.patrolLetter)return deskControl(ctx,s,'log','crew mail');
    if(s.dom.tab!=='bar')return deskControl(ctx,s,'dock:bar','crew mail');
    const file=s.buttons.find(b=>b.action?.startsWith('patrolmail:'));
    if(!s.crewReceipt||!file)throw Error('Missing crew letter at the bar');
    if(!file.hit)return deskControl(ctx,s,file.action,'crew mail');
    if(!every(st,'deskAction',1400))return;
    await shot('crew-letter',s);
    if(await input.click(file,'file crew mail'))st.patrolLetter=s.crewReceipt;
    return;
  }
  if(collectingMail&&s.page==='log')return deskControl(ctx,s,'notebook','crew mail');
  if(collectingMail&&s.page==='notebook'){
    if(s.crewNote)return;
    const place=opt['spire-mail']?'Brass Spire Station':'Azure Coast';
    const group=s.buttons.find(b=>b.action===(opt['spire-mail']?'bookgroup:station':'bookgroup:planet'));
    if(!group)throw Error('Missing location group in the log');
    if(!group.cls.includes('active'))return deskControl(ctx,s,group.action,'crew mail');
    const coast=s.buttons.find(b=>b.action?.startsWith('bookentry:')&&b.label.includes(place));
    if(!coast)throw Error('Missing '+place+' entry');
    if(coast.cls.includes('active'))throw Error('Missing crew letter in the notebook');
    return deskControl(ctx,s,coast.action,'crew mail');
  }
  if(opt['bell-visit']&&s.mode==='station'){
    const tab=opt['bell-visit']==='chart'?'dispatch':'bellWindow-'+opt['bell-visit'];
    if(s.dom.tab!==tab)return deskControl(ctx,s,'dock:'+tab,'Visit');
    if(tab==='dispatch'){
      const next=['bellmail:send-chart','bellmail:draw-loft'].find(a=>s.buttons.some(b=>b.action===a));
      if(next){st.personalSlot='1';return deskControl(ctx,s,next,'Visit')}
    }
    const act=s.buttons.find(b=>b.action?.startsWith('bellmail:visit-'));
    if(!act)throw Error('No pending letter for this window');
    st.personalSlot=act.action.at(-1);
    return deskControl(ctx,s,act.action,'Visit');
  }
  if(opt['cedar-flight']&&s.mode==='station'){
    const press=action=>deskControl(ctx,s,action,'Juniper');
    if(s.m?.step===5)return press(s.dom.tab==='dispatch'?'bellmail:file':'dock:dispatch');
    if(s.dom.tab!=='krell')return press('dock:krell');
    return press(s.buttons.some(b=>b.action==='krell:ink')?'krell:'+opt['cedar-flight']:'krell:next');
  }
  if(opt['quill-home']&&s.mode==='station')return deskControl(ctx,s,s.dom.tab==='bell'?'bell:next':'dock:bell','Reunion');
  if(opt['watch-enclose']&&s.page==='notebook'){
    const copy=s.buttons.find(b=>b.action?.startsWith('watchcard:copy-'));
    return deskControl(ctx,s,s.p.shop.draft!=null?'back':copy?.action||'watchcard:turn','Landing card');
  }
  if(opt['shop-key']&&s.mode==='station'){
    const press=action=>deskControl(ctx,s,action,'Tobin');
    if(s.dom.tab==='krell'){
      const has=key=>s.buttons.some(b=>b.action==='krell:'+key);
      if(has('sign'))return press(opt.reoffer&&!s.p.shop.deferred?'krell:later':'krell:sign');
      return press(has('call')?'krell:'+opt['shop-key']:'krell:next');
    }
    if(opt['watch-mail']&&s.m?.step===1&&s.p.shop.letters<Math.max(1,s.p.shop.lost.length)){
      if(s.dom.tab!=='dispatch')return press('dock:dispatch');
      const next=s.buttons.find(b=>b.action?.startsWith('bellmail:')&&b.action.endsWith('-'+opt['watch-mail']));
      if(!next)throw Error('Missing Bellwether correspondence');
      if(opt['watch-enclose']&&s.p.shop.draft==null)return press('watchcard:open');
      return press(next.action);
    }
    if(!s.m&&(!s.p.shop.deferred||st.serviced))return press(s.dom.tab==='concourse'?'dock:krell':'dock:concourse');
  }
  if(opt['verdant-flight']&&s.mode==='station'&&s.m?.step>=7){
    const press=action=>deskControl(ctx,s,action,'Verdant');
    if(s.dom.tab!=='krell')return press('dock:krell');
    return press(s.buttons.some(b=>b.action==='krell:names')?'krell:'+opt['verdant-flight']:'krell:next');
  }
  if(opt['azure-crossing']&&s.mode==='station'&&s.m?.step===11)
    return deskControl(ctx,s,s.dom.tab==='krell'?'krell:next':'dock:krell','Ferry');
  if(opt['serpent-flight']&&s.mode==='station'&&s.p.cargo)return weatherDesk(ctx,s);
  if((opt['coast-contract']||opt['spire-contract'])&&s.mode==='station'&&!s.m&&!s.p.cargo)
    st.needsService??=s.p.bats<5||s.p.bots<5||s.p.hull<s.maxHull-.5||s.p.missiles===0;
  const patrolService=st.needsService&&!st.serviced;
  if((opt['plasma-survey']||opt['ward-outbound']||opt['inner-fold']||opt['vigil-launch']||opt['forge-yard']||opt['forge-lights']||opt['amber-rest']||opt['tin-kettle']||opt['veil-departure']||opt['silver-lift']||opt['long-measure']||opt['shop-key']||opt['verdant-flight']||opt['azure-crossing']||opt['serpent-flight']||patrolService)&&s.mode==='station'){
    const press=action=>deskControl(ctx,s,action,'Departure');
    if(st.serviced)return press('launch');
    const stock=['repair','bats','bots','missiles'].map(k=>s.buttons.find(b=>b.action==='supply:'+k));
    if(!stock[0])return press('service');
    const next=stock.find(b=>b&&!b.disabled);
    if(next)return press(next.action);
    if(!['Intact','No hull work'].includes(stock[0].label)||stock.slice(1,3).some(b=>b?.label!=='Full'))throw Error('Departure service incomplete');
    await shot(opt['spire-contract']?'spire-refit':patrolService?'coast-refit':'convoy-refit',s);st.serviced=true;return;
  }
  if(opt['bell-approach']&&s.mode==='station')return deskControl(ctx,s,'launch','Bellwether');
  if(opt['hollis-chart']&&s.mode==='station'){
    const w=s.p.wager;
    if(w.cue==='fix'){
      if(s.routeFold){
        if(!s.routeFold.hit)throw Error('The four fixes are out of reach');
        return input.click(s.routeFold,'read the four fixes');
      }
      if(w.route!==opt['hollis-chart'])return deskControl(ctx,s,'wager:chartRoute','chart');
    }else if(w.cue!=='parting')return;
    return deskControl(ctx,s,'wager:next','chart');
  }
  if(opt['founders-heat']&&s.page==='wagerStart')return deskControl(ctx,s,'wager:start','race');
  if(opt['founders-heat']&&s.mode==='station')return deskControl(ctx,s,'launch','race');
  if(opt['hollis-visit']&&s.mode==='station'){
    const press=action=>deskControl(ctx,s,action,'Hollis');
    const find=action=>s.buttons.some(b=>b.action===action);
    if(find('wager:watch'))return press('wager:'+opt['hollis-visit']);
    if(find('wager:sign'))return press(opt.reoffer&&!s.p.wager.returning?'wager:later':'wager:sign');
    if(find('wager:next'))return press('wager:next');
    return press('dock:wager');
  }
  if(opt['crew-return']&&s.mode==='station'){
    const press=action=>deskControl(ctx,s,action,'return');
    if(!st.crewMail)return press('dock:bar');
    if(s.p.cargo)return weatherDesk(ctx,s);
    if(s.p.hull<s.maxHull-.5||s.p.bats<8||s.p.bots<6){
      if(!s.buttons.some(b=>b.action==='supply:bats'))return press('service');
      return press(s.p.hull<s.maxHull-.5?'supply:repair':s.p.bats<8?'supply:bats':'supply:bots');
    }
    if(s.p.rank<11)throw Error('This haul fell short of the next dispatch');
    return press('launch');
  }
  if((opt['crew-patrol']||opt['coast-contract']||opt['spire-contract'])&&s.mode==='station'){
    const press=action=>deskControl(ctx,s,action,'patrol');
    if(s.m)return press('launch');
    if(s.p.cargo)return weatherDesk(ctx,s);
    if(s.dom.tab!=='dispatch')return press('dock:dispatch');
    const rows=s.buttons.filter(b=>b.action?.startsWith('readposting:'));
    if(opt['crew-patrol']==='nearest'&&!st.selectedCrew){
      // Read actual route lengths even when a long issuing faction pushes
      // the distance past the end of the driver's shortened button label.
      const patrols=rows.filter(b=>!b.disabled&&b.posting?.endsWith(' patrol')).map(b=>({
        crew:b.posting.slice(0,-7),km:Number(b.fix?.match(/([\d.]+) km$/)?.[1])
      })).filter(o=>Number.isFinite(o.km)).sort((a,b)=>a.km-b.km);
      if(!patrols.length)throw Error('No local patrol distances on this board');
      st.selectedCrew=patrols[0].crew;
      ctx.say('Nearest patrol',st.selectedCrew,patrols[0].km+' km');
    }
    const label=opt['spire-contract']||opt['coast-contract']||(st.selectedCrew??opt['crew-patrol'])+' patrol';
    const job=rows.find(b=>opt['crew-patrol']&&b.posting?b.posting===label:b.label.includes(label));
    if(!job)throw Error('Missing posting for '+label+'. Available: '+rows.map(b=>b.posting||b.label).join(', '));
    if(job.pressed!=='true')return press(job.action);
    return press(s.buttons.find(b=>b.action?.startsWith('takeposting:'))?.action);
  }
  const exhibit=opt.payroll==='court'&&st.paid;
  if(opt.payroll&&!exhibit&&s.mode==='station'){
    if(!s.m&&st.startContracts!=null)return;
    const press=action=>deskControl(ctx,s,action,'payroll');
    const find=action=>s.buttons.find(b=>b.action===action);
    const active=action=>find(action)?.cls.includes('active');
    if(s.p.custody?.phase==='aboard'){
      if(s.dom.tab!=='dispatch')return press('dock:dispatch');
      if(!find('arrestreceipt:court'))throw Error('Missing payroll evidence');
      return press(opt.payroll==='court'?'arrestreceipt:court':'arrestreceipt');
    }
    if(s.m)return press('launch');
    // The returns from Wick have different salvage. Use the signed pilot's
    // actual locker and stop when the ship has no more open positions.
    const {primary,launcher,spares=[]}=s.p.fittings;
    const spare=primary.filter(Number.isInteger).length<3?
      [3,5,...spares].find(i=>spares.includes(i)):undefined;
    if(spare!=null){
      if(!find('armtab:guns'))return press('dock:outfit');
      if(!active('armtab:guns'))return press('armtab:guns');
      if(!active('stock:hold'))return press('stock:hold');
      return press(active('pickware:'+spare)?'fit:add':'pickware:'+spare);
    }
    if(launcher!==10){
      if(!find('armtab:secondary'))return press('dock:outfit');
      if(!active('armtab:secondary'))return press('armtab:secondary');
      return press(active('pickware:10')?'transact':'pickware:10');
    }
    if(s.p.bats<8||s.p.hull<s.maxHull-.5||s.p.missiles<12){
      if(!find('supply:bats'))return press('service');
      return press(s.p.hull<s.maxHull-.5?'supply:repair':s.p.bats<8?'supply:bats':'supply:missiles');
    }
    if(s.dom.tab!=='dispatch')return press('dock:dispatch');
    const offer=s.buttons.find(b=>b.offer?.includes('stolen payroll'));
    if(!offer)throw Error('No payroll recovery on this board');
    return press(offer.action);
  }
  const archive=opt['low-water']&&!s.m&&s.p?.pump?.filed;
  if(opt['low-water']&&!archive&&s.mode==='station'){
    const press=action=>deskControl(ctx,s,action,'Low Water');
    if(s.m&&s.m.kind!=='dock')return press('launch');
    if(s.dom.tab!=='dispatch')return press('dock:dispatch');
    if(!s.m&&s.p.pump?.heard)return press('recoveryhandoff:file');
    if(!s.m&&s.p.pump&&!s.p.pump.filed){
      if(s.buttons.some(b=>b.action==='recoveryhandoff:listen'))return press('recoveryhandoff:listen');
      return;
    }
    if(!s.m){
      const offer=s.buttons.find(b=>b.offer?.includes('outer pumping station'));
      if(!offer)throw Error('No Low Water posting');
      if(offer.disabled){
        const prefix='clearhold:'+offer.action.split(':')[1]+',board,';
        const lot=s.buttons.find(b=>b.action?.startsWith(prefix)&&b.label?.includes('Food Rations'));
        if(!lot)throw Error('Low Water unavailable or no spare rations to sell');
        return press(lot.action);
      }
      return press(offer.action);
    }
    if(!s.p.freight.reply)return press('recoveryhandoff:call');
    if(!s.audio?.speaking)return press('recoveryhandoff:deliver');
    return;
  }
  const proof=opt['quill-proof'];
  // The torn claim is optional. Inspect it after the stone, and at the
  // apron before choosing the receipt. A loaded reverse may still be turning.
  if(s.mode==='station'&&(opt['wick-glass']||proof)&&s.p?.ticket){
    const t=s.p.ticket;
    if(proof==='both'&&s.buttons.some(b=>b.action==='bell:turn')){
      if(!t.side)return deskControl(ctx,s,'bell:next','Quill');
      return deskControl(ctx,s,t.brake==='back'?'bell:turn':'bell:both','Quill');
    }
    if(t.side){
      if(t.side==='back'&&!t.read)return;
      if(t.side==='back'&&proof==='both')return deskControl(ctx,s,'bell:compare','Quill');
      return deskControl(ctx,s,t.side==='front'?'ticket:turn':'ticket:close','ticket');
    }
    if(!st.checkedTicket&&(proof==='receipt'||proof==='both'||s.p.dig?.reading)&&s.buttons.some(b=>b.action==='ticket:open'))
      return deskControl(ctx,s,'ticket:open','ticket');
  }
  if(proof&&s.mode==='station'&&!s.p.quill.agreed){
    if(s.buttons.some(b=>b.action==='bell:print'))return deskControl(ctx,s,'bell:'+proof,'Quill');
    return;
  }
  if((opt['quay-log']||archive||exhibit||proof)&&(s.mode==='station'||s.page==='log'))return deskControl(ctx,s,s.page==='log'?'notebook':'log','journal');
  if((opt['quay-log']||archive||exhibit||proof)&&s.page==='notebook'){
    const home=!!st.readReceipt,group=archive||proof?'station':home?'planet':'artifact',entry=proof?'Bellwether Mine':exhibit?'Night shift pay tokens':archive?'Cobalt Crossing Station':home?'Greyhaven':'Golden Anchor research panels';
    const tab=s.buttons.find(b=>b.action==='bookgroup:'+group);
    if(!tab?.cls.includes('active'))return deskControl(ctx,s,'bookgroup:'+group,'journal');
    const row=s.buttons.find(b=>b.action?.startsWith('bookentry:')&&b.label.startsWith(entry));
    if(!row)throw Error('No notebook record for '+entry);
    if(!row.cls.includes('active')){
      if(!row.hit){
        await input.move(s.bookList.x,s.bookList.y);return input.wheel(row.y-s.bookList.y);
      }
      return deskControl(ctx,s,row.action,'journal');
    }
    const note=s.journal;
    if(proof){
      if(!note?.text.includes(proof==='both'?'brake log':proof==='receipt'?'lift receipt':'third line'))throw Error('Missing notebook memory');
      await shot('bell-proof-'+proof,s);st.readProof=true;return;
    }
    if(exhibit){
      if(!note?.text.includes('047'))throw Error('Missing pay number');
      await shot('court-exhibit',s);st.readBrass=true;return;
    }
    if(archive){
      if(!note?.text.includes('Two knocks'))throw Error('Missing shift note');
      const play=s.buttons.find(b=>b.action==='pumpplay');
      if(play&&(!play.hit||play.y+125>s.panel.y+s.panel.h/2)&&!st.shiftScrolled){
        st.shiftScrolled=true;
        await input.move(s.panel.x+s.panel.w*.47,s.panel.y);
        await input.wheel(play.y-s.panel.y);return;
      }
      if(play&&!st.replayedPump){
        if(st.shiftStarted)throw Error('Archived recording ended without the water caption');
        return deskControl(ctx,s,'pumpplay','journal');
      }
      if(!play)st.shiftStarted=true;
      if(!play&&s.pumpCaption?.includes('Water comes through')&&!st.replayedPump){
        await shot('archived-shift',s);st.replayedPump=true;
      }
      if(play&&st.replayedPump)st.readPump=true;
      return;
    }
    if(!note?.text.includes(home?'little magnet':'Mara signed for both panels'))throw Error('Missing story note for '+entry);
    if(note.y+note.h/2>s.panel.y+s.panel.h/2){
      await input.move(s.panel.x+s.panel.w*.47,s.panel.y);
      await input.wheel(note.y+note.h/2-s.panel.y-s.panel.h/2+20);return;
    }
    await shot(home?'letter':'receipt',s);
    if(home)st.readQuay=true;
    else st.readReceipt=true;
    return;
  }
  if(opt['quay-post']&&s.mode==='station')return deskControl(ctx,s,s.p.port==='Leeds'?'launch':'pantry:file','private post');
  if((opt['quay-post']||opt['crew-return']||opt['greyfin-letter']||st.patrolPaid)&&s.page==='map'){
    const press=action=>deskControl(ctx,s,action,'local chart');
    const ports=s.buttons.find(b=>b.action==='navfilter:ports');
    if(!ports)return press('navlevel:local');
    if(!ports.cls.includes('active'))return press(ports.action);
    if(s.directory){
      if(s.directory.hit)return input.click(s.directory,'open contact directory');
      await input.move(s.chartSide.x,s.chartSide.y);return input.wheel(s.directory.y-s.chartSide.y);
    }
    const home=opt['greyfin-letter']?'Hearth':opt['spire-mail']?'Brass Spire Station':st.patrolPaid?'Azure Coast':'Cobalt Crossing Station';
    const port=s.buttons.find(b=>b.action?.startsWith('navcontact:')&&b.label===home);
    if(!port)throw Error(home+' is missing from the surveyed ports');
    const action=port.cls.includes('selected')?'localcourse:'+port.action.split(':')[1]:port.action;
    const target=s.buttons.find(b=>b.action===action);
    if(target&&!target.hit){
      await input.move(s.chartSide.x,s.chartSide.y);return input.wheel(target.y-s.chartSide.y);
    }
    return press(action);
  }
  if(opt['quay-breakfast']&&s.mode==='station')return deskControl(ctx,s,'pantry:'+opt['quay-breakfast'],'Greyhaven');
  if(opt['tobin-home']&&s.mode==='station'){
    if(s.dom.tab==='concourse'&&!s.p?.senetHome?.sheltered)return deskControl(ctx,s,'dock:expedition','Greyhaven');
    const visit=s.p?.senetHome,line=visit?.shop;
    if(line==='shopRack'&&s.buttons.some(b=>b.action==='expedition:copy')){
      if(!visit.reading&&!visit.numberUp)return deskControl(ctx,s,'expedition:copy','Tobin shop');
      if(visit.reading)return deskControl(ctx,s,visit.numberUp?'expedition:copy':'expedition:flip','Tobin shop');
    }
    if(line==='shopRack'||line==='shopLast')return deskControl(ctx,s,line==='shopRack'?'expedition:receipt':'expedition:next','Tobin shop');
    return;
  }
  if(opt['compare-calls']&&s.page==='log')return deskControl(ctx,s,'recorder','radio log');
  if(opt['wick-escape']&&s.mode==='station'&&s.dom.tab==='wickDeck')return deskControl(ctx,s,'launch','Wick deck');
  if(opt['wick-glass']&&s.mode==='station'){
    const actions=['print','window','receive','deck','next'];
    if(!s.p?.dig?.reading)actions.unshift('compare');
    const action=actions.find(key=>s.buttons.some(b=>b.action==='expedition:'+key&&!b.disabled));
    if(action)return deskControl(ctx,s,'expedition:'+action,'darkroom');
    return;
  }
  if(opt['wick-flight']&&s.mode==='station'){
    if(s.p?.dig?.brief)return deskControl(ctx,s,'expedition:depart','evacuation');
    return;
  }
  if(opt['golden-anchor']&&s.mode==='station'&&s.p?.dig?.room){
    const has=key=>s.buttons.some(b=>b.action==='expedition:'+key&&!b.disabled);
    const actions=['shelf','walk','show','trace','light','ramp','stow','board','next'];
    if(opt['golden-anchor']==='give')actions.unshift('give-docket');
    const action=actions.find(has);
    if(action)return deskControl(ctx,s,'expedition:'+action,'excavation');
    return;
  }
  if(opt['rift-crossing']&&s.mode==='station'&&s.m?.step===1){
    if(!/cancel launch/i.test(s.buttons.find(b=>b.action==='launch')?.label||''))return deskControl(ctx,s,'launch','expedition');
    return;
  }
  if((opt['office-log']||opt['four-birthdays'])&&s.page==='notebook'){
    const group=s.buttons.find(b=>b.action==='bookgroup:installation');
    if(!group)throw Error('No installations recorded');
    if(!group.cls.includes('active'))return deskControl(ctx,s,group.action,'notebook');
    const row=s.buttons.find(b=>b.action?.startsWith('bookentry:')&&b.label.includes('orbital sorting office'));
    if(!row)throw Error('Missing Greyhaven sorting office');
    if(!row.cls.includes('active'))return deskControl(ctx,s,row.action,'notebook');
    if(opt['four-birthdays'])return deskControl(ctx,s,'birthday:home','post');
    if(!every(st,'inspectBelt',2300))return;
    const orbit=s.buttons.find(b=>b.action==='orbit:right'&&b.hit);
    if(!orbit)throw Error('Missing notebook turntable');
    if(await input.click(orbit,'turn the sorting office')){
      ledger.event(s,'press','rotate office');
      if(st.turnedOffice)st.readOffice=true;
      st.turnedOffice=true;
    }
    return;
  }
  if(opt['four-birthdays']){
    const press=action=>deskControl(ctx,s,action,'post');
    if(s.page==='map')return press(localPlotAction(ctx,s));
    if(s.mode==='station'){
      if(opt['four-birthdays']==='return'){
        if(s.p.port!=='Leeds')return press('launch');
        return press(s.dom.tab==='bar'?'postreply':'dock:bar');
      }
      if(s.p.birthday.active&&s.p.port==='Leeds')return press('launch');
      if(s.dom.tab!=='dispatch')return press('dock:dispatch');
      if(!s.p.birthday.active)return press(s.buttons.find(b=>b.offer?.includes('Four birthdays'))?.action);
      return press(s.p.birthday.count<4?'birthday:deliver':'birthday:'+opt['four-birthdays']);
    }
  }
  if(opt['voss-visit']){
    const visit=action=>deskControl(ctx,s,action,'university');
    if(s.page==='map')return visit(localPlotAction(ctx,s));
    if(s.mode==='station'){
      if(s.p.port!=='Cambridge')return visit('launch');
      if(s.dom.tab!=='expedition')return visit('dock:bar');
      const has=key=>s.buttons.some(b=>b.action==='expedition:'+key);
      const branch=opt['voss-visit'];
      if(has('join'))return visit('expedition:'+(branch==='later'?'later':'join'));
      if(has('paper'))return visit('expedition:'+branch);
      if(has('turn')&&branch==='paper'&&/Turn the docket over/.test(text))return visit('expedition:turn');
      return visit('expedition:next');
    }
  }
  if(opt['dead-letters']&&s.mode==='station'){
    const press=action=>deskControl(ctx,s,action,'letters');
    if(s.m)return press('launch');
    if(s.p.bats<5)return press(s.buttons.some(b=>b.action==='supply:bats')?'supply:bats':'service');
    if(s.dom.tab!=='dispatch')return press('dock:dispatch');
    const notice=s.buttons.find(b=>b.action?.startsWith('readposting:')&&b.label.includes('Dead letters'));
    // A fresh visit can have no installation posting. Use the same visible
    // board control as the pilot, and stop if the desk never offers one.
    if(!notice&&(ctx.state.mailRefreshes||0)<6&&s.buttons.some(b=>b.action==='refreshjobs'&&!b.disabled))
      return press('refreshjobs');
    if(!notice)throw Error('No sorting office on this visit');
    if(notice.pressed!=='true')return press(notice.action);
    return press(s.buttons.find(b=>b.action?.startsWith('takeposting:'))?.action);
  }
  if(opt['tide-board']&&s.mode==='station'){
    const press=action=>deskControl(ctx,s,action,'ferry');
    if(s.m&&s.m.kind!=='dock')return press('launch');
    if(s.dom.tab!=='dispatch')return press('dock:dispatch');
    if(!s.m){
      const offer=s.buttons.find(b=>b.offer?.includes('The shallow crossing'));
      if(!offer)throw Error('Missing school ferry contract');
      if(s.p.freeHold===0){
        const prefix='clearhold:'+offer.action.split(':')[1]+',board,';
        const quote=s.buttons.find(b=>b.action?.startsWith(prefix)&&/^Sell 1 × /.test(b.label)&&!b.disabled);
        if(!quote)throw Error('No single-unit quote for the school ferry recorder');
        return press(quote.action);
      }
      return press(offer.action);
    }
    return press('surveyhandoff:'+opt['tide-board']);
  }
  if(opt['noon-copy']&&s.mode==='station'){
    const press=action=>deskControl(ctx,s,action,'noon');
    if(s.m&&s.m.kind!=='dock')return press('launch');
    if(s.dom.tab!=='dispatch')return press('dock:dispatch');
    if(!s.m)return press(s.buttons.find(b=>b.offer?.includes('Three seconds to noon'))?.action);
    return press('surveyhandoff:deliver');
  }
  if(opt['greyhaven-home']&&s.mode==='station'){
    const press=action=>deskControl(ctx,s,action,'tobin');
    const t=s.p.tobin,has=action=>s.buttons.some(b=>b.action===action&&!b.disabled);
    if(t.counter)return press('dock:concourse');
    if(s.dom.tab!=='refuge')return press('dock:refuge');
    if(has('refuge:tell'))return press('refuge:'+opt['greyhaven-home']);
    if(t.inside){
      if(t.lifted)return press('refuge:tin');
      if(has('refuge:lift'))return press('refuge:lift');
      return;
    }
    if(!t.lifted&&has('refuge:tin'))return press('refuge:tin');
    return press('refuge:next');
  }
  if(opt['lantern-sortie']&&s.mode==='station')return deskControl(ctx,s,'launch','sortie');
  if(opt['lantern-refit']&&s.mode==='station'){
    const press=action=>deskControl(ctx,s,action,'lantern');
    if(s.m?.step===5){
      if(s.dom.tab!=='refuge')return press('dock:refuge');
      if(s.p.desk)return press('refuge:'+(s.p.inquiry?'desk':opt['lantern-refit']));
      if(!s.p.inquiry&&s.p.lanternLine>=2)return press('refuge:desk');
      return press('refuge:next');
    }
    const stock=['repair','bats','bots'].map(k=>s.buttons.find(b=>b.action==='supply:'+k));
    if(!stock[0])return press('service');
    const next=stock.find(b=>b&&!b.disabled);
    if(next)return press(next.action);
    throw Error('Missing essential supplies at Lantern Anchor');
  }
  if(opt['beckford-exam']&&s.mode==='station'){
    const atBench=s.buttons.some(b=>b.action==='beckford:bench');
    if(!atBench)return deskControl(ctx,s,'beckford:next','lab');
    const reading=s.dom.text,open=s.buttons.some(b=>b.action==='beckford:lamp');
    if(s.p.exam!=null)return deskControl(ctx,s,open?'beckford:bench':'beckford:next','lab');
    if(!open)return deskControl(ctx,s,'beckford:bench','lab');
    if(/Turn the stone under/.test(reading))return deskControl(ctx,s,'beckford:left','lab');
    if(/Light the lamp|Dim the lamp without/.test(reading))return deskControl(ctx,s,'beckford:lamp','lab');
    return;
  }
  if(opt['hearth-escape']&&s.mode==='station')return deskControl(ctx,s,'launch','escape');
  if(opt['berth-inquiry']&&s.mode==='station')return tugDesk(ctx,s);
  if(opt['pale-patrol']&&s.mode==='station'){
    if(s.m)return deskControl(ctx,s,'launch','patrol');
    if(s.dom.tab!=='dispatch')return deskControl(ctx,s,'dock:dispatch','patrol');
    const ward=s.buttons.find(b=>b.action?.startsWith('readposting:')&&b.label.includes('Morning Rounds'));
    if(ward&&ward.pressed!=='true')return deskControl(ctx,s,ward.action,'patrol');
    if(!/Combat patrol/i.test(s.dom.text))throw Error('Missing patrol posting');
    const assignment=s.buttons.find(b=>b.action?.startsWith('takeposting:'));
    return deskControl(ctx,s,assignment?.action,'patrol');
  }
  if(opt['pale-work']&&s.mode==='station'){
    // Reserve exactly one unit on the disposable replay pilot. Keep all
    // other freight aboard and never accept a buy quote or a bulk sale.
    const reserve=s.m?s.m.kind==='fieldSurvey':st.reserveRecorder;
    if(reserve&&s.p.freeHold===0){
      if(s.dom.tab!=='market')return deskControl(ctx,s,'dock:market','clock');
      if(!s.buttons.some(b=>b.action==='stock:hold'&&b.cls.includes('active')))
        return deskControl(ctx,s,'stock:hold','clock');
      const units=Number(s.buttons.find(b=>b.action==='transact')?.label.match(/^Sell (\d+)\b/)?.[1]);
      if(!units)throw Error('No commodity available to make room for the timing recorder');
      return deskControl(ctx,s,units===1?'transact':'lot:-1','clock');
    }
    if(s.m)return weatherDesk(ctx,s);
    if(s.dom.tab!=='dispatch')return deskControl(ctx,s,'dock:dispatch','clock');
    const offer=s.buttons.find(b=>/Telemetry sweep|Silent relay|Signal drift/.test(b.offer));
    if(!offer)throw Error('No local clock survey on this board');
    if(s.p.freeHold===0&&!offer.disabled){
      st.reserveRecorder=true;
      return deskControl(ctx,s,'dock:market','clock');
    }
    return deskControl(ctx,s,offer.action,'clock');
  }
  if(opt['pale-search']&&s.mode==='station'){
    if(s.m&&s.m.kind!=='dock')return deskControl(ctx,s,'launch','suit');
    if(s.dom.tab!=='dispatch')return deskControl(ctx,s,'dock:dispatch','suit');
    const action=s.m?s.buttons.find(b=>['surveyhandoff:tag','surveyhandoff:jori'].includes(b.action)):
      s.buttons.find(b=>b.offer?.includes('A borrowed suit'));
    if(!action)throw Error('Missing rescue assignment or infirmary record');
    return deskControl(ctx,s,action.action,'suit');
  }
  if(s.p?.earning&&s.page==='contacts'&&!s.m){
    if(!s.buttons.some(b=>b.action==='contactband:Solars'&&b.pressed==='true'))
      return deskControl(ctx,s,'contactband:Solars','dispatch');
    const dock=s.buttons.find(b=>b.action?.startsWith('contactdock:')&&b.label==='Dock'&&!b.disabled);
    if(dock)return deskControl(ctx,s,dock.action,'dispatch');
    const port=s.buttons.find(b=>b.action?.startsWith('contact:')&&b.pressed!=='true'&&
      (/station|planet|spaceport|orbital|Foundry/i.test(b.label)||s.contacts?.some(c=>c.id===Number(b.action.slice(8))&&PORT.includes(c.kind)&&!c.hostile)));
    if(port)return deskControl(ctx,s,port.action,'dispatch');
  }
  if(opt['pale-relief']&&s.page==='contacts'){
    const selected=s.buttons.some(b=>b.action==='contactband:Solars'&&b.pressed==='true');
    if(!selected)return deskControl(ctx,s,'contactband:Solars','lab');
    const lab=s.buttons.find(b=>b.action?.startsWith('contact:')&&/Pale Reach|Willard Research/.test(b.label));
    if(!lab)throw Error('No research station in solar returns');
    const command=(s.p.rescue?'contactdock:':'goto:')+lab.action.split(':')[1];
    return deskControl(ctx,s,s.buttons.some(b=>b.action===command)?command:lab.action,'lab');
  }
  if(opt['pale-relief']&&s.p?.rescue&&s.mode==='station'){
    if(opt['watch-copy']&&!s.p.watch){
      const action=s.dom.tab==='paleWatch'?'palecopy:'+opt['watch-copy']:'dock:paleWatch';
      return deskControl(ctx,s,action,'lab');
    }
    const repair=s.buttons.find(b=>b.action==='supply:repair');
    if(!repair)return deskControl(ctx,s,'service','lab');
    if(!repair.disabled)return deskControl(ctx,s,repair.action,'lab');
    const worn=s.buttons.find(b=>/^(repairgun:|repairlauncher:|thruster:repair\/)/.test(b.action));
    if(worn)return deskControl(ctx,s,worn.action,'lab');
    return;
  }
  if(opt['hearth-witness']&&s.mode==='station'){
    if(s.p.reoffer||s.p.apron==='reoffer')st.declinedPlan=true;
    const sign=opt.reoffer&&!st.declinedPlan?'departure:later':'departure:join';
    const mail=opt['tune-cradle']&&!s.p.tuned?['departure:tune','departure:message']:['departure:close'];
    const choices=s.p.reoffer?['acceptstory','dock:dispatch']:
      [...mail,sign,'departure:'+opt['hearth-witness'],'departure:leave','departure:review','departure:next','departure:open','dock:departure'];
    const action=choices.find(key=>s.buttons.some(b=>b.action===key));
    return deskControl(ctx,s,action,'witness');
  }
  if(opt['hearth-ledger']&&s.mode==='station'){
    if(s.p.port!=='Manhattan')return deskControl(ctx,s,'launch','apron');
    const action=['departure:review','departure:next','departure:open','dock:departure','acceptstory'].find(key=>s.buttons.some(b=>b.action===key));
    return deskControl(ctx,s,action,'apron');
  }
  if((opt['hearth-return']||opt['hearth-ledger'])&&s.page==='map')return deskControl(ctx,s,localPlotAction(ctx,s),'hearth');
  if(opt['until-pale-diversion']&&s.mode==='station'){
    if(s.m?.kind!=='cruiserRun')throw Error('Start after the canteen meeting');
    if(!s.buttons.some(b=>b.action==='launch'&&/cancel/i.test(b.label)))await deskControl(ctx,s,'launch','greyfin');
    return;
  }
  if(opt['kade-return']&&s.mode==='station'){
    const slow=opt['listen-clocks']&&s.buttons.find(b=>b.action?.startsWith('captain:clock-')&&b.label.includes('−11:00'));
    const action=slow?slow.action:s.p.port==='Willard Research Station'?'launch':
      s.dom.tab!=='captain'?'captain:open':
      s.buttons.some(b=>b.action==='captain:freedom')?'captain:'+opt['kade-return']:'captain:next';
    return deskControl(ctx,s,action,'strider');
  }
  if(opt['sable-escort']&&s.mode==='station'&&s.p.port==='California Minor'){
    return deskControl(ctx,s,s.dom.tab==='borderBrief'?'borderlaunch':'launch','convoy');
  }
  if(opt['freight-desk']&&s.mode==='station'&&s.p.port==='Willard Research Station'){
    if(s.p.statement)return;
    const reply=s.buttons.some(b=>b.action==='freightdesk:continue');
    return deskControl(ctx,s,'freightdesk:'+(reply?'continue':opt['freight-desk']),'freight');
  }
  if(opt['observe-witness']||opt['relay-clearance']){
    if(s.page==='map')return deskControl(ctx,s,localPlotAction(ctx,s),'crossing');
    if(s.mode==='station'&&s.m?.kind==='witness')return deskControl(ctx,s,'launch','crossing');
  }
  if(opt['copper-table']){
    if(s.page==='map')return deskControl(ctx,s,localPlotAction(ctx,s),'copper');
    if(s.mode==='station'){
      if(!s.p.witness||s.p.port!=='California Minor')throw Error('Start after Milo’s crossing');
      const action=s.dom.tab==='bar'?s.m?'warning:open':'acceptstory':
        s.dom.tab!=='warning'?'dock:bar':
        s.buttons.some(b=>b.action==='warning:count')?'warning:'+(opt['bench-record']||'private'):
        s.buttons.some(b=>b.action==='warning:withhold')&&opt['gate-statement']==='withhold'?'warning:withhold':
        s.buttons.some(b=>b.action==='warning:accept')?'warning:'+opt['copper-table']:'warning:next';
      return deskControl(ctx,s,action,'copper');
    }
  }
  if(opt['hearth-return']&&s.mode==='station'&&s.m?.kind==='dock'){
    const action=['warning:next','warning:open','dock:bar'].find(key=>s.buttons.some(b=>b.action===key));
    return deskControl(ctx,s,action,'hearth');
  }
  if(opt['fenn-visit']&&(s.mode==='station'||s.page==='map'))return visitNell(ctx,s);
  // Take the ship named on the refit note when this yard sells it. A course to
  // another yard is left to the caller.
  const refit=s.buttons.find(b=>/^storyrefit:ship\//.test(b.action||'')&&/^See /.test(b.label||''));
  if(st.refit||s.mode==='station'&&!s.m&&refit&&['dispatch','concourse'].includes(s.dom.tab)){
    if(refit&&['dispatch','concourse'].includes(s.dom.tab)){
      st.refit={index:Number(refit.action.split('/')[1]),tab:s.dom.tab};
      return deskControl(ctx,s,refit.action,'refit');
    }
    if(s.page==='shipExchange')return deskControl(ctx,s,'exchangecomplete','refit');
    if(s.p?.ship===st.refit.index){
      const tab=st.refit.tab;
      if(s.dom.tab!==tab)return deskControl(ctx,s,'dock:'+tab,'refit');
      delete st.refit;return dockedPolicy(ctx,s);
    }
    if(s.mode!=='station'||s.dom.tab!=='ships')throw Error('The refit note did not open the yard');
    if(!s.buttons.some(b=>b.action==='pickware:'+st.refit.index&&b.cls.includes('active')))
      throw Error('The recommended ship was not selected');
    return deskControl(ctx,s,'transact','refit');
  }
  // Follow the outbound fitting advice once per empty socket. Verify the
  // highlighted gun and the advertised action before spending pilot funds.
  const ferryOrder=s.p?.chapter===12&&s.m?.step===5||s.p?.chapter===11&&s.m?.source==='story'&&s.m.step===1;
  const hangar=s.buttons.find(b=>b.action?.startsWith('hangargun:'));
  if(s.mode==='station'&&s.p?.fittings&&(hangar||st.outbound||ferryOrder||!s.m&&[4,5].includes(s.p.chapter))){
    const offer=hangar??s.buttons.find(b=>b.action?.startsWith('checkgun:'));
    const bank=s.p.fittings.primary.filter(Number.isInteger).length;
    if((s.dom.tab==='dispatch'||s.dom.tab==='concourse')&&offer){
      st.outbound={index:offer.action.split(':')[1],bank,tab:s.dom.tab};
      return deskControl(ctx,s,offer.action,'outbound');
    }
    if(s.dom.tab==='outfit'&&st.outbound){
      const wanted=st.outbound;
      const swap=s.buttons.find(b=>b.action==='fit:swap');
      if(bank>wanted.bank||wanted.swapped&&!swap){st.outbound=null;return deskControl(ctx,s,'dock:'+wanted.tab,'outbound');}
      if(!s.buttons.some(b=>b.action==='pickware:'+wanted.index&&b.cls.includes('active')))
        throw Error('The recommended gun was not selected');
      if(swap&&!swap.disabled){wanted.swapped=true;return deskControl(ctx,s,'fit:swap','outbound')}
      if(s.buttons.some(b=>b.action==='fit:add'&&!b.disabled))return deskControl(ctx,s,'fit:add','outbound');
      if(wanted.bought||!s.buttons.some(b=>b.action==='transact'&&/Buy to locker/.test(b.label)))
        throw Error('No open socket for the suggested gun');
      return deskControl(ctx,s,'transact','outbound');
    }
  }
  const usable = s.buttons.filter(b => b.action && b.hit && !b.disabled && !NEVER.has(b.action));
  const find = action => usable.find(b => b.action === action);
  const tried = b => st.pageTries[b.action] || 0;
  let choice = null, why = '';
  if (s.mode === 'home' || s.page === 'home' || s.page === 'campaigns') { choice = find('slot:' + (ctx.opt.slot || 'classic')) || find('campaigns'); why = 'start or continue the story campaign'; }
  else if(find('ashby:faces')&&find('ashby:windows')){
    choice=find('ashby:'+ctx.opt['ashby-question']);why='ask Lonner about the shuttle';
  }
  else if (s.page === 'pause') { choice = find('back'); why = 'resume'; }
  else {
    if (find('launch') && /cancel launch/i.test(find('launch').label)) return; // holding for traffic
    // A primary button on a card can lead to another room. The same link in
    // the station menu is only a way to look around.
    const inContent = b => b.zone !== 'nav' && !['back', 'pause', 'skip'].includes(b.action) && (b.action !== 'launch' || /^Launch for /.test(b.label)) && (!/^dock:(?!outfit|bar)/.test(b.action) || /primary/.test(b.cls));
    const primaries = usable.filter(b => /primary/.test(b.cls) && inContent(b) && tried(b) < 3);
    const answers = usable.filter(b => b.zone === 'actions' && /(^|\s)act(\s|$)/.test(b.cls) && !/primary/.test(b.cls) && inContent(b) && tried(b) < 3);
    const needsService = s.p && s.mode === 'station' && !s.p.recruitment && (s.p.hull < s.maxHull - .5 || s.p.bots < 5 || s.p.bats < 5) && st.servicedPort !== s.p.port + ':' + (s.m ? s.m.step : 'x');
    // Between chapters, read the story card at Dispatch before leaving.
    const board = s.mode === 'station' && !s.m && s.p && !s.p.recruitment && !find('acceptstory') && s.dom.tab !== 'dispatch' && find('dock:dispatch');
    const boardKey = s.p && s.p.port + ':' + s.p.chapter + ':' + s.p.rank;
    if (find('acceptstory') && tried(find('acceptstory')) < 3) { choice = find('acceptstory'); why = 'story card'; }
    else if (s.p?.earning && s.dom.tab==='dispatch' && !s.m && s.mode==='station' &&
             usable.some(b=>b.action.startsWith('takeposting:')&&tried(b)<2)) {
      choice=usable.find(b=>b.action.startsWith('takeposting:')&&tried(b)<2);
      why='take the highlighted assignment toward the next call';
    }
    else if (primaries.length) { choice = primaries[0]; why = 'primary action'; }
    // A single job may pay less than the next rank needs. Reopen the
    // same board on return even though the pilot has not levelled up.
    else if (board && (s.p.earning || st.boardRead !== boardKey)) { st.boardRead = boardKey; choice = board; why = 'read the story card'; }
    else if (answers.length) { choice = answers.sort((a, b) => tried(a) - tried(b))[0]; why = 'first offered answer'; }
    else if (s.p && s.mode === 'station' && !s.p.recruitment && shopChoice(s, find, tried)) { [choice, why] = shopChoice(s, find, tried); }
    else if (serviceStock(s) && (st.stockTries = st.stockPort === s.p.port ? st.stockTries + 1 : 1) <= 24) { st.stockPort = s.p.port; return deskControl(ctx, s, serviceStock(s), 'supplies'); }
    else if (needsService && find('service') && tried(find('service')) < 2) { choice = find('service'); why = 'open repairs and resupply before launch'; st.servicedPort = s.p.port + ':' + (s.m ? s.m.step : 'x'); }
    else if (find('launch') && tried(find('launch')) < 4) { choice = find('launch'); why = 'launch'; }
    else if (find('back') && tried(find('back')) < 3) { choice = find('back'); why = 'back'; }
    else if (find('next')) { choice = find('next'); why = 'next'; }
  }
  if (!choice) { if (every(st, 'noChoice', 20000)) { say('no usable button on', s.mode + '/' + s.page, '·', usable.map(b => b.action).join(' ')); ledger.anomaly(s, 'no-button', 'No button to press on ' + s.mode + '/' + s.page + ' "' + (s.dom && s.dom.h1) + '"'); } return; }
  st.pageTries[choice.action] = tried(choice) + 1;
  if (tried(choice) === 3) ledger.anomaly(s, 'button-no-effect', 'Pressed "' + choice.label + '" [' + choice.action + '] three times on "' + (s.dom && s.dom.h1) + '" with no change');
  say('press', '"' + choice.label + '"', '[' + choice.action + ']', '·', why);
  ledger.event(s, 'press', choice.label + ' [' + choice.action + '] · ' + why);
  await input.click(choice, why);
  st.pageSince = Date.now() - (skip ? 0 : 700); // let the page answer before judging it again
  await sleep(250);
}
