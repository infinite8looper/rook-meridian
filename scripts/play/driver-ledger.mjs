/*
 * The record of a campaign play-through: one row per mission step, per cinematic and per
 * docked visit, every caption with its voice clip, anomalies, deaths and frame-rate figures.
 * Fed only with observed snapshots; writes <out>/ledger/chapter-NN.json and .md.
 */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

const pad = (n, w = 2) => String(n).padStart(w, '0');
const round = (n, d = 0) => n == null || !Number.isFinite(n) ? null : +n.toFixed(d);
const slug = text => String(text || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
const cell = text => String(text ?? '').replace(/\|/g, '/').replace(/\s+/g, ' ');

export class Ledger {
  constructor({ out, say, meta, problems }) {
    Object.assign(this, { out, say, meta, problems });
    this.chapters = new Map(); this.shotCount = new Map(); this.open = {}; this.captionOpen = {}; this.lastWrite = 0;
    this.perf = { samples: 0, fpsSum: 0, fpsMin: Infinity, below10: 0, below30: 0, flight: { samples: 0, fpsSum: 0, fpsMin: Infinity, simSum: 0, wallSum: 0 }, simSum: 0, wallSum: 0 };
    this.deaths = 0; this.retries = 0; this.loads = [{ at: 'run start', load1: round(os.loadavg()[0], 1) }];
  }
  chapter(n) {
    if (!this.chapters.has(n)) this.chapters.set(n, { chapter: n, rows: [], captions: [], events: [], anomalies: [], deaths: 0, retries: 0 });
    return this.chapters.get(n);
  }
  shotPath(label, s) {
    const ch = s && s.chapter || 1, n = (this.shotCount.get(ch) || 0) + 1; this.shotCount.set(ch, n);
    const where = !s ? 'x' : s.mode === 'cine' ? 'scene' : s.m ? 's' + pad(s.m.step) + '-' + s.m.kind : 'pre';
    const file = path.join(this.out, 'shots', 'ch' + pad(ch), pad(n, 3) + '-' + where + '-' + slug(label) + '.webp');
    if (s) this.chapter(ch).events.push({ t: this.clock(s), type: 'shot', text: path.basename(file) });
    return file;
  }
  clock(s) { return round((s.wall - Date.parse(this.meta.started)) / 1000, 1); }
  load(label) { const entry = { at: label, load1: round(os.loadavg()[0], 1) }; this.loads.push(entry); return entry.load1; }
  event(s, type, text) { this.chapter(s.chapter).events.push({ t: this.clock(s), type, text, step: s.m ? s.m.step : null }); }
  anomaly(s, type, text) {
    const entry = { t: this.clock(s), type, text, step: s.m ? s.m.step : null, mode: s.mode };
    this.chapter(s.chapter).anomalies.push(entry); for (const row of Object.values(this.open)) if (row) row.anomalies.push(type + ': ' + text);
    this.say('ANOMALY', type, '·', text);
  }
  death(s) { this.deaths++; this.chapter(s.chapter).deaths++; for (const row of Object.values(this.open)) if (row) row.deaths++; this.event(s, 'death', (s.dom && s.dom.h1) || 'ship lost'); }

  newRow(s, type, key, fields) {
    return { chapter: s.chapter, type, key, ...fields, wallStart: this.clock(s), wallSeconds: 0, gameSeconds: 0, flightSeconds: 0, frames: 0, load1: round(os.loadavg()[0], 1),
      hullStart: s.p ? round(100 * s.p.hull / (s.maxHull || 100)) : null, shieldStart: s.p ? round(100 * s.p.shield / (s.maxShield || 100)) : null, hullEnd: null, shieldEnd: null, hullLost: 0,
      killsStart: s.p ? s.p.kills : 0, kills: 0, deaths: 0, retries: 0, creditsStart: s.p ? s.p.credits : null, creditsEnd: null, from: s.p ? s.p.system + (s.p.port ? ' · ' + s.p.port : ' · space') : '', to: '',
      distance: 0, flown: { autopilot: 0, formation: 0, dock: 0, lane: 0, jump: 0, manual: 0, combat: 0, sequence: 0 }, fpsSum: 0, fpsSamples: 0, fpsMin: null, captions: 0, anomalies: [] };
  }
  closeRow(slot, s) {
    const row = this.open[slot]; if (!row) return; this.open[slot] = null;
    row.wallSeconds = round(row.wallSeconds, 1); row.gameSeconds = round(row.gameSeconds, 1); row.flightSeconds = round(row.flightSeconds, 1); row.distance = round(row.distance);
    row.hullLost = round(row.hullLost, 1); row.fps = row.fpsSamples ? round(row.fpsSum / row.fpsSamples) : null; row.fpsMin = round(row.fpsMin); delete row.fpsSum; delete row.fpsSamples; delete row.killsStart;
    for (const k of Object.keys(row.flown)) row.flown[k] = round(row.flown[k]);
    row.how = Object.entries(row.flown).filter(([, v]) => v >= 1).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + v + 's').join(', ');
    if (row.type === 'step' && row.flightSeconds > 90 && row.captions === 0 && row.kills === 0) row.anomalies.push('quiet-leg: ' + row.flightSeconds + ' s of flight with no caption and no kill');
    this.chapter(row.chapter).rows.push(row); this.write(row.chapter);
    this.say('ROW', row.type, row.label, '· wall', row.wallSeconds + 's', '· hull', row.hullStart + '→' + row.hullEnd, '· kills', row.kills, '· deaths', row.deaths, '· retries', row.retries, '· dist', row.distance, '·', row.how);
  }
  observe(s, prev) {
    const dt = s.dt || 0;
    if (s.fps != null && dt > 0) {
      const P = this.perf; P.samples++; P.fpsSum += s.fps; P.fpsMin = Math.min(P.fpsMin, s.fps); if (s.fps < 10) P.below10++; if (s.fps < 30) P.below30++; P.simSum += s.gameClock - prev.gameClock; P.wallSum += dt;
      if (s.mode === 'flight' && prev.mode === 'flight') { const F = P.flight; F.samples++; F.fpsSum += s.fps; F.fpsMin = Math.min(F.fpsMin, s.fps); F.simSum += s.simTime - prev.simTime; F.wallSum += dt; }
    }
    // Which rows are open now.
    const stepKey = s.m?.source === 'job' ? 'job:' + s.m.title + ':' + s.m.step :
      s.m?.source === 'story' ? 'step:' + s.m.index + ':' + s.m.step : s.p ? (s.p.recruitment ? 'opening' : 'between:' + s.p.chapter) : 'menu';
    if (!this.open.step || this.open.step.key !== stepKey) {
      this.closeRow('step', s);
      this.open.step = this.newRow(s, s.m ? 'step' : 'interlude', stepKey, s.m ? { index: s.m.step, kind: s.m.kind, objective: s.m.text, label: 'step ' + s.m.step + ' ' + s.m.kind } : { index: null, kind: stepKey.split(':')[0], objective: stepKey === 'opening' ? 'Recruitment at the Hearth arrivals bar' : stepKey === 'menu' ? 'Title and campaign menu' : 'Between chapters', label: stepKey });
    }
    const sceneKey = s.mode === 'cine' && s.cine ? 'scene:' + s.cine.number + ':' + s.cine.title + ':' + s.cine.total : s.mode === 'station' && s.p ? 'dock:' + s.p.port : null;
    if ((this.open.scene ? this.open.scene.key : null) !== sceneKey) {
      this.closeRow('scene', s);
      if (sceneKey) this.open.scene = this.newRow(s, s.mode === 'cine' ? 'scene' : 'docked', sceneKey, s.mode === 'cine' ? { index: s.m ? s.m.step : null, kind: 'cinematic', objective: s.cine.title + ' (' + s.cine.total + ' frames)', label: 'cinematic ' + s.cine.title } : { index: s.m ? s.m.step : null, kind: 'docked', objective: 'Docked at ' + s.p.port, label: 'docked ' + s.p.port, rooms: [] });
    }
    if (this.open.scene && this.open.scene.type === 'docked' && s.dom && s.dom.tab && !this.open.scene.rooms.includes(s.dom.tab)) this.open.scene.rooms.push(s.dom.tab);
    // Accumulate.
    let how = null;
    if (s.mode === 'flight' && s.f) how = s.f.sequence ? 'sequence' : s.f.transit ? (s.f.transit.lane ? 'lane' : 'jump') : s.f.warp ? 'jump' : s.f.mouseFlight || s.f.lastHitAgo < 3 ? 'combat' : s.f.maneuver === 'wing' ? 'formation' : s.f.maneuver === 'dock' ? 'dock' : s.f.maneuver === 'goto' ? 'autopilot' : 'manual';
    else if (s.mode === 'approach') how = 'sequence';
    let moved = 0;
    if (prev && prev.f && s.f && s.p && prev.p && s.p.system === prev.p.system) { const d = Math.hypot(s.f.pos[0] - prev.f.pos[0], s.f.pos[1] - prev.f.pos[1], s.f.pos[2] - prev.f.pos[2]); if (d < 4000) moved = d; }
    for (const row of Object.values(this.open)) {
      if (!row || !dt) continue;
      row.wallSeconds += dt; row.gameSeconds += Math.max(0, s.gameClock - prev.gameClock); row.frames += Math.max(0, s.frames - prev.frames);
      if (s.mode === 'flight' && prev.mode === 'flight') row.flightSeconds += Math.max(0, s.simTime - prev.simTime);
      if (how) row.flown[how] += dt; row.distance += moved;
      if (s.fps != null) { row.fpsSum += s.fps; row.fpsSamples++; row.fpsMin = row.fpsMin == null ? s.fps : Math.min(row.fpsMin, s.fps); }
      if (s.p) {
        row.hullEnd = round(100 * s.p.hull / (s.maxHull || 100)); row.shieldEnd = round(100 * s.p.shield / (s.maxShield || 100)); row.creditsEnd = s.p.credits; row.kills = s.p.kills - row.killsStart;
        row.to = s.p.system + (s.p.port ? ' · ' + s.p.port : ' · space');
        if (prev.p && s.p.hull < prev.p.hull) row.hullLost += 100 * (prev.p.hull - s.p.hull) / (s.maxHull || 100);
      }
    }
    this.captions(s, prev);
    if (s.wall - this.lastWrite > 60000) { this.lastWrite = s.wall; this.write(s.chapter, s); }
  }
  captions(s, prev) {
    const current = { cine: s.cine, radio: s.radio, dialogue: s.dialogue, notice: s.dom && s.dom.toast ? { speaker: 'notice', line: s.dom.toast } : null };
    // A voice clip counts as playing when a media element with that source is unpaused and its clock moved.
    const playing = [];
    if (s.audio && prev && prev.audio) for (const a of s.audio.elements) { const before = prev.audio.elements.find(b => b.src === a.src); if (!a.paused && !a.muted && a.volume > 0 && before && a.time > before.time + .01) playing.push(a.src); }
    for (const channel of Object.keys(current)) {
      const now = current[channel], open = this.captionOpen[channel];
      if (open && (!now || now.line !== open.text || now.speaker !== open.speaker)) { open.off = this.clock(s); open.seconds = round(open.off - open.on, 1); open.gameSeconds = round(s.gameClock - open.gameOn, 1); open.frames = s.frames - open.frameOn; this.captionOpen[channel] = null; }
      if (now && !this.captionOpen[channel]) {
        const entry = { chapter: s.chapter, step: s.m ? s.m.step : null, channel, speaker: now.speaker, text: now.line, shot: now.shot || undefined, on: this.clock(s), off: null, seconds: null, gameOn: round(s.gameClock, 2), frameOn: s.frames, gameSeconds: null, frames: null,
          clip: s.audio ? s.audio.expectedClip : null, clipHeardPlaying: false, otherVoiceHeard: null, gameSaysSpeaking: false, audioContexts: s.audio ? s.audio.contexts.join(',') : '' };
        this.captionOpen[channel] = entry; this.chapter(s.chapter).captions.push(entry); if (channel !== 'notice') for (const row of Object.values(this.open)) if (row) row.captions++;
        if (/checkpoint restored/i.test(now.line)) { this.retries++; this.chapter(s.chapter).retries++; for (const row of Object.values(this.open)) if (row) row.retries++; this.anomaly(s, 'retry', now.line); }
      }
      const entry = this.captionOpen[channel];
      if (entry && s.audio) {
        if (s.audio.speaking) entry.gameSaysSpeaking = true;
        if (!entry.clip && s.audio.expectedClip && (s.cine || s.radio || s.dialogue) === now) entry.clip = s.audio.expectedClip;
        if (entry.clip && playing.some(src => decodeURIComponent(src).endsWith(entry.clip) || entry.clip.endsWith(decodeURIComponent(src)))) entry.clipHeardPlaying = true;
        else if (!entry.clipHeardPlaying && playing.find(src => /voice/i.test(src))) entry.otherVoiceHeard = playing.find(src => /voice/i.test(src));
      }
    }
  }
  totals(c) {
    const rows = c.rows.filter(r => r.type === 'step' || r.type === 'interlude');
    const sum = k => round(rows.reduce((t, r) => t + (r[k] || 0), 0), 1);
    return { wallSeconds: sum('wallSeconds'), gameSeconds: sum('gameSeconds'), flightSeconds: sum('flightSeconds'), distance: sum('distance'), kills: sum('kills'), hullLost: sum('hullLost'), deaths: c.deaths, retries: c.retries, captions: c.captions.filter(x => x.channel !== 'notice').length,
      captionsWithClip: c.captions.filter(x => x.clip && x.channel !== 'notice').length, captionsHeardPlaying: c.captions.filter(x => x.clipHeardPlaying).length, anomalies: c.anomalies.length, stepsCompleted: c.rows.filter(r => r.type === 'step' && !r.incomplete).length };
  }
  performance() {
    const P = this.perf, F = P.flight;
    return { fpsMean: P.samples ? round(P.fpsSum / P.samples, 1) : null, fpsMin: round(P.fpsMin, 1), samples: P.samples, samplesBelow30: P.below30, samplesBelow10: P.below10, gameClockPerWallSecond: P.wallSum ? round(P.simSum / P.wallSum, 3) : null,
      flightFpsMean: F.samples ? round(F.fpsSum / F.samples, 1) : null, flightFpsMin: round(F.fpsMin, 1), flightSimPerWallSecond: F.wallSum ? round(F.simSum / F.wallSum, 3) : null };
  }
  write(n, s = null, extra = {}) {
    const c = this.chapter(n), dir = path.join(this.out, 'ledger'); fs.mkdirSync(dir, { recursive: true });
    const openRows = Object.values(this.open).filter(r => r && r.chapter === n).map(r => ({ ...r, open: true, wallSeconds: round(r.wallSeconds, 1), distance: round(r.distance) }));
    const doc = { meta: this.meta, ...extra, timingsTakenUnderLoad: this.loads, performance: this.performance(), totals: this.totals(c), rows: c.rows, openRows, captions: c.captions, anomalies: c.anomalies, events: c.events, deaths: c.deaths, consoleErrors: this.problems.consoleErrors, uncaughtExceptions: this.problems.exceptions };
    fs.writeFileSync(path.join(dir, 'chapter-' + pad(n) + '.json'), JSON.stringify(doc, null, 1));
    const perf = doc.performance, t = doc.totals, lines = [];
    lines.push('# Chapter ' + n + ' play-through ledger', '', 'Started ' + this.meta.started + ' · viewport ' + this.meta.viewport + ' · renderer ' + this.meta.renderer + ' (flags: ' + this.meta.gpuFlags + ')' + (this.meta.from ? ' · resumed from ' + this.meta.from : ' · new pilot') + (this.meta.skipScenes ? ' · SCENES SKIPPED (--skip-scenes)' : ' · scenes played at natural pace'), '');
    lines.push('TIMINGS TAKEN UNDER LOAD: 1-minute load average ' + this.loads.map(l => l.load1 + ' (' + l.at + ')').join(', ') + ' on ' + os.cpus().length + ' cores. Wall seconds are not evidence of pacing under load; use the game-clock seconds and frame counts.', '');
    if (extra.stopReason) lines.push('Run stopped: ' + extra.stopReason, '');
    lines.push('Frame rate: mean ' + perf.fpsMean + ' fps, min ' + perf.fpsMin + ' (flight mean ' + perf.flightFpsMean + ', min ' + perf.flightFpsMin + '); ' + perf.samplesBelow10 + ' of ' + perf.samples + ' samples under 10 fps. Game clock per wall second ' + perf.gameClockPerWallSecond + '; flight simulation per wall second ' + perf.flightSimPerWallSecond + '.', '');
    lines.push('Totals: wall ' + t.wallSeconds + ' s · flight ' + t.flightSeconds + ' s · distance ' + t.distance + ' · kills ' + t.kills + ' · hull lost ' + t.hullLost + '% · deaths ' + t.deaths + ' · checkpoint retries ' + t.retries + ' · steps completed ' + t.stepsCompleted + ' · captions ' + t.captions + ' (' + t.captionsWithClip + ' with a recorded clip, ' + t.captionsHeardPlaying + ' observed playing) · anomalies ' + t.anomalies, '');
    lines.push('| # | type | kind | objective | wall s | game s | flight s | frames | load | hull % | shield % | hull lost | kills | deaths | retries | credits | where | distance | flown | fps (min) | captions | anomalies |', '|-|-|-|-|-|-|-|-|-|-|-|-|-|-|-|-|-|-|-|-|-|-|');
    for (const r of [...c.rows, ...openRows]) lines.push('| ' + [r.index ?? '', r.type + (r.open ? ' (open)' : ''), r.kind, r.objective, r.wallSeconds, round(r.gameSeconds, 1), r.flightSeconds, r.frames, r.load1, r.hullStart + '→' + r.hullEnd, r.shieldStart + '→' + r.shieldEnd, r.hullLost, r.kills, r.deaths, r.retries, r.creditsStart + '→' + r.creditsEnd, r.from + (r.to && r.to !== r.from ? ' → ' + r.to : ''), r.distance, r.how || '', (r.fps ?? '') + ' (' + (r.fpsMin ?? '') + ')', r.captions, r.anomalies.join('; ')].map(cell).join(' | ') + ' |');
    lines.push('', '## Captions', '', '| on s | off s | game s | frames | step | channel | speaker | text | clip | clip heard playing | game says speaking |', '|-|-|-|-|-|-|-|-|-|-|-|');
    for (const x of c.captions.filter(x => x.channel !== 'notice')) lines.push('| ' + [x.on, x.off ?? 'open', x.gameSeconds ?? '', x.frames ?? '', x.step ?? '', x.channel, x.speaker, x.text, x.clip || 'none', x.clipHeardPlaying ? 'yes' : x.otherVoiceHeard ? 'no (other: ' + x.otherVoiceHeard + ')' : 'no', x.gameSaysSpeaking ? 'yes' : 'no'].map(cell).join(' | ') + ' |');
    lines.push('', '## On-screen notices', '');
    for (const x of c.captions.filter(x => x.channel === 'notice')) lines.push('- ' + x.on + ' s · step ' + (x.step ?? '-') + ' · ' + cell(x.text));
    lines.push('', '## Anomalies', '');
    for (const a of c.anomalies) lines.push('- ' + a.t + ' s · step ' + (a.step ?? '-') + ' · ' + a.type + ' · ' + a.text);
    if (!c.anomalies.length) lines.push('None recorded.');
    lines.push('', '## Console errors and uncaught exceptions', '');
    for (const e of [...this.problems.exceptions.map(e => 'EXCEPTION ' + e.at + ' ' + e.text), ...this.problems.consoleErrors.map(e => 'console.error ' + e.at + ' ' + e.text)]) lines.push('- ' + cell(e));
    if (!this.problems.exceptions.length && !this.problems.consoleErrors.length) lines.push('None.');
    lines.push('', '## Timeline', '');
    for (const e of c.events) if (e.type !== 'shot') lines.push('- ' + e.t + ' s · ' + e.type + ' · ' + cell(e.text));
    fs.writeFileSync(path.join(dir, 'chapter-' + pad(n) + '.md'), lines.join('\n') + '\n');
  }
  finish(s, stopReason, checkpoint) {
    const extra = { stopReason, lastCheckpoint: checkpoint, finished: new Date().toISOString() };
    for (const slot of Object.keys(this.open)) if (this.open[slot]) { this.open[slot].incomplete = true; this.open[slot].anomalies.push('row still open when the run stopped (' + stopReason + ')'); this.closeRow(slot, s); }
    for (const n of this.chapters.keys()) this.write(n, s, extra);
    fs.writeFileSync(path.join(this.out, 'ledger', 'run.json'), JSON.stringify({ meta: this.meta, ...extra, timingsTakenUnderLoad: this.loads, performance: this.performance(), deaths: this.deaths, retries: this.retries, chapters: [...this.chapters.values()].map(c => ({ chapter: c.chapter, ...this.totals(c) })), consoleErrors: this.problems.consoleErrors, uncaughtExceptions: this.problems.exceptions }, null, 1));
    this.say('performance', JSON.stringify(this.performance()));
  }
}
