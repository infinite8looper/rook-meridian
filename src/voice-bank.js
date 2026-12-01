/* Offline takes are replaceable without changing dialogue or runtime code. */
globalThis.VoiceBank={clips:{},
 key:(line,speaker='')=>String(speaker).trim()+'\n'+String(line).trim(),
 canonical(speaker=''){return ({'Vale':'Kojo Vale','Rook':'Elias Rook','Ward':'Ellis Ward','Kade':'Nami Kade','Quill':'Rowan Quill','Hollis':'Denny Hollis','Senet':'Mara Senet','Ada':'Ada Linn','Ena':'Ena Senda'})[speaker]||speaker},
 selectVoice(speaker,voices){const profile=this.profile(speaker),pool=voices.filter(v=>/^en(\b|[-_])/i.test(v.lang)).sort((a,b)=>a.name.localeCompare(b.name));return profile.names.map(name=>pool.find(v=>v.name.includes(name))).find(Boolean)||pool[profile.slot%pool.length]||null},
 profile(speaker=''){
  speaker=({'Vale':'Kojo Vale','Rook':'Elias Rook','Ward':'Ellis Ward','Kade':'Nami Kade','Quill':'Rowan Quill','Hollis':'Denny Hollis','Senet':'Mara Senet','Ada':'Ada Linn','Ena':'Ena Senda'})[speaker]||speaker;
  if(/Kade|Nami/i.test(speaker))return {names:['Samantha','Google US English'],rate:1.04,pitch:1.05};
  if(/Ward|Ellis/i.test(speaker))return {names:['Daniel','Google UK English Male'],rate:1.02,pitch:.93};
  if(/Rook|Elias|Kojo/i.test(speaker))return {names:['Rishi','Alex','Google US English'],rate:1.02,pitch:.96};
  if(/computer|scanner/i.test(speaker))return {names:['Karen','Samantha','Google UK English Female'],rate:1.06,pitch:1};
  if(/Senet|Ada|Ena/i.test(speaker))return {names:['Moira','Tessa','Google UK English Female'],rate:1,pitch:1.03};
  const choices=['Daniel','Karen','Moira','Rishi','Samantha','Tessa'];let hash=0;for(const c of speaker)hash=(hash*31+c.charCodeAt(0))>>>0;
  return {names:[choices[hash%choices.length]],rate:1+(hash%5)*.015,pitch:.94+(hash%9)*.02};
 }
};

(()=>{const original=VoiceBank.profile.bind(VoiceBank),cast=['Elias Rook','Nami Kade','Ellis Ward','Kojo Vale','Ada Linn','Ena Senda','Mara Senet','Rowan Quill','Denny Hollis','Ship computer'];const directions={
'Elias Rook':'An adult male voice with a warm mid-low register, understated dry wit, clear American English and measured conversational delivery.',
'Nami Kade':'An adult female voice with a clear middle register, decisive articulation, brisk American English and controlled urgency.',
'Ellis Ward':'An adult male voice with a resonant lower register, calm British English and reassuring, measured delivery.',
'Kojo Vale':'An adult male voice with a rounded baritone, lightly textured timbre, relaxed English and thoughtful pauses.',
'Ada Linn':'An adult female voice with a low, slightly textured register, precise English diction and practical, matter-of-fact delivery.',
'Ena Senda':'An adult female voice with a bright middle register, crisp English diction, quick phrasing and restrained energy.',
'Mara Senet':'An adult female voice with an airy middle register, deliberate English phrasing and reflective scholarly delivery.',
'Ship computer':'A clear androgynous English voice, neutral tone, precise consonants and brisk evenly paced announcements.'};
VoiceBank.profile=speaker=>{const id=VoiceBank.canonical(speaker),base=original(id);let hash=0;for(const c of id)hash=(hash*31+c.charCodeAt(0))>>>0;const slot=cast.includes(id)?cast.indexOf(id):hash;return {...base,id,slot,direction:directions[id]||'A distinctive adult English-speaking voice, '+(slot%2?'higher':'lower')+' middle register, clear articulation and '+(slot%3?'measured conversational':'brisk professional')+' delivery.'}};
})();
