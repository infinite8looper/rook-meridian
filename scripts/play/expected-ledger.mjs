#!/usr/bin/env node
// What the shipped data says should happen in "The Hollow Choir" (slot
// `classic`): chapter facts, cinematic lines, mission steps, the recorded clip
// each line resolves to and its measured length, and a STATIC prediction of
// caption timing from the game's own display rule. Nothing here is played.
//
//   node scripts/play/expected-ledger.mjs --out <dir> [--spoken <walkthrough-spoken-lines.json>]
//
// Writes <dir>/chapter-NN.json (13 files), <dir>/expected-ledger.md and
// <dir>/clip-durations.json (ffprobe cache). --spoken takes the file written by
// scripts/play/seed-chapter.mjs and adds the lines that per-chapter modules
// passed to say() / AudioDeck.speak() during the handler walkthrough.
import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { game, repoRoot } from './seed-chapter.mjs';

const lingerSeconds = 4;
function parseArgs(argv) {
  const options = { out: null, spoken: null };
  for (let i = 0; i < argv.length; i++) {
    const flag = argv[i], value = () => { if (argv[i + 1] == null) throw Error('Missing value for ' + flag); return argv[++i]; };
    if (flag === '--out') options.out = path.resolve(value());
    else if (flag === '--spoken') options.spoken = path.resolve(value());
    else throw Error('Unknown argument ' + flag);
  }
  if (!options.out) throw Error('Usage: node scripts/play/expected-ledger.mjs --out <dir> [--spoken <walkthrough-spoken-lines.json>]');
  if (options.out.startsWith(repoRoot + path.sep) || options.out === repoRoot) throw Error('Write the ledger outside the repository');
  return options;
}

// One ffprobe per clip, closed stdin, ten-second limit, eight at a time.
function probe(file) {
  return new Promise(resolve => {
    const child = execFile('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file], { timeout: 10000, killSignal: 'SIGKILL' },
      (error, stdout) => { const seconds = Number(String(stdout).trim()); resolve(error || !Number.isFinite(seconds) || seconds <= 0 ? { error: String(error?.message || 'no duration reported').split('\n')[0] } : { seconds }); });
    child.stdin?.end();
  });
}
async function measure(files, cacheFile) {
  let cache = {};
  try { cache = JSON.parse(fs.readFileSync(cacheFile, 'utf8')); } catch { /* first run */ }
  const pending = [], result = {};
  for (const file of files) {
    const stat = fs.statSync(path.join(repoRoot, file)), stamp = stat.size + ':' + Math.floor(stat.mtimeMs);
    if (cache[file]?.stamp === stamp && cache[file].seconds) result[file] = cache[file]; else pending.push([file, stamp]);
  }
  let next = 0;
  await Promise.all(Array.from({ length: 8 }, async () => {
    while (next < pending.length) { const [file, stamp] = pending[next++]; result[file] = { stamp, ...(await probe(path.join(repoRoot, file))) }; }
  }));
  fs.writeFileSync(cacheFile, JSON.stringify(result, null, 1) + '\n');
  return result;
}

