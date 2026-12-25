/* Adaptive chamber score, recorded performances and cockpit mix. */
(function (global) {
  'use strict';
  const clamp = (value, lo, hi) => Math.max(lo, Math.min(hi, value));
  const hz = note => 440 * Math.pow(2, (note - 69) / 12);
  const cueTimes = Object.create(null);
  let recorderOutput;
  let ctx, mix, music, synth, effects, engine, engineTone, engineFilter, engineRush, noise, echoSend, engineOvertone;
  let masterLevel = 0.68, musicOn = true, voiceOn = false, voiceFallback = false, speechToken = 0, duck = false, unlocked = false;
  let tickTime = 0, nextBeat = 0, count = 0, panIndex = 0;
  let library = [], lastTrack = '', playing = null, mediaGroup = '', mediaToken = 0, tracksAccepted = false;
  let warningAudio=null;
  let voiceAudio=null,voiceKey=null,voiceBusy=false,voicePlayAttempt=0,conversationToken=null;
  let filmMix=false,filmOutput,turnHeld=false;
  let wantedGroup = '', groupSince = 0, retryAt = 0;
  const rejected = new Set();

  function smooth(param, value, time = .08) {
    param.setTargetAtTime(value, ctx.currentTime, Math.max(.005, time));
  }
  function gain(value, destination) {
    const node = ctx.createGain(); node.gain.value = value; node.connect(destination); return node;
  }
  function pan(destination, position) {
    if (!position || !ctx.createStereoPanner) return destination;
    const n = ctx.createStereoPanner(); n.pan.value = clamp(position, -1, 1); n.connect(destination); return n;
  }
  function oscillator(type, frequency, destination) {
    const o = ctx.createOscillator(); o.type = type; o.frequency.value = frequency; o.connect(destination); return o;
  }
  function filter(type, freq, q, target) {
    const f = ctx.createBiquadFilter(); f.type=type; f.frequency.value=freq; f.Q.value=q; f.connect(target); return f;
  }
  function envelope(destination, at, duration, volume, attack) {
    const node = gain(0, destination), p = node.gain;
    p.setValueAtTime(.00001, at);
    p.exponentialRampToValueAtTime(Math.max(.00002, volume), at + Math.min(attack, duration*.7));
    p.exponentialRampToValueAtTime(.00001, at + duration); return node;
  }
  function startSource(source, at, end, nodes) {
    source.onended = () => { source.disconnect(); for (const node of nodes) node.disconnect(); };
    source.start(at); source.stop(end + .01);
  }
  function tone(to, at, type, f0, f1, duration, volume, attack=.01, pos=0, cutoff=0, delay=0) {
    const p = pan(to, pos), a = envelope(p, at, duration, volume, attack);
    const tail = [a]; if (p !== to) tail.push(p);
    if (delay) { const send = gain(delay, echoSend); a.connect(send); tail.push(send); }
    const out = cutoff ? filter('lowpass', cutoff, .55, a) : a; if (out !== a) tail.push(out);
    const o = oscillator(type, Math.max(1,f0), out);
    o.frequency.setValueAtTime(Math.max(1,f0),at);
    if (f0 !== f1) o.frequency.exponentialRampToValueAtTime(Math.max(1,f1), at + duration);
    startSource(o,at,at+duration,tail);
  }
  function air(at, type, f0, f1, duration, volume, q=.9, attack=.008, pos=0, to=effects) {
    const p = pan(to,pos), a = envelope(p,at,duration,volume,attack), f=filter(type,f0,q,a);
    f.frequency.setValueAtTime(f0,at); f.frequency.exponentialRampToValueAtTime(f1,at+duration);
    const s=ctx.createBufferSource(); s.buffer=noise; s.loop=true; s.connect(f);
    const nodes=[a,f]; if(p!==to) nodes.push(p); startSource(s,at,at+duration,nodes);
  }
  // One isolated return for the desk and notebook. Fade the entire line,
  // including sample tails and the hook strike scheduled ahead of time.
  const pumpCues=new Set(['pump-crank','pump-shaft','pump-bleed','pump-water']);
  let pumpBus;
  function stopPump(){
    if(!pumpBus)return;
    const old=pumpBus,now=ctx.currentTime;pumpBus=null;
    old.gain.setValueAtTime(1,now);
    old.gain.linearRampToValueAtTime(0,now+.012);
    setTimeout(()=>old.disconnect(),35);
    for(const name of pumpCues)delete cueTimes[name+'-'];
  }
  // Low Water. The camera shows the shaft turning four times per second
  // at 4.40. Use the 24-tooth drive and its harmonics as a tachometer.
  // Hand over to the loaded sound on the water cue, so closing the line
  // before that stage can never start the water or the hook strike.
  function pumpDrive(to,at,position,volume,loaded){
    for(const harmonic of loaded?[1]:[1,2,3]){
      const speed=4*24*harmonic,p=pan(to,position),amp=gain(0,p);
      const o=oscillator(harmonic===1?'triangle':'sine',loaded?speed:0,amp);
      const level=amp.gain,peak=volume*(loaded?.047:.059)/harmonic;
      level.setValueAtTime(0,at);
      if(loaded){
        o.frequency.setValueAtTime(speed,at);
        o.frequency.linearRampToValueAtTime(.95*speed,at+.6);
        level.linearRampToValueAtTime(peak,at+.12);
        level.linearRampToValueAtTime(.74*peak,at+.6);
        level.linearRampToValueAtTime(.7*peak,at+3.68);
      }else{
        o.frequency.setValueAtTime(0,at);
        o.frequency.linearRampToValueAtTime(speed,at+2.22);
        level.linearRampToValueAtTime(.35*peak,at+.46);
        level.linearRampToValueAtTime(peak,at+2.18);
        level.linearRampToValueAtTime(.82*peak,at+3.8);
      }
      level.linearRampToValueAtTime(0,at+3.95);
      startSource(o,at,at+3.95,p===to?[amp]:[amp,p]);
    }
  }
  let pumpDischarge;
  function primePumpSpill(){
    // One short, non-looping take. Air pockets in the pipe make damped
    // resonances of different sizes. The first slugs give way to a spray.
    if(!pumpDischarge){
      const rate=16000;
      pumpDischarge=ctx.createBuffer(1,4*rate,rate);
      const data=pumpDischarge.getChannelData(0);
      let seed=7429;
      const random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
      let low=0,mid=0,hiss=0,surge=.32;
      for(let i=0;i<data.length;i++){
        const t=i/rate,r=random()-.5;
        low+=.068*(r-low);mid+=.39*(r-mid);hiss+=.8*(r-hiss);
        surge=clamp(surge+r*.014+(t<.72?.00009:(.86-surge)*.0008),.3,1);
        data[i]=(low*.75+mid*.25+(hiss-mid)*.093)*surge*Math.min(1,t*12);
      }
      for(let j=0;j<380;j++){
        const t=random()*3.92,f=(t<.48?132:245)+random()**2*1510;
        const start=Math.floor(t*rate),w=2*Math.PI*f/rate,decay=Math.exp(-f/(rate*10));
        // A short resonator with a slight upward chirp as each bubble
        // escapes. Two samples of history avoid per-sample trigonometry.
        const gain=(.04+.145*random())*(t<.48?1.4:1),k=2*decay*Math.cos(w),drift=2*decay*w*Math.sin(w)*.00012;
        let a=0,b=Math.sin(w)*gain;
        const end=Math.min(1120,data.length-start,rate*48/f);
        for(let i=0;i<end;i++){
          data[start+i]+=b*Math.min(1,i/13,(end-i)/40);
          const next=(k-i*drift)*b-decay*decay*a;
          a=b;b=next;
        }
      }
    }
  }
  function pumpSpill(to,at,position,volume){
    primePumpSpill();
    const p=pan(to,position),level=gain(0,p),s=ctx.createBufferSource();
    // Keep the metal-on-metal strike distinct above the running water.
    level.gain.setValueAtTime(.52*volume,at);
    for(const [time,v] of [[2.35,.52],[2.53,.37],[2.78,.37],[3.03,.52],[3.68,.52],[3.98,0]])
      level.gain.linearRampToValueAtTime(v*volume,at+time);
    s.buffer=pumpDischarge;s.connect(level);
    startSource(s,at,at+4,p===to?[level]:[level,p]);
  }
  function makeGraph() {
    const AC=global.AudioContext || global.webkitAudioContext; if(!AC) return false;
    ctx=new AC();
    const limiter=ctx.createDynamicsCompressor(); limiter.threshold.value=-12; limiter.knee.value=16;
    limiter.ratio.value=5; limiter.attack.value=.004; limiter.release.value=.16; limiter.connect(ctx.destination);
    filmOutput=gain(masterLevel,limiter);
    mix=gain(filmMix?0:masterLevel,limiter); music=gain(1,mix); synth=gain(musicOn ? .66:0,music); effects=gain(.8,mix);
    const delay=ctx.createDelay(2), feedback=ctx.createGain(); delay.delayTime.value=.358; feedback.gain.value=.24;
    const low=filter('lowpass',1750,.45,feedback); feedback.connect(delay); delay.connect(low);
    echoSend=gain(.22,delay); delay.connect(synth);
    const n=Math.ceil(ctx.sampleRate*1.5); noise=ctx.createBuffer(1,n,ctx.sampleRate); const noiseData=noise.getChannelData(0);
    let seed=0x15d187; for(let i=0;i<n;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;noiseData[i]=seed/2147483648-1;}
    engine=gain(0,mix); engineFilter=filter('lowpass',120,.6,engine);
    engineTone=oscillator('sawtooth',37,engineFilter); engineTone.start();
    engineOvertone=oscillator('triangle',75,gain(.4,engineFilter)); engineOvertone.start();
    const rushing=ctx.createBufferSource(); rushing.buffer=noise; rushing.loop=true;
    engineRush=gain(.1,engine); rushing.connect(filter('bandpass',450,.45,engineRush)); rushing.start();
    themeBus=gain(1,synth);
    if(global.SampleAudio&&typeof fetch==='function'){
      samples=new global.SampleAudio(ctx);
      for(const file of ['laser','missile','fighter-1','freighter-1','capital-1','lane','gate','hole','idle','thrust','carrier-cloak'])samples.load('effects/'+file);
      for(const file of ['drum','snare','rack','chain'])samples.load(file);
    }
    if(ctx.createConvolver){
      hall=ctx.createConvolver();const length=Math.floor(ctx.sampleRate*1.8),ir=ctx.createBuffer(2,length,ctx.sampleRate);
      for(let ch=0;ch<2;ch++){const data=ir.getChannelData(ch);let last=0;
        for(let i=0;i<length;i++){last=.53*last+.47*(Math.random()*2-1);data[i]=i>ctx.sampleRate*.025?last*Math.exp(-i/(ctx.sampleRate*.30)):0}}
      hall.buffer=ir;hall.connect(gain(.20,synth));themeBus.connect(hall);
    }
    return true;
  }
  function unlock() {
    if(turnHeld)return;
    try { if (!ctx && !makeGraph()) return; unlocked=true;
      if(ctx.state!=='running') { const resume=ctx.resume(); if(resume?.catch) resume.catch(()=>{}); }
      if(playing?.el.paused && musicOn && !document.hidden&&!turnHeld) attemptPlay(playing);
    } catch { /* Audio remains optional on devices without an available audio output. */ }
  }
  function updateVolumes() {
    if(warningAudio&&(filmMix||document.hidden||turnHeld))stopWarning();
    if(warningAudio)warningAudio.volume=masterLevel;
    if(voiceAudio)voiceAudio.volume=masterLevel*(warningAudio?.4:1);
    if(!ctx) return;
    smooth(mix.gain,filmMix||document.hidden||turnHeld?0:masterLevel,.045);
    smooth(filmOutput.gain,(document.hidden||turnHeld)?0:masterLevel,.045);
    smooth(music.gain,musicOn ? (duck ? .38 : .92)*targetQuiet:0,.45);
    smooth(synth.gain,playing?.ready ? 0:.66,.7);
    if(playing && !playing.node) playing.el.volume=clamp(masterLevel*(musicOn&&!filmMix ? (duck ? .13 : .32):0),0,1);
    if(!musicOn) nextBeat=0;
  }
  function setVolume(v) { const value=Number(v); if(Number.isFinite(value)) {masterLevel=clamp(value,0,1);updateVolumes();} }
  function setMusic(on) {
    musicOn=!!on;
    if(!musicOn && playing) playing.el.pause();
    if(musicOn && playing && unlocked && !document.hidden&&!turnHeld) attemptPlay(playing);
    updateVolumes();
  }
  // One interruptible bar performance at a time, including the lesson
  // box at Quiet Reach. A new key also cuts short the reference take.
  let glassBus=null;
  function stopGlasses(){
    if(!glassBus)return;
    const bus=glassBus;glassBus=null;
    bus.gain.setTargetAtTime(0,ctx.currentTime,.008);
    setTimeout(()=>bus.disconnect(),70);
  }
  function stopVoice() {
    stopGlasses();
    speechToken++;conversationToken=null;duck=false;voiceBusy=false;if(voiceAudio){voiceAudio.pause();voiceAudio=null}
    try { if(global.speechSynthesis?.speaking || global.speechSynthesis?.pending) global.speechSynthesis.cancel(); }catch{}
    updateVolumes();
  }
  // A recorded alarm call plays over whoever is speaking, who drops behind it
  // until it ends. The dialogue channel and its token are left alone.
  function warn(line,speaker) {
    const clip=VoiceBank.clips[VoiceBank.key(line,speaker)];
    if(!clip||warningAudio||!voiceOn||!unlocked||filmMix||document.hidden||turnHeld)return;
    const audio=warningAudio=new Audio(clip);
    const done=()=>{if(warningAudio===audio){warningAudio=null;updateVolumes()}};
    audio.volume=masterLevel;audio.onended=audio.onerror=done;
    audio.play().catch(done);updateVolumes();
  }
  function stopWarning() { if(warningAudio){warningAudio.pause();warningAudio=null} }
  function setVoice(on) { voiceOn=!!on; if(!voiceOn) {stopWarning();stopVoice()} }
  function setVoiceFallback(on) { const next=!!on;if(next!==voiceFallback)stopVoice();voiceFallback=next; }
  function syncRecordedVoice() {
    const audio = voiceAudio;
    const attempt = ++voicePlayAttempt;
    if (document.hidden||turnHeld) {
      audio.pause();
      return;
    }
    audio.play().catch(() => {
      // Hiding the tab can reject an earlier play() after the same take has resumed.
      if (voiceAudio === audio && attempt === voicePlayAttempt) audio.onerror();
    });
  }
  function stopConversation() {
    stopGlasses();
    if(conversationToken===speechToken)stopVoice();
  }
  function playConversation(speaker,lines,delayMs=0) {
    stopConversation();
    // Someone else at the table can answer without borrowing the current
    // speaker's voice. Preserve the same stop token across the exchange.
    const takes=lines.filter(Boolean).map(take=>typeof take==='string'?{speaker,line:take}:take)
      .filter(take=>take.line&&VoiceBank.clips[VoiceBank.key(take.line,take.speaker)]);
    let index=0;
    function advance(){
      if(index>=takes.length)return;
      const take=takes[index++];speak(take.line,take.speaker,0,advance);
    }
    // Give the three pipe strokes time to ring. Leaving the room,
    // Stop and Replay must also cancel an answer that has not begun.
    if(delayMs>0&&takes.length&&voiceOn&&unlocked&&!filmMix){
      stopVoice();
      const token=conversationToken=speechToken;
      setTimeout(()=>{
        if(conversationToken!==token||speechToken!==token)return;
        conversationToken=null;
        if(!document.hidden)advance();
      },delayMs);
    }else advance();
  }
  function speak(line,speaker='',offset=0,afterRecording) {
    if(!voiceOn||!unlocked||!line||filmMix)return;
    stopVoice();const token=speechToken;voiceBusy=true;
    if(afterRecording)conversationToken=token;
    const done=()=>{
      if(token!==speechToken||!voiceBusy)return;
      voiceAudio=null;voiceBusy=false;duck=false;conversationToken=null;updateVolumes();
      afterRecording?.();
    };
    const display=global.DisplayNames?.text||String;
    let fellBack=false;
    const fallback=()=>{
      if(token!==speechToken||fellBack)return;fellBack=true;voiceAudio=null;
      if(afterRecording||!voiceFallback||document.hidden||turnHeld||!global.speechSynthesis||!global.SpeechSynthesisUtterance){done();return}
      try{const profile=VoiceBank.profile(speaker),u=new global.SpeechSynthesisUtterance(display(line));
        u.voice=VoiceBank.selectVoice(speaker,global.speechSynthesis.getVoices());
        u.lang=u.voice?.lang||'en-US';u.rate=profile.rate;u.pitch=profile.pitch;u.volume=masterLevel;
        u.onstart=()=>{if(token===speechToken){duck=true;updateVolumes()}};u.onend=u.onerror=done;global.speechSynthesis.speak(u);
      }catch{done()}
    };
    const clip=VoiceBank.clips[VoiceBank.key(line,speaker)];
    if(clip){voiceKey=VoiceBank.key(line,speaker);voiceAudio=new Audio(clip);if(offset>0&&Number.isFinite(offset))voiceAudio.currentTime=offset;voiceAudio.volume=masterLevel;voiceAudio.onplaying=()=>{if(token===speechToken){duck=true;updateVolumes()}};voiceAudio.onended=done;voiceAudio.onerror=fallback;syncRecordedVoice()}else fallback();
  }
  // Read the installed performance for the passenger desk. Keep only the
  // small level strip once decoded. Playback stays on the dialogue channel.
  const strips=new Map();
  async function voiceStrip(key){
    const clip=VoiceBank.clips[key];
    if(!ctx||!clip)return null;
    if(strips.has(key))return strips.get(key);
    try{
      const response=await fetch(clip);
      if(!response.ok)return null;
      const audio=await ctx.decodeAudioData(await response.arrayBuffer());
      const pcm=audio.getChannelData(0),levels=new Float32Array(192);
      const stride=pcm.length/levels.length;
      for(let i=0;i<levels.length;i++){
        let energy=0;
        for(let j=Math.floor(i*stride);j<Math.floor((i+1)*stride);j++)energy+=pcm[j]*pcm[j];
        levels[i]=Math.sqrt(energy/stride);
      }
      const peak=Math.max(.001,...levels);
      const strip={seconds:audio.duration,levels:levels.map(x=>Math.sqrt(x/peak))};
      strips.set(key,strip);return strip;
    }catch{return null}
  }
  function groupForTrack(name) {
    if(/battle|danger|fight|combat|chase|hostile|ambush/.test(name)) return 'combat';
    if(/bar|room|base|station|planet|land|city|interior/.test(name)) return 'port';
    return 'flight';
  }
  function releaseTrack() {
    mediaToken++; if(!playing) return;
    const {el,node,level}=playing; playing=null;
    el.onended=el.onerror=el.onplaying=null; el.pause(); el.removeAttribute('src'); el.load();
    if(node) node.disconnect(); if(level) level.disconnect();
    updateVolumes();
  }
  function setTracks(tracks) {
    releaseTrack(); const seen=new Set(); const byUrl=new Set();
    library=(Array.isArray(tracks)?tracks:[]).filter(t=>{
      if(!t?.url || !t.name || seen.has(t.name) || byUrl.has(t.url)) return false;
      seen.add(t.name); byUrl.add(t.url); return true;
    }).map(t=>({name:String(t.name),url:t.url,group:groupForTrack(String(t.name).toLowerCase())}));
    rejected.clear(); lastTrack=''; mediaGroup=''; wantedGroup=''; retryAt=0; tracksAccepted=library.length>0;
  }
  function attemptPlay(record) {
    if(turnHeld)return;
    try { const p=record.el.play(); if(p?.catch) p.catch(err=>{
      if(playing!==record) return;
      if(err?.name==='NotAllowedError') {retryAt=ctx.currentTime+2;return;}
      if(err?.name!=='AbortError') { rejected.add(record.track.url); releaseTrack();retryAt=ctx.currentTime+.2; }
    }); }catch{rejected.add(record.track.url);releaseTrack();}
  }
  function pickTrack(group) {
    const all=library.filter(t=>!rejected.has(t.url)); if(!all.length){tracksAccepted=false;return;}
    const preferred=all.filter(t=>t.group===group), peaceful=all.filter(t=>t.group!=='combat');
    const pool=preferred.length?preferred:peaceful.length?peaceful:all;
    if(playing && pool.some(t=>t.url===playing.track.url) && !playing.el.ended){mediaGroup=group;return;}
    const alternate=pool.filter(t=>t.url!==lastTrack);const choices=alternate.length?alternate:pool;
    const track=choices[Math.floor(Math.random()*choices.length)]; releaseTrack();
    const token=++mediaToken, el=new Audio(); el.preload='auto'; el.src=track.url; el.loop=false;
    const record={el,track,node:null,level:null,ready:false}; playing=record; mediaGroup=group; lastTrack=track.url;
    try {record.node=ctx.createMediaElementSource(el);record.level=gain(.32,music);record.node.connect(record.level);}
    catch {el.volume=clamp(masterLevel*.32,0,1);}
    el.onplaying=()=>{if(token===mediaToken){record.ready=true;updateVolumes();}};
    el.onerror=()=>{if(token===mediaToken){rejected.add(track.url);releaseTrack();retryAt=ctx.currentTime+.2;}};
    el.onended=()=>{if(token===mediaToken){releaseTrack();retryAt=ctx.currentTime+.12;}};
    attemptPlay(record);
  }
  function mediaTick(now, mode, combat) {
    if(!tracksAccepted || !musicOn || now<retryAt) return;
    const group=combat?'combat':/dock|port|bar|base|hangar|trade|shop|outfit/.test(mode)?'port':'flight';
    if(wantedGroup!==group){wantedGroup=group;groupSince=now;}
    if(!playing || (mediaGroup!==group && now-groupSince>4)) pickTrack(group);
  }
  // Eight shared musical gestures per family; the system selects its own answer,
  // rhythm and orchestration. Degrees always refer to the current modal scale.
  const scales = {
    dorian:[0,2,3,5,7,9,10], lydian:[0,2,4,6,7,9,11], major:[0,2,4,5,7,9,11],
    aeolian:[0,2,3,5,7,8,10], phrygian:[0,1,3,5,7,8,10], mixolydian:[0,2,4,5,7,9,10],
    suspended:[0,2,5,7,9], pentatonic:[0,3,5,7,10], whole:[0,2,4,6,8,10]
  };
  const families = {
    Liberty:  {root:40,bpm:82,meter:8, modes:['lydian','major','dorian'],pad:'strings',leads:['horn','reed','chime'],bass:'bass',drum:'toms', progression:[0,3,5,2,0,4,3,4], call:[0,4,6,4,2,1,4,0],rhythm:[0,3,5],attack:.76},
    Bretonia: {root:38,bpm:70,meter:6, modes:['dorian','mixolydian','aeolian'],pad:'reed',leads:['harp','wood','bow'],bass:'bow',drum:'frame', progression:[0,4,2,5,0,3,1,4],call:[4,5,4,1,2,4,1,0],rhythm:[0,2,4],attack:.95},
    Kusari:   {root:42,bpm:73,meter:8, modes:['suspended','pentatonic'],pad:'glass',leads:['reed','pluck','wood'],bass:'soft',drum:'frame',progression:[0,2,0,3,0,4,1,0],call:[0,3,4,1,0,2,3,0],rhythm:[0,4,6],attack:.86},
    Rheinland:{root:37,bpm:92,meter:8, modes:['phrygian','aeolian','dorian'],pad:'horn',leads:['bow','horn','bell'],bass:'drive',drum:'metal', progression:[0,0,1,4,0,5,3,1],call:[0,1,0,4,3,1,0,-2],rhythm:[0,2,3,6],attack:.72},
    Independent:{root:40,bpm:77,meter:8,modes:['mixolydian','dorian','pentatonic'],pad:'bow',leads:['wood','harp','reed'],bass:'bass',drum:'wood',progression:[0,4,2,3,5,3,1,4],call:[0,2,4,1,0,5,4,2],rhythm:[0,3,6],attack:.76},
    Omega:    {root:35,bpm:67,meter:10,modes:['phrygian','whole','aeolian'],pad:'bow',leads:['bell','glass','horn'],bass:'drive',drum:'metal',progression:[0,1,0,3,4,1,2,0],call:[0,1,4,2,-1,0,3,1],rhythm:[0,3,6,8],attack:.92},
    Omicron:  {root:37,bpm:58,meter:8,modes:['whole','phrygian','suspended'],pad:'choir',leads:['glass','bow','bell'],bass:'soft',drum:'deep',progression:[0,2,0,4,1,3,1,0],call:[4,1,3,-1,2,4,1,0],rhythm:[1,4,7],attack:1.13},
    Sigma:    {root:39,bpm:80,meter:7,modes:['lydian','dorian','whole'],pad:'glass',leads:['chime','pluck','bell'],bass:'soft',drum:'wood',progression:[0,3,1,4,2,0,5,1],call:[0,4,2,6,3,4,1,0],rhythm:[0,2,5],attack:.85},
    Tau:      {root:42,bpm:74,meter:6,modes:['suspended','mixolydian','lydian'],pad:'strings',leads:['wood','chime','harp'],bass:'bow',drum:'frame',progression:[0,2,4,3,0,4,1,2],call:[2,3,0,1,4,3,4,0],rhythm:[0,3,5],attack:.91},
    Uncharted:{root:34,bpm:54,meter:10,modes:['whole','phrygian','suspended'],pad:'choir',leads:['glass','bell','reed'],bass:'soft',drum:'deep',progression:[0,0,2,4,0,3,1,2],call:[0,-1,3,2,0,4,1,0],rhythm:[0,4,7],attack:1.25}
  };
  function hashText(value) {
    let h=2166136261;
    for(const c of String(value))h=Math.imul(h^c.charCodeAt(0),16777619);
    return h>>>0;
  }
  function sequence(seed) {
    return () => { seed=(seed+0x6d2b79f5)>>>0;let a=seed;a=Math.imul(a^(a>>>15),a|1);a^=a+Math.imul(a^(a>>>7),a|61);return ((a^(a>>>14))>>>0)/4294967296; };
  }
  function scoreFor(name,house,profile={}) {
    const regionKey=(String(name).match(/^(Tau|Sigma|Omicron|Omega)\b/i)||[])[0];
    let region=Object.keys(families).find(k=>k.toLowerCase()===String(regionKey).toLowerCase()) || house;
    if(!families[region])region=house==='Independent Worlds'?'Independent':house==='Edge Worlds'?'Omicron':house==='Border Worlds'?'Omega':'Uncharted';
    const family=families[region], seed=hashText(name+'|'+region),random=sequence(seed),pick=n=>Math.floor(random()*n);
    const spec=profile?.music && typeof profile.music==='object'?profile.music:profile || {};
    const scale=Array.isArray(spec.scale)&&spec.scale.length>2&&spec.scale.length<=12&&spec.scale.every(v=>Number.isFinite(v)&&v>=0&&v<12)?spec.scale.slice():scales[family.modes[pick(family.modes.length)]];
    const authoredRoot=Number.isFinite(spec.root);
    let root=authoredRoot?spec.root:family.root+pick(6)-3;
    if(root>45 || root<32)root=32+((Math.round(root)-32)%12+12)%12;
    const bpm=clamp(Number.isFinite(spec.tempo)?spec.tempo:family.bpm+pick(15)-7,42,136);
    const p=family.progression.slice(),alter=1+pick(6);p[alter]=(p[alter]+(pick(2)?1:scale.length-1))%scale.length;
    const phrase=family.call.slice();const changed=1+pick(4);phrase[changed]+=pick(2)?2:-1;phrase[5]+=pick(3)-1;
    const answer=phrase.slice().reverse();answer[0]=phrase[2];answer[3]+=pick(3)-1;answer[7]=0;
    const altRhythm=family.rhythm.slice(), index=1+pick(altRhythm.length-1);
    altRhythm[index]=clamp(altRhythm[index]+(pick(2)?1:-1),altRhythm[index-1]+1,(altRhythm[index+1]??family.meter)-1);
    const lead=family.leads[pick(3)],counter=family.leads.find(l=>l!==lead);
    const bright=typeof spec.color==='string'?((hashText(spec.color)%51)/100):pick(51)/100;
    return {seed,family,region,scale,root,bpm,phrase,answer,prog:p,lead,counter,bright,altRhythm,
      pickup:pick(3), sync:pick(3), echo:.2+random()*.45, spread:.24+random()*.37, pedal:pick(3), register:pick(4)===0?12:0,
      fill:pick(family.meter-2)+1, percussion:pick(3), meter:family.meter};
  }
  const spectra={
    strings:[1,.49,.30,.15,.16,.09,.05,.06],bow:[1,.30,.48,.12,.21,.08,.11,.04],
    horn:[1,.85,.53,.25,.19,.07,.025],reed:[1,.09,.42,.032,.19,.05,.067,.018],
    glass:[1,.08,.10,.42,.032,.083,.16],choir:[1,.11,.44,.53,.18,.08,.19,.035],
    harp:[1,.42,.18,.13,.071,.04,.024],pluck:[1,.66,.48,.13,.21,.02,.06],bass:[1,.29,.18,.05],drive:[1,.58,.38,.18,.09],
    wood:[1,.065,.097,.15,.02],bell:[1,.056,.3,.029,.12,.04,.15],chime:[1,.023,.091,.28,.034],soft:[1,.08,.035]
  };
  let theme=scoreFor('New York','Liberty'),themeKey='',themeBus,targetQuiet=1,enginePower=0,driveBoost=0,scoreTempo=theme.bpm;
  const waveCache=new Map();
  function setSystem(name,house,profile={}) {
    if(!name)return;
    const spec=profile?.music || profile || {};
    const key=[name,house,spec.root,spec.tempo,spec.color,Array.isArray(spec.scale)?spec.scale.join(','):''].join('|');
    if(key===themeKey)return;
    combatUntil=0;wasCombat=false;themeKey=key;theme=scoreFor(name,house,profile);count=0;nextBeat=0;scoreTempo=theme.bpm;

  }
  function wave(name,freq,to) {
    let w=waveCache.get(name);
    if(!w && ctx.createPeriodicWave) {
      const partials=spectra[name] || spectra.soft;
      const imag=Float32Array.from([0,...partials]);
      w=ctx.createPeriodicWave(new Float32Array(imag.length),imag);waveCache.set(name,w);
    }
    const o=ctx.createOscillator();if(w)o.setPeriodicWave(w);else o.type='triangle';
    o.frequency.value=freq;o.connect(to);return o;
  }
  const articulated=new Set(['harp','pluck','bell','chime','wood']);
  function musicNote(at,voice,note,duration,volume,position=0,shape='lead') {
    if(!themeBus || volume<.0002)return;
    const padNote=shape==='pad';
    if(samples?.note(voice,themeBus,at,note,duration,volume,position,padNote?.14:.009))return;
    const pitched=hz(clamp(note,20,98)),isPluck=articulated.has(voice),pad=shape==='pad';
    const attack=pad?Math.min(duration*.24,theme.family.attack):(isPluck?.009:shape==='pulse'?.022:.075);
    const tail=pad?Math.min(.8,duration*.23):isPluck?Math.min(.32,duration*.33):Math.min(.325,duration*.27);
    const end=at+duration,env=gain(0,themeBus), p=env.gain;
    p.setValueAtTime(.00001,at);p.exponentialRampToValueAtTime(volume,at+attack);
    const middle=Math.max(at+attack+.004,end-tail);
    p.exponentialRampToValueAtTime(Math.max(.00002,volume*(isPluck&&!pad?.17:.72)),middle);
    p.exponentialRampToValueAtTime(.00001,end);
    const stereo=pan(env,position);
    const brightness=1+theme.bright;
    const cutoff=clamp(pitched*(pad?4.5:shape==='pulse'?4:7.8)*brightness,340,6200);
    const filterNode=filter('lowpass',cutoff,.6,stereo);
    if(isPluck && !pad){filterNode.frequency.setValueAtTime(cutoff,at);filterNode.frequency.exponentialRampToValueAtTime(Math.max(190,cutoff*.32),end);}
    const os=wave(voice,pitched,filterNode),nodes=[filterNode,env];if(stereo!==env)nodes.push(stereo);
    const send=gain((pad?.32:.82)*theme.echo,echoSend);env.connect(send);nodes.push(send);
    if(!isPluck){os.detune.setValueAtTime(pad?-5:-9,at);os.detune.linearRampToValueAtTime(0,at+attack);}
    if(pad&&voice!=='soft') {
      const spread=gain(.19,filterNode),osc=wave(voice,pitched*1.0038,spread);startSource(osc,at,end,[spread]);
    }
    if((voice==='bell'||voice==='glass'||voice==='chime')&&!pad){
      const ratio=voice==='bell'?2.71:voice==='glass'?2.03:3.81;
      tone(themeBus,at,'sine',pitched*ratio,pitched*ratio*.998,Math.min(duration,.73),volume*.22,.006,-position,0,.27);
    }
    startSource(os,at,end,nodes);
  }
  function degree(n) {
    const len=theme.scale.length;return theme.root+12*Math.floor(n/len)+theme.scale[((n%len)+len)%len];
  }
  // The room changes the ensemble, meter accents and bass movement. The system supplies the motif and harmony.
  const suites={
    flight:  [['cello','viola','horn','harp'],['cello','clarinet','flute','viola'],['pizz','viola','harp','horn']],
    bar:     [['pizz','upright','clarinet','brush'],['pizz','harp','flute','frame'],['pizz','upright','marimba','brush']],
    concourse:[['cello','viola','harp','flute'],['cello','horn','upright','clarinet']],
    market:  [['pizz','marimba','clarinet','frame'],['pizz','harp','upright','brush']],
    hangar:  [['spiccato','marimba','horn','anvil'],['pizz','upright','clarinet','frame']],
    dispatch:[['cello','viola','upright','harp'],['pizz','clarinet','harp','viola']],
    cinema:  [['cello','viola','flute','harp'],['cello','horn','viola','upright']],
    victory: [['cello','viola','horn','harp']],
    arrival: [['cello','viola','horn','harp']],
    anticipation:[['cello','pizz','clarinet','viola']],
    gateChallenge:[['cello','viola','horn','upright']],
    plasmaDanger:[['cello','viola','clarinet','harp']],
    lairChallenge:[['pizz','spiccato','horn','clarinet']],
    lairBattle:[['spiccato','cello','horn','snare']],
    lairRelief:[['cello','clarinet','horn','harp']],
    homeward:[['cello','harp','horn','viola'],['pizz','viola','flute','harp']],
    colony:   [['cello','harp','viola','flute']],
    silt:     [['upright','marimba','clarinet','viola']],
    gloaming: [['cello','harp','clarinet','viola']],
    linerDeck:[[]],
    linerLounge:[['upright','harp','clarinet','brush']],
    hiryuCloud:[['cello','glock','flute','viola']],
    donryuCloud:[['viola','harp','clarinet','horn']],
    gikkaDust:[['pizz','marimba','upright','frame']],
    custodyField:[['cello','pizz','clarinet','frame']],
    sigmaDanger:[['pizz','spiccato','horn','frame']],
    shelfBar: [['upright','pizz','clarinet','brush']],
    elegy:   [['cello','viola','horn','harp']],
    chase:   [['spiccato','viola','horn','snare'],['viola','spiccato','horn','drum']],
    combat:  [['spiccato','horn','viola','drum'],['spiccato','viola','horn','snare']]
  };
  let roomBed=null,lastFoley='',sceneKey='',sceneKind='flight',sceneSeed=0,combatUntil=0,wasCombat=false,hall=null,samples=null;
  function scoreScene(mode,state,combat,now){
    if(state.missionScore||state.victory||state.elegy||state.combatCleared)combatUntil=0;else if(combat)combatUntil=now+7;
    const fighting=mode==='flight'&&(state.missionScore?state.missionScore==='lairBattle':!state.victory&&(combat||now<combatUntil));
    const regional=state.veil19Music||(mode==='flight'&&state.newgateMusic?'custodyField':mode==='flight'&&state.homeward?'homeward':mode==='flight'&&state.colonyWreck?'colony':
      mode==='flight'&&state.siltField?'silt':mode==='flight'&&state.gloaming?'gloaming':state.gloaming&&state.room==='bar'?'shelfBar':
      suites[state.room]?state.room:'flight');
    const kind=state.missionScore||(state.elegy?'elegy':state.victory?'victory':state.chase?'chase':fighting||state.shot==='battle'?'combat':state.gateChallenge?'gateChallenge':state.anticipation?'anticipation':state.clearedBerth?'arrival':mode==='cinematic'||state.cinematic?'cinema':regional);
    if(mode==='menu'&&sceneKey)return;
    const key=themeKey+'|'+kind+'|'+(state.room?state.port||'':'');
    if(key!==sceneKey){
      if(sceneKind==='lairBattle'&&kind==='lairRelief'&&nextBeat&&musicOn&&!playing?.ready){
        const interval=30/scoreTempo;
        for(let at=Math.max(now,nextBeat);at<now+3;at+=interval)chamberStep(at,count++,interval);
      }
      sceneKey=key;sceneKind=kind;sceneSeed=hashText(key);count=0;nextBeat=0;
      // Visiting the quiet liner deck warms the real instruments heard through its bar door.
      const ensemble=kind==='linerDeck'?suites.linerLounge[0]:suites[kind][sceneSeed%suites[kind].length];
      if(samples)samples.ready.then(()=>{
        for(const voice of ensemble)
          for(const row of samples.instruments.get(voice)||[])samples.load(row.file);
      });
      if(themeBus){
        const old=themeBus,relief=kind==='lairRelief';themeBus=gain(relief?0:1,synth);
        if(hall)themeBus.connect(hall);
        if(relief){
          old.gain.cancelScheduledValues(now);old.gain.setValueAtTime(old.gain.value,now);
          old.gain.linearRampToValueAtTime(0,now+3);
          themeBus.gain.setValueAtTime(0,now);themeBus.gain.linearRampToValueAtTime(1,now+3);
        }else{
          const level=old.gain.value;
          old.gain.cancelScheduledValues(now);old.gain.setValueAtTime(level,now);
          smooth(old.gain,0,.28);
        }
        const clock=ctx.createOscillator();clock.onended=()=>old.disconnect();clock.start(now);clock.stop(now+(relief?3.05:2));
      }
    }
    if(fighting&&!wasCombat&&musicOn&&!playing?.ready){
      const start=now+.014;
      musicNote(start,'horn',degree(0)+12,.72,.33,-.28,'lead');
      musicNote(start+.085,'spiccato',degree(0),.52,.46,0,'pulse');
      percussion('drum',start,.65,0);percussion('snare',start+.19,.26,.32);percussion('drum',start+.34,.47,-.12);
    }
    wasCombat=fighting;
  }
  function percussion(voice,at,volume,pos){
    if(!samples?.note(voice,themeBus,at,60,2.9,volume,pos,.002))
      air(at,'bandpass',voice==='brush'?4500:600,voice==='brush'?2400:220,.12,volume*.4,.8,.008,pos,themeBus);
  }
  function chamberStep(at,beat,stepSeconds){
    const meter=theme.meter,bar=Math.floor(beat/meter),pos=beat%meter;
    const movement=Math.floor(bar/16),phrase=bar%16,variations=suites[sceneKind],
      ensemble=variations[(sceneSeed%variations.length+movement)%variations.length];
    const [bass,chordVoice,lead,color]=ensemble,port=['bar','market','hangar'].includes(sceneKind),
      fight=sceneKind==='combat'||sceneKind==='chase',film=sceneKind==='cinema',soft=film?.7:1;
    const third=theme.scale.length<6?1:2,fifth=theme.scale.length<6?3:4;
    const root=sceneKind==='homeward'?[0,fifth,third,0][bar%4]:theme.prog[(bar+(movement%3)*2)%theme.prog.length],chord=n=>degree(root+n);
    const swing=(sceneKind==='bar'||sceneKind==='linerLounge')&&pos%2?stepSeconds*.16:0;
    const note=(voice,pitch,beats,gain,pan,delay=0,pad=false)=>musicNote(at+swing+delay,voice,pitch,beats*stepSeconds,gain*soft,pan,pad?'pad':'lead');
    if(sceneKind==='plasmaDanger'){
      const pedal=degree(phrase<8?0:1)-12;
      if(!pos&&bar%2===0)note(bass,pedal,meter*1.85,.23,-.21,0,true);
      if(pos===2&&bar%4!==3)note(chordVoice,pedal+[7,8,7][bar%4],meter*1.22,.17,.25,0,true);
      if(pos===meter-2&&bar%4===1)note(lead,degree(phrase<8?1:third)+12,meter*.93,.14,-.32,.04,true);
      if(pos===1&&bar%4===3)note(color,degree(fifth)+12,2.6,.13,.41);
      return;
    }
    if(sceneKind==='lairChallenge'){
      if(pos===0||pos===3)note(bass,chord(pos===0?0:1)-12,1.25,.30,-.19);
      if(pos===meter-2&&bar%4!==3)note(chordVoice,chord(fifth),.82,.23,.23);
      if(pos===1&&bar%4===1)note(lead,degree(phrase<8?1:third),meter*1.15,.25,-.09,0,true);
      if(pos===0&&bar%4===3)note(color,degree(phrase<8?third:1)+12,meter*.84,.20,.27,0,true);
      return;
    }
    if(sceneKind==='lairBattle'){
      const accent=pos===0||pos===3||pos===meter-1;
      if(accent||pos%2===0)note(bass,chord(accent?0:fifth)-12,.69,accent?.37:.23,-.19);
      if(pos===1||pos===meter-2)note(chordVoice,chord(pos===1?third:fifth),1.25,.30,.23);
      if(pos===0&&bar%4!==3)note(lead,degree([0,1,third][bar%4]+(phrase>=8?1:0)),meter*.71,.27,-.07,0,true);
      if(pos===0||pos===3)percussion('drum',at,pos===0?.50:.30,-.12);
      if(pos===meter-2||bar%4===3&&pos===1)percussion(color,at+stepSeconds*.10,.28,.29);
      return;
    }
    if(sceneKind==='lairRelief'){
      if(!pos&&bar%2===0)note(bass,chord(0)-12,meter*1.80,.23,-.18,0,true);
      if(pos===0&&bar%4<3)note(lead,degree([fifth,third,0][bar%4]),meter*.93,.24,-.08,0,true);
      if(pos===2&&bar%2===1)note(chordVoice,chord(phrase<8?third:1)+12,meter*1.12,.20,.31,0,true);
      if((pos===1||pos===3)&&bar%4===3)note(color,chord(pos===1?0:fifth)+12,2.5,.20,.23);
      return;
    }
    if(sceneKind==='gloaming'){
      // A three-note call passes between viola and clarinet over the freight run.
      if(pos===0&&bar%2===0)note(bass,degree(0)-12,meter*1.64,.20,-.17,0,true);
      if(pos===meter-1&&bar%2===0)note(chordVoice,chord(fifth)+12,1.7,.16,.22);
      if(pos===1&&bar%4!==3)note(bar%4===2?lead:color,degree([third,1,0][bar%4]),meter*1.22,.18,bar%4===2?.3:-.26,0,true);
      return;
    }
    if(sceneKind==='linerLounge'){
      // A seven-beat promenade tune: bass and harp trade the upbeat while
      // the clarinet takes a breath at the end of its four-bar answer.
      if(pos===0||pos===4)note(bass,chord(pos===0?0:fifth)-12,1.45,.26,-.22);
      if(pos===2||pos===5)note(chordVoice,chord(pos===2?third:0)+12,1.1,.22,.32);
      if(bar%4!==3&&(pos===0||pos===3))note(lead,degree([2,4,3,0,5,2][bar%3*2+(pos===3?1:0)])+12,pos===0?2.4:3.1,.28,.08);
      if(pos===1||pos===6)percussion(color,at+stepSeconds*.09,.16,.21);
      return;
    }
    if(sceneKind==='hiryuCloud'){
      if(bar%4===3)return;
      if(pos===0)note(bass,degree(bar%2?1:0)-12,meter*1.2,.22,-.25,0,true);
      if(pos===3)note(chordVoice,degree(bar%2?5:2)+24,2,.14,.46);
      if(pos===1&&bar%4===1)note(lead,degree(4)+12,meter*1.5,.18,-.37,0,true);
      if(pos===5&&bar%4===2)note(color,degree(1),meter,.17,.23,0,true);
      return;
    }
    if(sceneKind==='donryuCloud'){
      // Two breaths from the clarinet reach over a bowed pedal. On the
      // second half of the phrase the horn answers from below.
      const turn=bar%4;
      if(pos===0&&turn%2===0)note(bass,degree(turn===0?0:1),meter*1.8,.23,-.22,0,true);
      if(pos===1&&turn!==3)note(chordVoice,degree([third,fifth,1][turn])+12,2.6,.20,.35);
      if(turn<2&&pos===3)note(lead,degree(turn===0?1:third)+12,meter*(turn===0?.92:.68),.24,-.14,0,true);
      if((turn===2&&pos===2)||(turn===3&&pos===0))note(color,degree(turn===2?fifth:third),meter*.72,.20,.13,0,true);
      return;
    }
    if(sceneKind==='gikkaDust'){
      // Plucked strings and wooden bars interlock in groups of three and
      // four. A low piano answer leaves every fourth bar nearly empty.
      const turn=bar%4;
      if(turn!==3&&(pos===0||pos===3))note(bass,chord(pos===0?0:fifth)-12,1.1,.29,-.19);
      if(turn!==3&&(pos===1||pos===4||pos===5&&turn===1))
        note(chordVoice,chord(pos===1?third:pos===4?0:fifth)+12,1.6,.22,.33);
      if(pos===meter-1&&(turn===0||turn===2))note(lead,chord(turn===0?1:0),3.2,.19,-.28);
      if((turn===1&&pos===2)||(turn===3&&pos===0))percussion(color,at,.21,.15);
      return;
    }
    if(sceneKind==='custodyField'){
      // A pair of muted plucks crosses a held bass note. The final measure
      // leaves the radio clear as the pilot reaches the prison approach.
      if(pos===0&&bar%4!==3)note(bass,chord(0)-12,meter*.84,.22,-.22,0,true);
      if((pos===2||pos===3)&&bar%4!==3)note(chordVoice,chord(pos===2?fifth:third),.65,.19,.25);
      if(bar%4===1&&pos===meter-2)note(lead,chord(1)+12,2.4,.16,.12);
      if(bar%4===2&&pos===meter-1)percussion(color,at,.16,-.32);
      return;
    }
    if(sceneKind==='sigmaDanger'){
      if(pos===0||pos===3||pos===5)note(bass,degree(pos===3?1:0)-12,.9,.29,-.18);
      if(pos===2||pos===6)note(chordVoice,degree(pos===2?1:2),.8,.20,.30);
      if(!pos&&bar%2===0)note(lead,degree(0),meter*1.2,.18,.09,0,true);
      if(pos===5&&bar%2===1)percussion(color,at,.29,-.28);
      return;
    }
    if(sceneKind==='shelfBar'){
      if(pos===0||pos===2)note(bass,chord(pos===0?0:fifth)-12,1.5,.26,-.16);
      if(pos===1||pos===meter-1)note(chordVoice,chord(third),.76,.21,.23);
      if(pos===0&&bar%4!==3)note(lead,degree([third,1,0][bar%4])+12,meter*.88,.23,.12);
      if(pos===meter-1)percussion(color,at+stepSeconds*.10,.16,-.31);
      return;
    }
    if(sceneKind==='silt'){
      if(pos===0)note(bass,chord(0)-12,meter*.81,.24,-.23);
      if(pos===1||pos===meter-1)note(chordVoice,chord(pos===1?fifth:third)+12,.8,.14,.32);
      if(bar%2===0&&pos===2)note(lead,chord([third,1,fifth,0][(bar/2)%4]),meter*1.3,.18,.08,0,true);
      if(bar%4===3&&pos===0)note(color,chord(1),meter*1.7,.16,-.3,0,true);
      return;
    }
    if(sceneKind==='colony'){
      // Six bars between the high calls. The empty measures leave room for
      // engine noise as the pilot coasts through the open bell.
      if(pos===0&&bar%2===0)note(bass,degree(0)-12,meter*1.72,.22,-.18,0,true);
      if(pos===0&&bar%3===0)note(lead,degree([fifth,third][Math.floor(bar/3)%2]),meter*1.28,.19,.24,0,true);
      if(pos===Math.floor(meter/2)&&bar%3===1)note(chordVoice,degree(third)+12,2.4,.17,-.31);
      if(pos===1&&bar%6===5)note(color,degree(1)+12,meter*.76,.13,.31,0,true);
      return;
    }
    if(sceneKind==='gateChallenge'){
      // Low answering brass leaves the middle register open for the radio.
      const pedal=degree(0),answer=[fifth,third,1,0][bar%4];
      if(pos===0){
        note(bass,pedal-12,meter*.95,.23,-.23,0,true);
        note(chordVoice,pedal+7,meter*.8,.16,.30,.04,true);
      }
      if(pos===Math.floor(meter/2))note(color,pedal,1.4,.23,.14);
      if(pos===meter-2&&bar%2===0)note(lead,degree(answer),meter*.60,.22,-.12,0,true);
      return;
    }
    if(sceneKind==='anticipation'){
      // A low pedal holds under the system motif as the old lane comes into view.
      if(pos===0)note(bass,degree(0)-12,meter*.95,.24,-.18,0,true);
      if(pos===1||pos===meter-2)note(chordVoice,chord(pos===1?0:fifth),.64,.18,.27);
      if(bar%4===1&&pos===0)note(lead,chord(third)+12,meter*1.4,.16,-.28,0,true);
      if(bar%2===1&&pos===Math.floor(meter/2))note(color,degree(1)+12,meter*.46,.14,.16,0,true);
      return;
    }
    if(sceneKind==='elegy'){
      const tonic=degree(0),line=[fifth,third,1,0];
      if(pos===0){note(bass,tonic-12,meter*.94,.26,-.22,0,true);note(chordVoice,degree(line[bar%4]),meter*.85,.21,.25,0,true)}
      if(pos===Math.floor(meter/2)&&bar%2===0)note(lead,degree(line[bar%4])+12,meter*1.25,.16,.04,0,true);
      if(pos===meter-1&&bar%4===3)note(color,tonic+12,2,.15,.32);
      return;
    }
    if(sceneKind==='chase'){
      const rising=[0,third,fifth,theme.scale.length],accent=pos===0||pos===Math.floor(meter/2);
      note(bass,chord(pos%2?fifth:0),.65,accent?.35:.23,-.27);
      note(chordVoice,chord(rising[pos%4])+12,.55,.24,.31,stepSeconds*.48);
      if(accent){note(lead,chord(rising[bar%4])+12,1.6,.30,.10);percussion('drum',at,.44,-.20)}
      if(pos%4===3)percussion('snare',at,.24,.34);
      return;
    }
    if(sceneKind==='victory'){
      // The horn rises over the battered fleet, then leaves the channel to the crews.
      const cadence=[0,third,fifth,0],tonic=cadence[bar%4],middle=Math.floor(meter/2);
      if(pos===0){
        note(bass,degree(tonic),meter*.95,.29,-.18);
        note(chordVoice,degree(tonic+third)+12,meter*.83,.20,.27,.035,true);
        if(bar<4)note(lead,degree([0,third,fifth,0][bar])+24,bar===3?meter*.93:middle*.88,.32,-.13);
      }
      if(pos===middle){
        note(color,degree(tonic+fifth)+24,2.4,.23,.32);
        if(bar<3)note(lead,degree([third,fifth,theme.scale.length][bar])+24,middle*.93,.27,-.11);
      }
      return;
    }
    if(pos===0){
      note(bass,chord(0),port?2.4:fight?.85:meter*.92,port?.30:.34,-.10);
      if(!fight&&(!port||phrase%4===0)){
        for(const [i,degreeOffset] of [third,fifth,theme.scale.length].entries())
          note(chordVoice,chord(degreeOffset)+12,meter*(port?.61:.98),port?.14:.18,[-.52,.38,.12][i],.018*i,!port);
      }
    }
    if(sceneKind==='arrival'){
      const cadence=[0,third,fifth,theme.scale.length];
      if(phrase%4===0&&pos<4)note(lead,chord(cadence[pos])+12,pos===3?3.4:1.2,.34,-.18);
      if(phrase%4===1&&pos===0){note(color,chord(third)+24,2,.26,.34);note(lead,chord(0)+24,4,.32,-.18)}
      return;
    }
    if(port){
      if(pos===Math.floor(meter/2))note(bass,chord(fifth),1.7,.23,-.08);
      if(pos===2||pos===meter-2){note(chordVoice,chord(third)+12,1.4,.22,-.31);note(chordVoice,chord(fifth)+12,1.15,.17,.28,.028)}
      if(pos%2===1&&phrase%8!==7)percussion(color,at+swing,.08+(pos===3?.10:0),.45);
    }
    if(fight){
      if(pos%2===0||phrase%4===3){note(bass,chord(pos%4===0?0:fifth)+(pos%4===2?12:0),.82,.33,-.22);}
      if(pos===0||pos===Math.floor(meter/2))percussion('drum',at,.46,-.1);
      if(pos===meter-2||phrase%4===3&&pos%2===1)percussion('snare',at,.24,.33);
      if(phrase%4===0&&pos===0)percussion('cymbal',at,.29,.53);
      if(pos===0&&phrase%2===0){note(chordVoice,chord(0)+12,meter*.64,.28,-.34);note(chordVoice,chord(fifth)+12,meter*.54,.21,.23,.037);}
    }
    const beats=phrase%4<2?theme.family.rhythm:theme.altRhythm,hit=beats.indexOf(pos);
    const melody=phrase%8<4?theme.phrase:theme.answer;
    if(hit>=0&&(!film||hit===0&&phrase%2===1)&&!(phrase%4===3&&hit>1)){
      const idx=(Math.floor(phrase/2)+hit+theme.pickup+movement)%melody.length;
      const offset=melody[idx]+(phrase>=8&&phrase<=11?third:0),len=beats[hit+1]??meter;
      note(lead,chord(offset)+24,Math.max(1.2,(len-pos)*(fight?.65:1.08)),port?.34:fight?.31:.28,.22,.014*(hit%3));
    }
    if(!port&&!fight&&phrase%4===2&&pos===theme.fill)
      note(color,chord(theme.answer[(phrase+movement)%8])+12,3.1,.21,-.38);
  }
  function sceneAmbience(state,mode,now){
    if(!roomBed){
      const source=ctx.createBufferSource(),env=gain(0,effects),band=filter('bandpass',400,.61,env);
      source.buffer=noise;source.loop=true;source.connect(band);source.start();roomBed={env,band};
    }
    const interior=state.room||(mode==='cinematic'?state.shot:'');
    const hangar=interior==='hangar'||interior==='deck';
    smooth(roomBed.env.gain,interior?(hangar?.065:.028):0,.7);smooth(roomBed.band.frequency,hangar?260:interior==='bar'?780:410,.8);
    const shot=state.picture||state.shot||'';
    if(shot!==lastFoley){
      lastFoley=shot;
      if(shot==='hearth-private-number')samples?.play('rack',effects,now+.16,1.4,.14,.19,.25,.004,2100);
      if(shot==='gate')samples?.play('effects/gate',effects,now+.09,.80,.18,2.6,-.34,.25,1900);
      if(shot==='deck')samples?.play('chain',effects,now+.21,.80,.12,.54,.46,.04,1700);
    }
  }
  // The player's jump-hole mix follows the saved passage clock. All samples are
  // synthesized here. The original negative-runtime wind loops independently of
  // the two ship cues, including across the 7-second system switch.
  let passageBuffer, passageVoice;
  function buildPassageBuffer() {
    const rate=22050, duration=12, tau=2*Math.PI;
    const buffer=ctx.createBuffer(1,rate*duration,rate), wave=buffer.getChannelData(0);
    const wind=new Float32Array(147355), overlap=512;
    let seed=0x486f6c65, bass=0, middle=0, dc=0;
    const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2147483648-1};
    // Broad, low turbulent air with a slow swell; crossfade the loop seam.
    for(let i=0;i<wind.length+overlap;i++){
      const t=i/rate,n=random();
      bass+=.052*(n-bass);middle+=.16*(bass-middle);dc+=.011*(middle-dc);
      const v=(middle-dc)*1.92*(.90+.16*Math.sin(t*2.3)+.09*Math.sin(t*5.7));
      if(i<wind.length)wind[i]=v;
      else {const k=i-wind.length,f=k/overlap;wind[k]=v*(1-f)+wind[k]*f}
    }
    const ramp=(t,length)=>clamp(t/length,0,1);
    let whistle=0,low=0,hiss=0;
    for(let i=0;i<wave.length;i++){
      const t=i/rate,n=random(),entry=t<4.185,exit=t>=10;
      let sample=t<10.4?wind[i%wind.length]*ramp(t,.009)*ramp(10.4-t,.008):0;
      if(entry||exit){
        // Each crossing has its own high intake and lower pressure tail.
        // The receiving cue is still playing when the helm returns at 12 s.
        const a=exit?t-10:t,crest=exit?1.54:1.94;
        const rise=clamp(a/crest,0,1),fall=Math.max(0,a-crest);
        const pitch=exit?7140+360*Math.sin(a*3.7):5100+1050*Math.sin(a*2.3);
        whistle+=tau*pitch/rate;
        low+=tau*(exit?76+120*Math.exp(-fall*2):52+96*Math.exp(-fall*1.7))/rate;
        hiss+=.082*(n-hiss);
        const high=rise*rise*Math.exp(-fall*7)*(.16*Math.sin(whistle)+.19*n);
        const body=ramp(a-crest+.32,.32)*Math.exp(-fall*(exit?1.15:1.36));
        sample+=high+body*(.43*Math.sin(low)+1.08*hiss+.10*Math.sin(low*2.07));
      }
      wave[i]=sample*.501187*ramp(duration-t,.008); // original -6 dB effects
    }
    return buffer;
  }
  function stopPassageVoice() {
    if(!passageVoice)return;
    const {source,level}=passageVoice,now=ctx.currentTime;
    level.gain.cancelScheduledValues(now);level.gain.setTargetAtTime(0,now,.003);
    source.stop(now+.016);passageVoice=null;
  }
  function syncPassageVoice(passage) {
    if(!passage){stopPassageVoice();return}
    const age=passage.age;
    if(!Number.isFinite(age)||age<0||age>=12){stopPassageVoice();return}
    if(passageVoice&&passageVoice.seed===passage.seed&&Math.abs(ctx.currentTime-passageVoice.start-age)<.12)return;
    stopPassageVoice();
    passageBuffer??=buildPassageBuffer();
    const now=ctx.currentTime,source=ctx.createBufferSource(),level=gain(0,effects);
    source.buffer=passageBuffer;source.connect(level);
    level.gain.setTargetAtTime(1,now,.003);
    source.onended=()=>{source.disconnect();level.disconnect()};
    source.start(now,age);
    passageVoice={source,level,start:now-age,seed:passage.seed};
  }
  function setFilmMix(active) {
    if(active&&(!ctx||!unlocked||ctx.state!=='running'))return null;
    if(filmMix!==active){
      filmMix=active;
      if(active){stopPassageVoice();samples?.ringDoors?.(effects,null);stopVoice()}else updateVolumes();
    }
    return ctx&&unlocked&&ctx.state==='running'?{context:ctx,output:filmOutput}:null;
  }
  function tick(dt,state={}) {
    if(filmMix||!ctx || !unlocked || ctx.state!=='running' || document.hidden || turnHeld) return;
    const now=ctx.currentTime, mode=String(state.mode||'').toLowerCase(), active=/flight|space|fly|combat|cruise|autopilot|travel|cutscene|cinematic/.test(mode);
    syncPassageVoice(mode==='flight'&&state.holePassage);
    samples?.ringDoors?.(effects,state.planetRingSounds);
    const combat=!!state.combat && active;
    const quiet=/map|menu|pause|reference|settings/.test(mode)?.69:/dock|station|bar/.test(mode)?.84:1;
    scoreScene(mode,state,combat,now);
    if(quiet!==targetQuiet){targetQuiet=quiet;updateVolumes();}
    if(now>=tickTime || now<tickTime-.2) {
      tickTime=now+.062;
      const max=Number(state.maxSpeed)||110, throttle=clamp((Number(state.speed)||0)/Math.max(10,max),0,1);
      const boost=Number(state.boost)||0,cruise=state.cruise?1:0;
      enginePower+=(throttle-enginePower)*.28;driveBoost+=(clamp(boost,0,1)-driveBoost)*(boost?.28:.16);
      const f=30+26*enginePower+31*driveBoost+13*cruise;
      const recordedDrive=samples?.drive(mix,active&&mode!=='cinematic'||!!state.flyby,enginePower,driveBoost,cruise,!!state.coast,state.mass||0);
      smooth(engine.gain,active&&!recordedDrive ? .016+.027*enginePower+.043*driveBoost+.018*cruise:0,.24);
      smooth(engineTone.frequency,f,.11);smooth(engineOvertone.frequency,f*(2.006+driveBoost*.027),.15);
      smooth(engineFilter.frequency,104+290*enginePower+365*driveBoost+138*cruise,.17);
      smooth(engineRush.gain,.11+.36*enginePower+1.17*driveBoost+.39*cruise,.21);
      samples?.flyby(effects,state.passing);samples?.cloudAmbience(effects,mode==='flight'?state.darkMatter||0:0);sceneAmbience(state,mode,now);
      mediaTick(now,mode,combat);
    }
    if(!musicOn || playing?.ready || sceneKind==='linerDeck') { nextBeat=0; return; }
    if(!nextBeat || nextBeat<now-.15) {nextBeat=now+.04;count=Math.ceil(count/theme.meter)*theme.meter;}
    while(nextBeat<now+.14){const targetTempo=theme.bpm*({bar:1.14,linerLounge:1.18,hiryuCloud:.73,donryuCloud:.88,gikkaDust:1.06,sigmaDanger:1.16,custodyField:.82,market:1.08,cinema:.77,victory:.85,gateChallenge:.81,plasmaDanger:.74,lairChallenge:.95,lairBattle:1.36,lairRelief:.82,elegy:.68,colony:.65,silt:.79,combat:1.32,chase:1.47,dispatch:.90}[sceneKind]||1);scoreTempo+=(targetTempo-scoreTempo)*.16;const interval=30/scoreTempo;chamberStep(nextBeat,count++,interval);nextBeat+=interval;}
  }
  function wagerFrame(at,position,detail,volume){
    // An 86 m radius, on either timing course. Crossings are confirmed
    // at the plane, so only the receding half of the flyby belongs here.
    const speed=clamp(Number.isFinite(detail.speed)?Math.abs(detail.speed):300,100,600);
    const pace=(speed-100)/500,x=Number.isFinite(position)?clamp(position,-1,1):0;
    const level=volume*(voiceBusy?.69:1),miss=detail.kind==='miss';
    if(!miss){
      // The nearer rim passes first. Each side sweeps back toward centre
      // as the frame falls behind. A centreline pass stays balanced.
      for(const side of [-1,1]){
        const near=side*x,start=at+.008*(1-near);
        const duration=clamp(86/speed,.15,.48)*(1-.23*near);
        const out=pan(effects,side*.87),env=gain(0,out);
        if(out!==effects){
          out.pan.setValueAtTime(side*.87,start);
          out.pan.linearRampToValueAtTime(side*.23,start+duration);
        }
        const band=filter('bandpass',1180+1550*pace,.84,env);
        band.frequency.setValueAtTime(1180+1550*pace,start);
        band.frequency.exponentialRampToValueAtTime(190,start+duration);
        const wind=ctx.createBufferSource();wind.buffer=noise;wind.loop=true;wind.connect(band);
        // The same white-noise take on both rims would collapse to mono
        // on a perfect centreline pass. Read them at slightly different rates.
        wind.playbackRate.value=1+side*.031;
        const peak=level*(.124+.038*pace)*(1+.49*near);
        env.gain.setValueAtTime(0,start);
        env.gain.linearRampToValueAtTime(peak,start+.09*duration);
        env.gain.linearRampToValueAtTime(.19*peak,start+.68*duration);
        env.gain.linearRampToValueAtTime(0,start+duration);
        startSource(wind,start,start+duration,out===effects?[band,env]:[band,env,out]);
      }
      tone(effects,at,'sine',153+82*pace,49,.15+22/speed,.116*level,.011,x*.32);
    }
    // The transponder answers in the cockpit. Keep the note short and
    // low under the quarter, halfway and flag calls. A miss drops toward
    // the missed opening and never fires the successful rush or bell.
    if(miss){
      tone(effects,at,'triangle',444,285,.225,.139*level,.008,x*.74,1160);
      tone(effects,at+.145,'triangle',319,194,.27,.146*level,.006,x*.83,980);
      air(at,'bandpass',1420,530,.21,.098*level,1.35,.012,x*.75);
    }else{
      const bell=(time,freq,duration,amp,place)=>{
        const start=at+time,out=pan(effects,place),env=gain(0,out);
        const strike=oscillator('sine',freq*1.014,env);
        strike.frequency.setValueAtTime(freq*1.014,start);
        strike.frequency.linearRampToValueAtTime(freq,start+.036);
        env.gain.setValueAtTime(0,start);
        env.gain.linearRampToValueAtTime(amp*level,start+.006);
        env.gain.linearRampToValueAtTime(.25*amp*level,start+.46*duration);
        env.gain.linearRampToValueAtTime(0,start+duration);
        startSource(strike,start,start+duration,out===effects?[env]:[env,out]);
      };
      bell(.028,587,.232,.057,x*.2);
      bell(.083,880,.29,.051,x*.17);
      if(detail.kind==='finish'){
        bell(.177,1175,.32,.046,.12);
        bell(.287,1479,.45,.034,-.12);
        bell(.287,440,.49,.039,0);
      }
    }
  }
  const explosionTakes={fighter:0,freighter:0,capital:0};
  const limits={foundryFeed:.023,laser:.055,plasma:.07,hit:.12,shield:.12,explosion:.075,select:.05,alert:.22,tractor:.13,'suit-valve':1.95};
  function prepareFolio(){
    if(samples)samples.ready.then(()=>{
      for(const voice of ['marimba','glass','glock'])
        for(const row of samples.instruments.get(voice)||[])samples.load(row.file);
    });
  }
  function cue(name,position,detail={}) {
    if(!unlocked || !ctx || ctx.state!=='running' || document.hidden || turnHeld) return;
    if(name==='pump-crank')stopPump();
    const at=ctx.currentTime+.005, lane=name+'-'+(detail.kind||'')+(detail.external?'-exterior':''), previous=cueTimes[lane]; if(previous!==undefined && at-previous<(limits[name]??.075)) return;
    cueTimes[lane]=at; const positionDefault=Math.sin(++panIndex*2.4)*.25;
    const p=Number.isFinite(position)?clamp(position,-1,1):positionDefault;
    const falloff=name==='carrier-cloak'?1600:420;
    const distance=Math.max(0,detail.distance||0),volume=(detail.external?.57:1)/Math.sqrt(detail.voices||1)/(1+(distance/falloff)**1.35);
    const heavy=detail.size>=85?'capital':detail.size>=48?'freighter':'fighter';
    if(name==='explosion')explosionTakes[heavy]=explosionTakes[heavy]%3+1;
    const clip=name==='explosion'?heavy+'-'+explosionTakes[heavy]:name==='jump'?detail.transit||'gate':name==='missile'?({homing:'missile',emp:'disruptor'}[detail.kind]||detail.kind||'missile'):name==='laser'?detail.kind||'laser':name;
    const sampled=['laser','pulse','plasma','beam','particle','missile','disruptor','torpedo','lane','gate','hole','carrier-cloak'].includes(clip)||name==='explosion';
    if(sampled&&samples?.play('effects/'+clip,effects,at,name==='carrier-cloak'?1:.94+.12*Math.random(),volume*(name==='explosion'?.91:name==='jump'?.74:.53),9,p,.002,Math.max(620,12500/(1+distance/470))))return;
    const output=pumpCues.has(name)?(pumpBus??=gain(1,effects)):effects;
    const t=(offset,type,from,to,seconds,vol,attack=.008,spread=p,lowpass=0)=>tone(output,at+offset,type,from,to,seconds,vol*volume,attack,spread,lowpass);
    const n=(offset,type,from,to,seconds,vol,q=.85,attack=.005)=>air(at+offset,type,from,to,seconds,vol*volume,q,attack,p,output);
    switch(name) {
      case 'wager-frame':wagerFrame(at,position,detail,volume);break;
      case 'spire-call': {
        // Alternating blows on the telephone's paired bronze bells.
        // The speech channel cuts the entire tail when the pilot advances.
        stopGlasses();
        glassBus=gain(.41,effects);
        for(let i=0;i<6;i++){
          const start=at+i*.085,root=i%2?952:791,force=i===0?1:.74;
          air(start,'bandpass',3250,570,.026,.033*force,1.8,.002,p,glassBus);
          for(const [ratio,vol,tail] of [[1,.049,.59],[1.013,.025,.48],[2.61,.014,.27],[4.37,.006,.13]]){
            const f=root*ratio;
            tone(glassBus,start,'sine',f*1.002,f,tail,vol*force,.002,p);
          }
        }
        break;
      }
      case 'platform-reeds': {
        stopGlasses();
        glassBus=gain(.83,effects);
        const beat=detail.beat,duet=detail.bass.length>0;
        if(detail.knock){
          for(const offset of duet?[0,.14]:[0]){
            air(at+offset,'bandpass',1650,380,.052,.17,1.2,.002,0,glassBus);
            tone(glassBus,at+offset,'sine',231,143,.1,.09,.004);
          }
        }
        for(const [i,key] of detail.keys.entries()){
          const start=at+(detail.knock?.32:0)+i*beat,f=hz(key);
          const length=detail.keys.length===1?.44:i===detail.keys.length-1?.85:beat*1.08;
          // Slightly detuned reeds share one breath. The valve clicks
          // just before the pitch settles under bellows pressure.
          air(start,'bandpass',2400,850,.042,.032,1.8,.003,.18,glassBus);
          air(start,'lowpass',1260,460,length,.018,.9,.053,.1,glassBus);
          tone(glassBus,start,'sawtooth',f*.994,f,length,.061,.041,.21,1420);
          tone(glassBus,start+.012,'triangle',f*1.007,f*1.004,length,.07,.046,.1);
          if(duet&&i%2===0){
            const bass=hz(detail.bass[i/2]);
            tone(glassBus,start,'square',bass*.998,bass,beat*1.76,.065,.063,-.32,510);
            tone(glassBus,start+beat,'triangle',bass*1.5,bass*1.5,beat*.83,.072,.025,-.23);
          }
        }
        break;
      }
      case 'glass-song': {
        stopGlasses();
        glassBus=gain(.85,effects);
        for(const event of detail.events){
          const start=at+event.at,side=event.pan;
          if(event.signal){
            tone(glassBus,start,'sine',1320,1320,.42,.075,.004,side);
            tone(glassBus,start,'sine',2640,2640,.16,.019,.002,side);
            continue;
          }
          // A fingertip catches the wet rim. Two close modes beat against
          // each other as the contact moves round the bowl.
          const f=hz(event.note),duration=side>0?1.68:1.31;
          air(start,'bandpass',f*2.8,f,.24,.023,4,.044,side,glassBus);
          tone(glassBus,start,'sine',f*.997,f,duration,.14,.098,side);
          tone(glassBus,start+.033,'sine',f+2.1,f+1.4,duration,.07,.12,side);
          tone(glassBus,start,'sine',f*2.72,f*2.71,.56,.018,.055,side);
        }
        break;
      }
      case 'bicycle-bell': {
        // The pawl clicks before the striker releases. A slightly split
        // pair of rim modes beats under the shorter, inharmonic partials.
        const f=detail.kind==='teal'?1492:1176,hit=detail.delay;
        n(hit-.119,'bandpass',2300,640,.045,.042,1.3,.002);
        n(hit,'bandpass',5900,1850,.03,.062,1.6,.001);
        for(const [ratio,duration,gain] of [[1,1.86,.063],[1.0028,1.35,.038],[2.594,.64,.023],[4.43,.22,.009]]){
          t(hit,'sine',f*ratio*1.001,f*ratio,duration,gain,.002);
        }
        n(hit+.064,'lowpass',930,325,.065,.033,.9,.002);
        break;
      }
      case 'yard-bell': {
        // Contact mic under steel. A hard attack, a long body resonance
        // and a short, slightly sharp overtone follow each clock strike.
        for(const [i,key] of detail.notes.entries()){
          const offset=i*.55,f=440*2**((key-69)/12);
          n(offset,'bandpass',3400,840,.069,.064,1.5,.002);
          t(offset,'sine',f*1.004,f,1.32,.088,.008);
          t(offset,'sine',f*2.72,f*2.709,.72,.033,.003);
          t(offset+.38,'sine',87,42,.26,.043,.026);
          n(offset+.39,'lowpass',470,110,.23,.058,.7,.012);
          samples?.note('glock',effects,at+offset,key+12,1.12,volume*.19,p,.003);
        }
        break;
      }
      case 'watch-key': {
        const duration=detail.long?.51:.175;
        n(0,'bandpass',3100,910,.046,.055);
        if(!samples?.note('glock',effects,at,74,duration,volume*.23,p,.004)){
          t(0,'sine',592,587,duration,.13,.003);
          t(0,'sine',1610,1590,duration*.64,.035,.002);
        }
        n(duration,'bandpass',1540,680,.04,.034);
        break;
      }
      case 'folio-reader': {
        // Two short mechanical strikes. The cell sustains the second pitch
        // unaided, with a much higher, slightly inharmonic glass attack.
        const beat=detail.interval??.85;
        const strike=(offset,voice,key,pan,duration,level,attack)=>{
          offset+=detail.delay||0;
          if(samples?.note(voice,effects,at+offset,key,duration,volume*level,pan,attack))return;
          const f=hz(key),ratio=voice==='marimba'?4.01:2.73;
          t(offset,'sine',f*1.005,f,duration,level*.64,attack,pan);
          t(offset,'sine',f*ratio,f*ratio*.999,duration*.36,level*.18,.004,pan);
        };
        strike(0,'marimba',62,-.31,.66,.24,.004);
        strike(beat,'marimba',69,.32,.7,.23,.004);
        if(!detail.pairOnly){
          strike(beat*2,'glass',69,-.03,1.95,.19,.095);
          strike(beat*2,'glock',81,-.03,1.38,.088,.009);
        }
        break;
      }
      case 'folio-hull': {
        // The same pair, conducted through the copper mount. Keep the
        // short attack near the hatch and let the lower octave spread.
        const key=detail.answer?69:62,f=hz(key);
        if(!samples?.note('marimba',effects,at,key,.58,.106*volume,p,.008))
          t(0,'sine',f*1.01,f,.55,.073);
        t(.018,'sine',f*.5,f*.498,.73,.097,.043,p*.45);
        t(.013,'sine',f*1.51,f*1.503,.38,.032,.024,p*.7);
        break;
      }
      case 'folio-latch': {
        const {travel,lock}=detail;
        samples?.play('chain',effects,at,.65,.17*volume,travel,p,.018,1800);
        n(0,'bandpass',390,770,travel,.13,1.6,.06);
        for(const [offset,rate] of [[travel,1.34],[lock,.79]]){
          samples?.play('rack',effects,at+offset,rate,.19*volume,.17,p,.003,2450);
          t(offset,'sine',175*rate,61*rate,.22,.19,.003);
          n(offset,'highpass',1900*rate,850,.076,.09);
        }
        break;
      }
      case 'ward-shutter':
        n(0,'highpass',2500,1200,.09,.11);
        n(.04,'bandpass',780,250,.77,.12,1.5);
        for(let i=1;i<=13;i++)n(.08+.055*i,'bandpass',850+i*36,380,.045,.055,1.2);
        n(.79,'lowpass',1500,140,.21,.27);
        t(.79,'sine',149,55,.23,.16,.003,.33,600);
        n(.87,'highpass',3200,1900,.06,.12);
        break;
      case 'pump-crank':
        if(!pumpDischarge){
          if(global.requestIdleCallback)global.requestIdleCallback(primePumpSpill,{timeout:1800});
          else setTimeout(primePumpSpill,340);
        }
        for(const beat of [0,.86,1.58]){
          const pawl=beat>1,side=p-.23;
          const metal=samples?.play('rack',output,at+beat,pawl?1.54:beat?.74:.66,(pawl?.14:.25)*volume,pawl?.16:.25,side,.002,pawl?4400:1950);
          n(beat,'bandpass',pawl?2400:1210,350,.17,.31,1.2);
          t(beat,'triangle',pawl?470:beat?166:184,pawl?395:104,.35,metal?.14:.22,.004,side,1200);
          if(!pawl)samples?.play('chain',output,at+beat+.073,beat?.84:.69,.105*volume,.41,side,.017,2330);
        }
        break;
      case 'pump-shaft':
        samples?.play('rack',output,at,.81,.26*volume,.23,p+.21,.002,2360);
        n(0,'highpass',2300,950,.12,.15);
        n(.031,'lowpass',1460,130,.29,.36);
        pumpDrive(output,at+.08,p-.12,volume,false);
        // Roller contact at equal angles on a uniformly accelerating shaft.
        for(let j=1;j<=10;j++){
          const turn=j<=4?Math.sqrt(1.11*j):2.22+(j-4.44)/4;
          air(at+.08+turn,'bandpass',780+j*41,440,.113,(.15-j*.008)*volume,1.9,.006,p-.12,output);
        }
        break;
      case 'pump-bleed': {
        // Escaping air stays audible underneath the four spits. The
        // resonant peak drops as the pipe fills and then dies in the flow.
        const outlet=pan(output,p+.24),valve=gain(0,outlet),s=ctx.createBufferSource();
        const pipe=filter('bandpass',3080,1.08,valve);
        valve.gain.setValueAtTime(0,at);
        valve.gain.linearRampToValueAtTime(.128*volume,at+.19);
        valve.gain.linearRampToValueAtTime(.087*volume,at+1.46);
        valve.gain.linearRampToValueAtTime(0,at+1.76);
        pipe.frequency.setValueAtTime(3080,at);
        pipe.frequency.exponentialRampToValueAtTime(1720,at+1.67);
        s.buffer=noise;s.loop=true;s.connect(pipe);
        startSource(s,at,at+1.76,outlet===output?[valve,pipe]:[valve,pipe,outlet]);
        for(const [i,offset] of [0,.25,.69,1.17].entries()){
          air(at+offset,'bandpass',3550-i*270,890,.42+i*.13,.22*volume,1.4,.016,p+.24,output);
          air(at+offset+.028,'highpass',4250,2610,.28+i*.15,.062*volume,.62,.064,p+.28,output);
        }
        break;
      }
      case 'pump-water': {
        pumpSpill(output,at,p+.20,volume);
        pumpDrive(output,at,p-.12,volume,true);
        for(const [offset,level] of [[0,.43],[.19,.24],[.45,.12]])n(offset,'lowpass',760,138,.57,level,.93,.022);
        // Hanging up the crank returns the sound to the left of the line.
        samples?.play('chain',output,at+2.39,1.04,.128*volume,.27,p-.24,.021,2600);
        const hook=samples?.play('rack',output,at+2.56,1.28,.255*volume,.37,p-.23,.002,5300);
        n(2.56,'bandpass',3100,740,.19,.32);
        t(2.56,'triangle',682,631,.49,hook?.124:.177,.003,p-.23);
        n(2.68,'highpass',3800,920,.12,.106);
        break;
      }
      case 'choir-imprint':
        for(const side of [-1,1]){
          t(0,'sine',205,412+side*3,1.05,.084,.14,side*.64);
          t(.17,'triangle',308,617+side*5,.88,.035,.17,side*.46,1300);
        }
        n(0,'bandpass',450,1900,.76,.082,2,.16);break;
      case 'choir-return':
        n(0,'lowpass',3500,90,.87,.21,.8,.006);
        t(0,'sine',205,45,1.23,.27,.008,0);
        t(.04,'sine',624,133,.6,.095,.01,-.47);
        t(.07,'sine',616,131,.68,.09,.01,.47);break;
      case 'carrier-cloak': n(0,'bandpass',430,110,4.6,.29,.75,.7);t(.2,'sine',96,46,4.75,.22,.65);break;
      case 'laser': t(0,'triangle',1190,168,.115,.21);t(.01,'sine',395,87,.15,.13);n(0,'highpass',5500,1600,.044,.11);break;
      case 'plasma': t(0,'sawtooth',470,54,.31,.16,.014,p,1550);t(.012,'sine',160,39,.39,.26);n(.035,'bandpass',2000,270,.24,.14,1.5);break;
      case 'missile': n(0,'bandpass',710,2400,.21,.28,.7,.035);n(.12,'lowpass',1900,180,.53,.33);t(0,'triangle',160,49,.5,.16);break;
      case 'cutter': {
        const pitch=detail.kind==='Silver'?1.09:detail.kind==='Cobalt'?.88:1;
        t(0,'triangle',81*pitch,53*pitch,.62,.13,.04,p,530);
        n(.03,'bandpass',880*pitch,250*pitch,.57,.12,1.7,.05);
        for(let i=0;i<5;i++)n(.04+i*.095,'bandpass',(1820-i*130)*pitch,530,.07,.12-i*.012,2.1);
        break;
      }
      case 'hit': n(0,'bandpass',2700,340,.16,.32,1.4);t(0,'sine',104,39,.13,.18);break;
      case 'shield': t(0,'sine',470,205,.19,.14);t(.01,'triangle',745,318,.24,.14,.009,-p,1700);n(0,'bandpass',3500,660,.16,.18,2.2);break;
      case 'explosion': t(0,'sine',105,22,.88,.50);n(0,'lowpass',5200,160,.9,.69,.5);n(.10,'bandpass',1000,220,1.04,.32,1.9);break;
      case 'slateClearance':{
        // Catch, relay, then a soft double confirmation from inside the lid.
        samples?.play('rack',effects,at,1.28,.073,.16,-.2,.005,2400);
        n(.139,'bandpass',2400,790,.052,.046,1.7);
        t(.35,'sine',663,660,.155,.043,.009,.27);
        t(.535,'sine',991,990,.24,.046,.01,.28);
        break;
      }
      case 'ashbyLift':
        samples?.play('rack',effects,at,.77,.082,.25,.08,.006,1860);
        n(.018,'lowpass',1270,190,.95,.08,1.35,.14);
        t(.01,'triangle',129,84,.93,.04,.18,.14);
        break;
      case 'ashbyStop':
        n(0,'bandpass',560,205,.117,.14,1.44,.003);
        t(.009,'sine',105,62,.15,.068,.004);
        break;
      case 'foundryTap':
        n(0,'bandpass',2300,820,.068,.077,2.4,.002);
        t(.004,'sine',769,740,.085,.037,.003,-.19);
        break;
      case 'foundryFeed':
        n(0,'bandpass',1090,610,.032,.045,1.7,.002);
        t(.009,'triangle',171,99,.036,.039,.002,.21);
        break;
      case 'foundryImpact':
        // Band-limited playback on the receiver, beneath Kade's line.
        n(0,'lowpass',2450,106,.66,.13,.82,.009);
        t(.02,'sine',125,39,.94,.11,.02);
        n(.08,'bandpass',650,171,1.06,.097,.65,.12);
        break;
      case 'carbonReference':{
        // Three sample pips alternate across the receiving forks.
        for(const at of [.06,.46,.86]){
          t(at,'sine',440,440,.31,.058,.013,at===.46?.35:-.35);
          t(at,'sine',881,880,.14,.023,.006);
        }
        t(1.36,'sine',440,440,.81,.07,.019);
        t(1.36,'sine',1318,1320,.63,.021,.017);
        break;
      }
      case 'carbonPlate':{
        // The loose plate beats against its own mounting. A quieter,
        // slightly higher mode gives the same identifying buzz each time.
        for(const [f,v] of [[246.94,.097],[250.1,.052],[495,.033],[764,.026],[1232,.017]])
          t(0,'sine',f*1.012,f,1.29,v,.011);
        for(let j=0;j<6;j++)n(.061+j*.146,'bandpass',1530,610,.058,.049/(1+j*.31),1.3,.002);
        break;
      }
      case 'routeKnocks':{
        for(const [at,hz,side] of [[.09,461,-.29],[.51,392,.29]]){
          n(at,'bandpass',2310,630,.054,.083,1.1,.003);
          t(at,'triangle',163,84,.082,.089,.002,side,1200);
          for(const [ratio,level,tail] of [[1,.095,.83],[2.72,.039,.42],[4.9,.015,.15]])
            t(at,'sine',hz*ratio,hz*ratio*.997,tail,level,.003,side);
        }
        break;
      }
      case 'exchangeSale':{
        // Two channels confirm the price. The cradle latch follows.
        t(0,'sine',410,820,.17,.087,.005,-.31);
        t(.154,'sine',820,1230,.24,.065,.01,.26);
        n(.4,'bandpass',3150,510,.09,.09,1.3,.012);
        t(.412,'triangle',190,62,.35,.12,.008,.23,730);
        break;
      }
      case 'sealReturn':{
        // A faint second return sits under the first carrier's decay.
        for(const at of [0,.83]){
          t(at,'sine',920,846,.43,.091,.005,-.27);
          t(at,'sine',1854,1700,.14,.024,.003,-.27);
          t(at+.246,'sine',572,587,.32,.071,.01,.27);
          n(at+.236,'bandpass',1520,610,.11,.025,2,.01);
        }
        break;
      }
      case 'missingMinute':{
        // The two packets either side of the silence line up with the
        // amber index marks on the recorder. A second motor follows Vale.
        for(const at of [0,.82]){
          t(at,'triangle',135,98,.29,.085,.014,-.21,420);
          t(at+.03,'sine',263,194,.24,.066,.016);
          n(at,'bandpass',960,330,.27,.055,2,.012);
        }
        for(const at of [.303,.797])t(at,'sine',1230,1230,.045,.052,.002);
        t(.94,'sine',186,148,.39,.072,.04,.27);
        t(1.03,'triangle',369,297,.26,.027,.032,.3,850);
        break;
      }
      case 'infirmaryPlate':{
        // A short metal rattle followed by the loose plate's B3. The
        // slightly detuned second mode produces a slow audible beat.
        for(const at of [0,.19]){
          n(at,'bandpass',2200,630,.095,.045,3,.005);
          t(at,'sine',254,246.94,.84,.079,.005);
          t(at+.004,'sine',249,249,.67,.045,.009);
          t(at,'sine',667,661,.34,.021,.003);
          t(at+.02,'triangle',1290,1283,.18,.016,.004);
        }
        break;
      }
      case 'arrivalStamp':
        n(0,'bandpass',1150,190,.12,.17,3,.005);
        n(.12,'bandpass',2140,940,.08,.085,3,.004);
        t(.14,'sine',740,740,.45,.082,.009);
        t(.32,'sine',987.77,987.77,.66,.065,.011);
        break;
      case 'scan': [0,1,2].forEach((s)=>{t(s*.11,'sine',590+s*195,655+s*200,.20,.1,.013,(s-1)*.35);});n(0,'bandpass',740,2550,.45,.075,4,.085);break;
      case 'pressureOpen':
      case 'pressureClose': {
        const opening=name==='pressureOpen';
        samples?.play(opening?'rack':'chain',effects,at,opening?.63:.52,.48*volume,.7,p,.003,1900);
        n(0,'bandpass',opening?410:160,opening?135:380,.95,.40,.71,.045);
        t(.04,'triangle',opening?42:61,opening?65:39,1.4,.23,.17,p,270);
        break;
      }
      case 'dock': t(0,'sine',160,54,.23,.25);n(0,'lowpass',2100,200,.29,.28);t(.24,'sine',369,369,.35,.085);t(.37,'sine',554,554,.5,.105);break;
      case 'hypergate':
        samples?.play('effects/hole',effects,at,.71,.4,5,-.23);
        samples?.play('effects/gate',effects,at+.85,.81,.35,4,.37);
        samples?.play('drum',effects,at+1.55,.66,.42,3,0);
        for(const [i,pitch] of [82.41,123.47,207.65].entries())
          t(i*.14,'sine',pitch*.51,pitch,4.7-i*.45,.14,.96,[-.3,.15,.42][i]);
        break;
      case 'jump': n(0,'bandpass',140,4200,1.05,.50,1.2,.78);t(0,'sawtooth',34,245,.97,.17,.62,p,1400);n(.81,'lowpass',6000,170,.78,.56);t(.86,'sine',177,29,.71,.34);break;
      case 'float-reel':{
        const wind=detail.kind==='wind',free=detail.kind==='free',brake=detail.kind==='brake';
        // A wet rope runs over the guide as the drum pays out. The
        // return stroke engages a slower clutch. Hold drops a single pawl.
        if(free||wind){
          const length=free?.49:.36;
          n(0,'bandpass',free?620:1650,free?1800:720,length,.055,.78,.07);
          for(let i=0;i<(free?6:3);i++){
            const offset=free?.04+i*(.084-i*.004):.012+i*.124;
            const rate=free?1.1+.13*i:1.22-.10*i;
            if(!samples?.play('chain',effects,at+offset,rate,.079*volume,.052,p,.003,4100))
              n(offset,'bandpass',1900,940,.04,.065,1.4,.002);
            t(offset,'sine',324*rate,267*rate,.066,.035,.002);
          }
        }else{
          if(!samples?.play('rack',effects,at,brake?.69:.84,.13*volume,.13,p,.002,2600))
            n(0,'bandpass',1950,410,.08,.093,1.3,.001);
          t(0,'sine',174,88,.16,.085,.002);
          if(brake)n(.04,'bandpass',330,1080,.24,.067,1.2,.021);
        }
        break;
      }
      case 'proof-feed':
        // Belt take-up and paper dragging on the plate. Pawl clicks
        // follow the feed distance on the station clock.
        n(0,'bandpass',380,1340,.48,.046,.7,.04);
        t(.035,'triangle',48,87,.43,.032,.06,p,700);
        n(.38,'bandpass',1180,440,.76,.039,.8,.19);
        break;
      case 'ratchet':
        if(!samples?.play('chain',effects,at,1.78,.12*volume,.056,p,.002,5700))n(0,'highpass',2100,3800,.025,.063,1,.002);
        t(0,'triangle',1180,520,.019,.041,.001);break;
      case 'tow-horn':
        t(0,'triangle',154,147,.42,.10,.033,p,870);
        t(.014,'sine',225,220,.48,.053,.038,p);
        n(0,'bandpass',370,190,.38,.044,1.6,.025);
        break;
      case 'key-check':
        // A single tape head. Moving to another strip cuts the previous
        // strip, including key releases already scheduled on the audio clock.
        recorderOutput?.disconnect();
        recorderOutput=gain(1,effects);
        for(const [start,length] of detail.beats){
          const offset=at+.1+start*.1,hold=length*.1;
          air(offset,'bandpass',3100,1650,.042,.12*volume,1.8,.002,p,recorderOutput);
          air(offset,'bandpass',1650,1580,hold,.06*volume,2,.006,p,recorderOutput);
          tone(recorderOutput,offset,'sine',815,784,hold,.093*volume,.005,p);
          air(offset+hold,'bandpass',2050,980,.037,.087*volume,1.4,.002,p,recorderOutput);
        }
        break;
      case 'cylinder-pin':{
        // A winding pawl lifts a felt damper from one of two tuned pipes.
        const base=detail.reply?363:485,duration=detail.kind==='long'?.54:.122;
        n(0,'bandpass',3300,1380,.026,.064,1.4,.001);
        t(.008,'sine',base+6,base,duration,.105,.002);
        t(.008,'sine',base*2.71,base*2.69,duration*.71,.043,.001);
        t(.009,'sine',base*4.8,base*4.74,duration*.2,.024,.002);
        n(duration,'bandpass',1860,950,.028,.047,1.2,.002);
        break;
      }
      case 'school-answer':{
        // A local strike and the softer, higher sound at the far end
        // share the audio clock. Kade can take over partway through.
        const finish=detail.finish||0;
        for(let i=0;i<finish+3;i++){
          const far=i>=finish,delay=i*.18+(far?.34:0);
          const pitch=far?688:486,pan=far?.38:-.25;
          t(delay,'sine',pitch,pitch-6,i===finish+2?.32:.12,far?.062:.085,.001,pan);
          t(delay,'sine',pitch*2.7,pitch*2.68,.08,.031,.001,pan);
        }
        break;
      }
      case 'suit-valve':{
        // Receiver output. A spring drops onto the seat, a puff escapes,
        // and the short tube rings at a lower pitch as pressure falls.
        for(const [i,delay] of detail.taps.entries()){
          const pitch=798-i*14;
          n(delay,'bandpass',4300,1480,.022,.093,1.7,.001);
          n(delay+.009,'bandpass',2220,760,.106,.075,1.15,.009);
          t(delay+.003,'sine',pitch,pitch*.86,.089,.067,.002);
          t(delay+.075,'sine',pitch*.57,pitch*.54,.057,.037,.001);
        }
        break;
      }
      case 'pipe-knock':{
        // One spoon on steel. The short stroke damps the pipe with a thumb.
        let beat=0;
        for(const stroke of detail.pattern||(detail.kind==='long'?'l':'s')){
          const ring=stroke==='l'?.49:.105;
          n(beat,'bandpass',4800,1460,.024,.12,1.5,.001);
          t(beat,'sine',486,482,ring,.098,.001);
          t(beat,'sine',1312,1310,ring*.68,.042,.002);
          t(beat,'sine',2530,2526,ring*.26,.021,.001);
          beat+=stroke==='l'?.6:.32;
        }
        break;
      }
      case 'lamp-switch':
        if(!samples?.play('rack',effects,at,1.65,.10*volume,.075,p,.002,3700))n(0,'bandpass',2200,930,.040,.061,1.4,.002);
        t(0,'triangle',620,340,.031,.033,.002);break;
      case 'select': t(0,'sine',525,635,.065,.088,.004,0);break;
      case 'reward': [62,65,69,76].forEach((v,i)=>t(i*.115,'sine',hz(v),hz(v),.43,.13,.012,(i-1.5)*.13));break;
      case 'mine': t(0,'triangle',120,48,.22,.17);n(0,'bandpass',1150,450,.27,.2);t(.25,'sine',740,580,.15,.095);break;
      case 'cm': for(let i=0;i<4;i++)n(i*.043,'highpass',4200,1500,.09,.26);break;
      case 'alert': for(let i=0;i<2;i++)t(i*.18,'triangle',552,518,.125,.13,.008,0,1900);break;
      case 'tractor': t(0,'sine',191,670,.37,.13,.04);t(.03,'sine',287,995,.35,.08,.04,-p);n(.02,'bandpass',860,2200,.34,.12,2.7,.11);break;
    }
  }
  if(global.document) document.addEventListener('visibilitychange',()=>{
    if(voiceAudio)syncRecordedVoice();else if(document.hidden||turnHeld)stopVoice();
    updateVolumes();
    if(document.hidden||turnHeld) {stopPassageVoice();samples?.ringDoors?.(effects,null);if(playing) playing.el.pause(); if(ctx) smooth(engine.gain,0,.08);}
    else if(unlocked && playing && musicOn)attemptPlay(playing);
  });
  function holdForTurn(hold){
    if(hold===turnHeld)return;
    turnHeld=hold;
    if(voiceAudio)syncRecordedVoice();
    if(hold){
      playing?.el.pause();
      if(voiceBusy&&!voiceAudio)global.speechSynthesis?.pause?.();
      if(ctx?.state==='running')ctx.suspend?.()?.catch?.(()=>{});
    }else{
      if(voiceBusy&&!voiceAudio)global.speechSynthesis?.resume?.();
      if(unlocked&&!document.hidden)unlock();
    }
    updateVolumes();
  }
  global.AudioDeck={holdForTurn,unlock,cue,stopPump,prepareFolio,tick,setFilmMix,setVolume,setMusic,setVoice,setVoiceFallback,speak,warn,stopVoice,playConversation,stopConversation,setTracks,setSystem,voiceStrip,recordedTime:key=>voiceAudio&&voiceKey===key&&Number.isFinite(voiceAudio.currentTime)?voiceAudio.currentTime:null,isSpeaking:()=>voiceBusy};
})(globalThis);
