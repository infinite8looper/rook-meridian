// Mission one resumes on the landing pad. The receipt and reply belong to the
// pilot so the next chapter can remember the conversation after a reload.
const wardReplies = {
  warn: {
    label: 'Tell me next time.',
    answer: 'Fair. Next time I ask you to cover a transport, you get the same briefing as the captain. Even if it costs me a pilot.',
    callback: 'A promise is a promise, Rook. Ashby is carrying something Intelligence wants. They haven’t told me what. Now you know exactly as much as I do.'
  },
  crew: {
    label: 'Did her crew get a say?',
    answer: 'My daughter pulls second watch on the Alder. She voted yes. I asked her to sit this run out and she told me where I could stick my transfer papers.',
    callback: 'Alder’s second watch sends its regards. My daughter says you’re the first patrol pilot who ever asked what the deckhands wanted.'
  }
};

function wardOnPad() {
  return p?.slot === 'classic' && p.port === 'Pittsburgh' && p.mission?.source === 'story'
    && p.mission.index === 0 && p.mission.landingBrief === 'alder';
}

function wardBriefingBody() {
  const reply = Object.hasOwn(wardReplies, p.wardReply) && wardReplies[p.wardReply];
  const response = reply
    ? '<p><b>Rook</b> “' + esc(reply.label) + '”</p><p><b>Ward</b> “' + esc(reply.answer) + '”</p>'
    : '<div class="actions">' + Object.entries(wardReplies).map(([id, line]) => button(line.label, 'wardreply:' + id)).join('') + '</div>';
  return '<article class="leftcard"><span class="eyebrow">Landing pad · USV Alder</span><h2>Freight money</h2>' +
    '<p>The captain counts the sealed freight cases as they come off the ramp. Ward gives her a receipt. She tears the patrol insignia off the top before she signs.</p>' +
    '<p><b>Captain</b> “We said one trip, Ellis. Next week this is a flour boat again.”</p>' +
    '<p><b>Rook</b> “She knew they’d come. You paid her to draw them out?”</p>' +
    '<p><b>Ward</b> “Someone’s been selling convoy schedules. Only three desks got this one. The Alder gets her hazard pay and you get yours.”</p>' +
    response + (reply ? '<p><b>Ward</b> “Get your ship squared away. The search wings are assembling outside the debris field. Meet me up there when you’re ready.”</p>' : '') + '</article>';
}

function answerWard(id) {
  if (!wardOnPad() || mode !== 'station' || p.wardReply || !Object.hasOwn(wardReplies, id)) return;
  p.wardReply = id;
  log('Foundry landing pad · Rook asked Ward: ' + wardReplies[id].label);
  save();
  stationPage('concourse');
  AudioDeck.speak(wardReplies[id].answer, 'Ward');
}

function patrolAnchor(stage) {
  const port = world.find(e => e.name === 'Pittsburgh');
  return V.add(port.pos, stage.offset);
}

function buildRescue(stage) {
  const pos = patrolAnchor(stage);
  const mission = p.mission;
  const craft = add('escort', stage.targetName, V.add(pos, [0,0,mission.rescueDistance || 0]), {
    model: stage.model, scale: stage.scale, r: stage.radius, mission: true,
    rescue: true, health: mission.rescueHull ?? stage.health, maxHealth: stage.health,
    vel: [0, 0, 0], yaw: 0
  });
  if (mission.rescueEngaged) return spawnRescueWave(stage, craft);
  return craft;
}

function spawnRescueWave(stage, craft) {
  const n = p.mission.n;
  const end = stage.waveEnds.find(limit => limit > n);
  let first;
  for (let i = n; i < end; i++) {
    const offset = [Math.cos(i * 2.4) * 270, 55 + i * 7, Math.sin(i * 2.4) * 270];
    const enemy = makeEnemy(V.add(craft.pos, offset), true, i, stage);
    enemy.rescueAttacker = true;
    first ??= enemy;
  }
  return first;
}

function updateRescueCraft(craft, range, dt) {
  if (p.mission.rescueEngaged && step().speed) {
    craft.vel = [0,0,step().speed];
    craft.pos = V.add(craft.pos, V.mul(craft.vel,dt));
    p.mission.rescueDistance = (p.mission.rescueDistance || 0) + step().speed * dt;
  }
  if (p.mission.rescueEngaged || range > 800) return;
  p.mission.rescueEngaged = true;
  const first = spawnRescueWave(step(), craft);
  focusId = objectiveId = first.id;
  say(step().distress);
  save();
}

function resetRescue() {
  p.mission.n = 0;
  delete p.mission.rescueHull;
  delete p.mission.rescueEngaged;
  delete p.mission.rescueDistance;
  buildStage(false);
  notify('Rescue failed · distress checkpoint restored');
  save();
}

// Follow the actual lane corridor from the depot. Distance along the corridor
// is saved independently of the player's position and the current camera.
function buildAlder(stage) {
  const entry = world.find(e => e.laneRoute === 'Fort Bush → Pittsburgh' && e.laneLeg === 0);
  const exit = getE(entry.mate);
  const axis = V.unit(V.sub(exit.pos, entry.pos));
  const intercept = dist(entry.pos, exit.pos) * .58;
  const state = p.mission.convoy ??= {meters:stage.kind === 'kill' ? intercept : 0, hull:150};
  return add('escort', 'USV Alder', V.add(entry.pos, V.mul(axis, state.meters)), {
    model:7, scale:5.2, r:13, mission:true, convoy:true, axis, intercept,
    yaw:Math.atan2(axis[0], axis[2]), pitch:Math.asin(axis[1]), health:state.hull, maxHealth:150
  });
}

function flyAlder(craft, distance, dt) {
  if (step()?.kind !== 'escort' || distance > 500) {
    craft.vel = [0,0,0];
    return;
  }
  const state = p.mission.convoy;
  const travel = Math.min(85 * dt, craft.intercept - state.meters);
  craft.vel = V.mul(craft.axis, travel / Math.max(dt,.001));
  craft.pos = V.add(craft.pos, V.mul(craft.axis, travel));
  state.meters += travel;
  if (state.meters >= craft.intercept) progressStage();
}

function releasePatrolShip(craft, stage) {
  // Hand the survivor back to civilian flight so it can reach a real berth.
  if (craft.rescue && !stage.speed) {
    craft.mission = craft.rescue = false;
    craft.awaitingRepair = true;
    return;
  }
  delete craft.bomber;
  craft.kind = 'traffic';
  craft.mission = false;
  craft.convoy = craft.rescue = false;
  craft.routeDestination = world.find(e => e.name === 'Pittsburgh').id;
  craft.fire = 3;
}

function wardLogEntry() {
  if (p.slot !== 'classic' || !Object.hasOwn(wardReplies,p.wardReply)) return '';
  return '<details class="section"><summary>Foundry · Conversation with Ellis Ward</summary>' +
    wardBriefingBody() + '</details>';
}