function sourceLine(file, needle) {
  const lines = fs.readFileSync(path.join(repoRoot, file), 'utf8').split('\n'), at = lines.findIndex(line => line.includes(needle));
  if (at < 0) throw Error('Rule not found: ' + needle + ' in ' + file);
  return file + ':' + (at + 1);
}
const round = n => Math.round(n * 100) / 100;
const cell = text => String(text ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ');
const table = (head, rows) => rows.length ? ['| ' + head.join(' | ') + ' |', '|' + head.map(() => '-').join('|') + '|', ...rows.map(row => '| ' + row.map(cell).join(' | ') + ' |')].join('\n') : '_none_';

async function main() {
  const options = parseArgs(process.argv.slice(2));
  fs.mkdirSync(options.out, { recursive: true });
  const { run } = game();
  // The same resolution the game performs: say() splits "Speaker — line"
  // (default speaker "Flight control"), and AudioDeck.speak() looks up
  // VoiceBank.clips[VoiceBank.key(line,speaker)].
  run(`var __resolve=(line,speaker,radio)=>{line=String(line??'');if(radio){speaker=speaker??'Flight control';const split=line.indexOf(' — ');if(split>=0){speaker=line.slice(0,split);line=line.slice(split+3)}}
   const key=VoiceBank.key(line,speaker),clip=VoiceBank.clips[key]??null,shown=DisplayNames.text(line),shownSpeaker=DisplayNames.text(speaker);
   return {speaker,text:line,...(shown!==line?{displayText:shown}:{}),...(shownSpeaker!==speaker?{displaySpeaker:shownSpeaker}:{}),clip,length:line.length,...(radio?{captionSeconds:Math.max(8.3,line.length*.06+1.5)}:{})}};`);
  const data = JSON.parse(run(`JSON.stringify({classic:ClassicStory.map(c=>({number:c.number,title:c.title,displayTitle:DisplayNames.text(c.title),system:c.system,displaySystem:DisplayNames.text(c.system),location:c.location,displayLocation:DisplayNames.text(c.location),brief:c.brief,reward:c.reward,cast:c.cast,
    scenes:c.scenes.map(f=>({...__resolve(f.line,f.speaker,false),shot:f.shot})),outro:c.outro.map(f=>({...__resolve(f.line,f.speaker,false),shot:f.shot})),
    steps:c.steps.map((s,index)=>{const {kind,text,radio,...details}=s;const spoken=Object.entries(details).filter(([,v])=>typeof v==='string'&&v.includes(' — ')).map(([field,v])=>({field,...__resolve(v,undefined,true)}));
     return {index,kind,objective:text,displayObjective:DisplayNames.text(text),radio:radio?__resolve(radio,undefined,true):null,details,detailRadio:spoken}})})),
   register:Story.map(c=>({number:c.number,title:c.title,system:c.system,reward:c.reward,scenes:c.scenes.length,steps:c.steps.length,outro:c.outro.length})),
   registerClips:[...new Set(Story.flatMap(c=>[...c.scenes,...c.outro].map(f=>__resolve(f.line??f.text,f.speaker,false).clip).concat(c.steps.map(s=>s.radio?__resolve(s.radio,undefined,true).clip:null))).filter(Boolean))].length,
   clipCount:Object.keys(VoiceBank.clips).length})`));
  // Lines that modules spoke during the handler walkthrough (optional input).
  let walked = null;
  if (options.spoken) {
    walked = JSON.parse(fs.readFileSync(options.spoken, 'utf8'));
    run('var __lines=' + JSON.stringify(walked.lines.map(row => [row.line, row.speaker])));
    const resolved = JSON.parse(run(`JSON.stringify(__lines.map(([line,speaker])=>__resolve(line,speaker,false)))`));
    walked.lines.forEach((row, i) => Object.assign(row, resolved[i]));
  }
  const all = [];
  for (const chapter of data.classic) {
    for (const frame of [...chapter.scenes, ...chapter.outro]) all.push(frame);
    for (const step of chapter.steps) { if (step.radio) all.push(step.radio); all.push(...step.detailRadio); }
  }
  if (walked) all.push(...walked.lines);
  const durations = await measure([...new Set(all.map(line => line.clip).filter(Boolean))], path.join(options.out, 'clip-durations.json'));
  const failures = [];
  for (const line of all) {
    if (!line.clip) { line.noClip = true; continue; }
    line.clipFile = path.join(repoRoot, line.clip);
    const measured = durations[line.clip];
    if (measured.seconds) line.clipSeconds = round(measured.seconds); else { line.clipError = measured.error; failures.push(line.clip); }
  }
  const timing = line => {
    if (line.captionSeconds == null || line.clipSeconds == null) return;
    line.captionSeconds = round(line.captionSeconds); line.captionMinusClip = round(line.captionSeconds - line.clipSeconds);
    line.flag = line.captionMinusClip < 0 ? 'caption ends before speech' : line.captionMinusClip > lingerSeconds ? 'caption lingers over ' + lingerSeconds + ' s' : null;
  };

  const rule = {
    label: 'STATIC PREDICTION from source and clip lengths. No audio was played and no caption was observed.',
    flight: {
      set: sourceLine('src/simulation.js', 'function say(line,speaker'), formula: 'radio.time = max(8.3, line.length*0.06 + 1.5) seconds, line.length counted after "Speaker — " is removed',
      tick: sourceLine('src/simulation.js', 'radio.time=Math.max(AudioDeck.isSpeaking()'), tickFormula: 'each frame radio.time = max(AudioDeck.isSpeaking() ? 0.25 : 0, radio.time - dt)',
      shown: sourceLine('src/flight-view.js', 'if(radio&&radio.time>0){cm.classList.remove'), shownRule: 'the #comms caption is visible while radio.time > 0',
      speaking: sourceLine('src/audio.js', 'isSpeaking:()=>voiceBusy'), speakingRule: 'isSpeaking() is voiceBusy: set in speak(), cleared by the clip\'s ended event, by an error with no fallback, or by stopVoice()',
      consequence: 'While the deck reports speech the caption cannot expire. When it does not (voice off, audio never unlocked, playback not started), the caption lasts exactly max(8.3, 0.06*length + 1.5) s. A later say() of equal or higher priority replaces the caption and stops the clip; that is not predicted here.',
      overrides: ['src/sunward-return.js', 'src/bellwether.js', 'src/barrera-convoy.js', 'src/academy-flight.js', 'src/depot-assault.js'].map(file => {
        const lines = fs.readFileSync(path.join(repoRoot, file), 'utf8').split('\n');
        return lines.map((text, i) => /radio\.time=/.test(text) ? file + ':' + (i + 1) : null).filter(Boolean);
      }).flat(), overridesNote: 'These modules set radio.time themselves after say(); their captions follow per-module clip tables, not the formula, and are not tabulated.'
    },
    cinematic: {
      start: sourceLine('src/flight-view.js', 'function playScene(frames'), advance: sourceLine('src/flight-view.js', 'function advanceScene(skip'),
      inputs: [sourceLine('src/input.js', "else if(mode==='cine'){if(code==='Enter'"), sourceLine('src/input.js', "else if(mode==='cine'){if(down(1)||down(9))"), sourceLine('src/interface.js', "if(a==='next'||a==='skip'){advanceScene(")],
      formula: 'No timer. A frame stays until the player advances it (Enter, Space, pad A, the Next button) or skips the scene (Escape, pad B/Start, Skip). advanceScene() calls AudioDeck.stopVoice() first.',
      consequence: 'The minimum on-screen time of a cinematic frame is zero and the maximum is unbounded: speech is cut only if the player advances early. A driver that wants the whole take must hold each frame for at least the clip length.'
    }
  };

  const overall = { chapters: [], early: [], linger: 0, compared: 0 };
  for (const chapter of data.classic) {
    const flight = [];
    for (const step of chapter.steps) {
      if (step.radio) { timing(step.radio); flight.push({ source: 'step ' + step.index + ' radio', ...step.radio }); }
      for (const line of step.detailRadio) { timing(line); flight.push({ source: 'step ' + step.index + ' ' + line.field, ...line }); }
    }
    const moduleLines = walked && walked.chaptersCovered.includes(chapter.number) ? walked.lines.filter(row => row.chapter === chapter.number) : null, authored = new Set(flight.map(line => line.speaker + '\n' + line.text));
    for (const frame of [...chapter.scenes, ...chapter.outro]) authored.add(frame.speaker + '\n' + frame.text);
    let elsewhere = null;
    if (moduleLines) {
      const seen = new Set(); elsewhere = [];
      for (const row of moduleLines) {
        const key = row.speaker + '\n' + row.text;
        if (authored.has(key)) { for (const step of chapter.steps) if (step.radio && step.radio.speaker + '\n' + step.radio.text === key) step.radio.spokenInWalkthrough = true; continue; }
        if (seen.has(key)) continue; seen.add(key);
        const line = { source: row.via === 'say' ? 'module say()' : 'module speak() in ' + row.mode, via: row.via, mode: row.mode, priority: row.priority, atStep: row.step, speaker: row.speaker, text: row.text,
          ...(row.displayText ? { displayText: row.displayText } : {}), clip: row.clip, ...(row.clipFile ? { clipFile: row.clipFile, clipSeconds: row.clipSeconds } : { noClip: true }),
          ...(row.via === 'say' ? { captionSeconds: Math.max(8.3, row.text.length * .06 + 1.5), captionSecondsAtSay: row.caption } : {}) };
        timing(line); elsewhere.push(line); if (row.via === 'say') flight.push(line);
      }
      for (const step of chapter.steps) if (step.radio) step.radio.spokenInWalkthrough = !!step.radio.spokenInWalkthrough;
    }
    const cinematic = [...chapter.scenes.map((f, i) => ({ source: 'intro ' + (i + 1), ...f })), ...chapter.outro.map((f, i) => ({ source: 'outro ' + (i + 1), ...f })),
      ...(elsewhere || []).filter(line => line.via === 'speak')];
    const withClip = flight.filter(line => line.clipSeconds != null), early = withClip.filter(line => line.captionMinusClip < 0), linger = withClip.filter(line => line.captionMinusClip > lingerSeconds);
    const noClip = [...cinematic, ...flight].filter(line => line.noClip);
    chapter.moduleLines = elsewhere;
    chapter.captionPrediction = { label: rule.label, flightLinesCompared: withClip.length, captionEndsBeforeSpeech: early.length, captionLingers: linger.length, lingerThresholdSeconds: lingerSeconds,
      rows: withClip.map(line => ({ source: line.source, speaker: line.speaker, text: line.text, clipSeconds: line.clipSeconds, captionSeconds: line.captionSeconds, captionMinusClip: line.captionMinusClip, flag: line.flag })) };
    chapter.playerAdvancedLines = { count: cinematic.length, withClip: cinematic.filter(line => line.clipSeconds != null).length, totalClipSeconds: round(cinematic.reduce((n, line) => n + (line.clipSeconds || 0), 0)) };
    chapter.linesWithoutClip = noClip.map(line => ({ source: line.source, speaker: line.speaker, text: line.text }));
    chapter.notEnumerated = moduleLines ? 'Module lines are those the handler walkthrough reached: timed calls skipped by fast-forwarding, lines of dialogue branches not taken, lines suppressed by a higher-priority caption, and cinematic frames after the first of a skipped scene (other than the intro and outro above) are missing.'
      : 'Lines authored in per-chapter modules were not enumerated (' + (walked ? 'the walkthrough file covers chapters ' + walked.chaptersCovered.join(', ') + ' only' : 'no --spoken file') + ').';
    chapter.rule = rule;
    fs.writeFileSync(path.join(options.out, 'chapter-' + String(chapter.number).padStart(2, '0') + '.json'), JSON.stringify(chapter, null, 1) + '\n');
    overall.chapters.push({ chapter, flight, cinematic, early, linger, noClip, elsewhere });
    overall.early.push(...early.map(line => ({ chapter: chapter.number, ...line }))); overall.linger += linger.length; overall.compared += withClip.length;
  }

  const md = [];
  md.push('# Expected ledger: The Hollow Choir (classic slot)', '',
    'Generated ' + new Date().toISOString() + ' by `node scripts/play/expected-ledger.mjs ' + process.argv.slice(2).join(' ') + '` from the shipped scripts in `' + repoRoot + '`.', '',
    'This is what the data says should happen. It is not a record of play. Clip lengths were measured with ffprobe (' + Object.keys(durations).length + ' clips, ' + failures.length + ' unreadable). The voice bank holds ' + data.clipCount + ' clips in total: ' + Object.keys(durations).length + ' are attributed to a classic chapter below, ' + data.registerClips + ' belong to The Second Register\'s chapter data, and the rest (other classic module lines, free-flight and port chatter) are not attributed to a chapter here.', '',
    walked ? 'Module lines come from `' + options.spoken + '`: ' + walked.statement : 'No walkthrough file was given, so lines authored in per-chapter modules are not listed.', '',
    '## Caption display rule', '', '**' + rule.label + '**', '',
    '- Flight caption, set at `' + rule.flight.set + '`: ' + rule.flight.formula + '.', '- Counted down at `' + rule.flight.tick + '`: ' + rule.flight.tickFormula + '.',
    '- Shown at `' + rule.flight.shown + '`: ' + rule.flight.shownRule + '.', '- `' + rule.flight.speaking + '`: ' + rule.flight.speakingRule + '.', '- ' + rule.flight.consequence,
    '- ' + rule.flight.overridesNote + ' ' + rule.flight.overrides.map(at => '`' + at + '`').join(', ') + '.',
    '- Cinematic frame, `' + rule.cinematic.start + '` and `' + rule.cinematic.advance + '` (inputs ' + rule.cinematic.inputs.map(at => '`' + at + '`').join(', ') + '): ' + rule.cinematic.formula, '- ' + rule.cinematic.consequence, '',
    '## Summary', '',
    table(['Ch', 'Title', 'System', 'Reward', 'Intro', 'Steps', 'Outro', 'Module lines', 'Flight lines compared', 'Caption ends early', 'Lingers > ' + lingerSeconds + ' s', 'No clip'],
      overall.chapters.map(({ chapter, flight, early, linger, noClip, elsewhere }) => [chapter.number, chapter.displayTitle, chapter.displaySystem, chapter.reward, chapter.scenes.length, chapter.steps.length, chapter.outro.length,
        elsewhere ? elsewhere.length : 'not enumerated', flight.filter(line => line.clipSeconds != null).length, early.length, linger.length, noClip.length])), '',
    'Flight lines compared: ' + overall.compared + '. Caption predicted to end before the speech when audio does not report progress: ' + overall.early.length + '. Caption predicted to stay more than ' + lingerSeconds + ' s after the speech: ' + overall.linger + '.', '',
    '### Largest shortfalls', '',
    table(['Ch', 'Source', 'Speaker', 'Clip s', 'Caption s', 'Short by s', 'Line'], overall.early.sort((a, b) => a.captionMinusClip - b.captionMinusClip).slice(0, 25).map(line => [line.chapter, line.source, line.speaker, line.clipSeconds, line.captionSeconds, round(-line.captionMinusClip), line.text])), '');
  for (const { chapter, flight, cinematic, noClip, elsewhere } of overall.chapters) {
    md.push('## Chapter ' + chapter.number + ': ' + chapter.displayTitle, '',
      '- Title in data: ' + chapter.title + '. System: ' + chapter.system + (chapter.displaySystem !== chapter.system ? ' (shown as ' + chapter.displaySystem + ')' : '') + '. Location: ' + chapter.location + (chapter.displayLocation !== chapter.location ? ' (shown as ' + chapter.displayLocation + ')' : '') + '. Reward: ' + chapter.reward + ' cr.',
      '- Brief: ' + chapter.brief, '', '### Intro and outro (player-advanced frames)', '',
      table(['#', 'Speaker', 'Shot', 'Clip', 'Clip s', 'Line'], cinematic.filter(line => !line.via).map(line => [line.source, line.speaker, line.shot, line.clip || 'NO CLIP', line.clipSeconds ?? '', line.text])), '',
      '### Mission steps', '',
      table(['#', 'Kind', 'Objective', 'Radio speaker', 'Radio line', 'Clip', 'Clip s', 'Caption s', 'Heard in walkthrough', 'Details'], chapter.steps.map(step => [step.index, step.kind, step.objective, step.radio?.speaker ?? '', step.radio?.text ?? '(none)',
        step.radio ? step.radio.clip || 'NO CLIP' : '', step.radio?.clipSeconds ?? '', step.radio?.captionSeconds ?? '', step.radio ? step.radio.spokenInWalkthrough ?? 'not checked' : '', JSON.stringify(step.details)])), '');
    if (elsewhere) md.push('### Lines from chapter modules reached by the handler walkthrough (' + elsewhere.length + ' distinct, best effort)', '', chapter.notEnumerated, '',
      table(['Via', 'Mode', 'Step', 'Speaker', 'Clip s', 'Caption s', 'Line'], elsewhere.map(line => [line.via, line.mode, line.atStep ?? '', line.speaker, line.clipSeconds ?? 'NO CLIP', line.captionSeconds ?? 'player/module', line.text])), '');
    else md.push(chapter.notEnumerated, '');
    md.push('### Flight caption prediction (static)', '',
      table(['Source', 'Speaker', 'Clip s', 'Caption s', 'Caption - clip', 'Flag', 'Line'], flight.filter(line => line.clipSeconds != null).map(line => [line.source, line.speaker, line.clipSeconds, line.captionSeconds, line.captionMinusClip, line.flag || '', line.text])), '',
      'Lines with no recorded clip (' + noClip.length + '):', '', table(['Source', 'Speaker', 'Line'], noClip.map(line => [line.source, line.speaker, line.text])), '');
  }
  md.push('## The Second Register (register slot)', '', table(['Ch', 'Title', 'System', 'Reward', 'Intro frames', 'Steps', 'Outro frames'], data.register.map(c => [c.number, c.title, c.system, c.reward, c.scenes, c.steps, c.outro])), '',
    'Total steps: ' + data.register.reduce((n, c) => n + c.steps, 0) + ' (classic: ' + data.classic.reduce((n, c) => n + c.steps.length, 0) + ').', '');
  fs.writeFileSync(path.join(options.out, 'expected-ledger.md'), md.join('\n'));
  const worst = overall.early.slice(0, 5).map(line => 'ch' + line.chapter + ' ' + line.speaker + ' clip ' + line.clipSeconds + ' s vs caption ' + line.captionSeconds + ' s');
  console.log(JSON.stringify({ out: options.out, clipsMeasured: Object.keys(durations).length, unreadable: failures, flightLinesCompared: overall.compared, captionEndsBeforeSpeech: overall.early.length, captionLingers: overall.linger, worst,
    noClipPerChapter: Object.fromEntries(overall.chapters.map(({ chapter, noClip }) => [chapter.number, noClip.length])), moduleLinesPerChapter: Object.fromEntries(overall.chapters.map(({ chapter, elsewhere }) => [chapter.number, elsewhere ? elsewhere.length : null])) }, null, 1));
  if (failures.length) process.exitCode = 1;
}
main().catch(error => { console.error(error); process.exitCode = 1; });
