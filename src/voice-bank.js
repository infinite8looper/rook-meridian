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
'Rika Mohn':'A middle-aged woman who works on a printing press. Lower alto, light Hamburg accent in English, direct and wry with an easy smile.',
'Jens Palm':'A man in his late twenties who sets type. Light high baritone, precise German-accented English, a quick conversational delivery.',
'Ira Voigt':'A woman in her sixties who repairs freight lifts. Smoky contralto with a warm unhurried middle German accent in English.',
'Lea Brand':'A young female printer. Clear, light middle register with a soft Austrian accent in English. Brisk and dry, gentle when she is worried.',
'Sal Paredes':'A Mexican American man in his fifties with a gentle baritone. Conversational American English. Speaks plainly and quietly, with a little dry amusement and a pause when a memory catches up with him.',
'Nell Armitage':'A woman in her late sixties from northern England. Clear focused lower alto, light Yorkshire accent. A careful freight pilot who knows every account by heart. Conversational and matter of fact, with an occasional warm smile.',
'Dara Ahn':'A Korean American woman in her early thirties. Low and slightly husky mezzo voice. Close conversational American English, restrained but warm. A thoughtful escort pilot talking to one other pilot on a quiet channel.',
'Vera Keene':'A woman in her fifties, a slightly rough Welsh alto. A mining forewoman talking across the radio to a visiting pilot. Relaxed and specific, with affection for the people on her shift.',
'Tomas Renn':'A man approaching retirement, quiet German-accented English, warm thin tenor. An assay engineer accustomed to making himself heard in a noisy shop without raising his voice.',
'Luz Arroyo':'A bilingual woman in her thirties with a low clear speaking voice and a subtle Mexican American accent. An experienced mechanical fitter, precise about sound and machinery. Speak naturally to one visitor.',
'Niko Stern':'A man in his fifties who works nights. A quiet deep, slightly gravelly bass, relaxed English with a northern German accent.',

'Elias Rook':'An adult male voice with a warm mid-low register, understated dry wit, clear American English and measured conversational delivery.',
'Nami Kade':'An adult female voice with a clear middle register, decisive articulation, brisk American English and controlled urgency.',
'Ellis Ward':'An adult male voice with a resonant lower register, calm British English and reassuring, measured delivery.',
'Kojo Vale':'An adult male voice with a rounded baritone, lightly textured timbre, relaxed English and thoughtful pauses.',
'Ada Linn':'An adult female voice with a low, slightly textured register, precise English diction and practical, matter-of-fact delivery.',
'Ena Senda':'An adult female voice with a bright middle register, crisp English diction, quick phrasing and restrained energy.',
'Mara Senet':'An adult female voice with an airy middle register, deliberate English phrasing and reflective scholarly delivery.',
"Silas Lonner":"An older adult male voice, frail grainy tenor, breathy pauses, natural American English, anxious but intelligible.",
"Strider":"An adult voice with a smoky low register, clipped British English, dry humor and a guarded conversational tone.",
"Freeport survivor":"An adult voice with a thin middle register, shaken uneven breaths, natural English, urgent restrained delivery without shouting.",
'Nell Ives':'A woman in her thirties, a warm middle register with a low Yorkshire lilt. A field technician in a loud excavation, speaking clearly and personally to her supervisor. Quiet urgency, no shouting.',
'Voss':'A lean older male freight pilot. Yorkshire English with a warm rasp, careful, informal speech. Understated wit and some fatigue.',
'Orla Pike':'A woman in her late forties with a rough, low voice. A Northern Irish mining skipper, practical, direct, warm under pressure. Natural British Isles English.',
'Directorate examiner':'A middle-aged man with a light German accent and remarkably polite, deliberate English. Conversational pace, a smooth middle-register voice, quietly threatening.',
'Hanne Voll':'A woman in her forties with a steady low middle voice, lightly German-accented English. A tired naval pilot speaking frankly and without affectation.',
'Mair Bell':'An older woman with a deep warm Welsh voice, working a busy radio desk. Direct, understated, wry delivery.',
'Writ Seven':'A mature man with a clear midrange, patient Australian English, slightly cold and businesslike. Natural conversational pacing.',
"Tobin":"An adult male voice, nasal midrange, quick American English, nervous emphasis and a conspiratorial conversational tone.",
"Van Esch":"An adult male voice with a firm bass register, lightly German-accented English, precise consonants and formal deliberate pacing.",
"Denny Hollis":"An adult male voice with a gravelly middle register, relaxed American English, sardonic warmth and an easy rolling cadence.",
"Rowan Quill":"An older adult male voice, rounded upper baritone, cultivated British English, gentle precise diction and academic curiosity.",
"Krell":"An adult male voice with a rough low register, terse English, sharp consonants and restrained hostility.",
"Aki Noda":"A Japanese woman in her early forties. Dry, slightly raspy mezzo, quick colloquial English and an amused tone with her old crewmates. Direct and composed over a flight radio.",
'Greta Vahl':'A mature woman with warm, slightly husky lower middle register, light German-accented English. Intimate, gently amused delivery as if across a counter.',
'Marta Seifert':'A working German cargo captain in her thirties. Brisk, bright, lightly accented conversational English. Dry and practical, full round vowels.',
'Anja Reiss':'A German woman in her fifties with a deep alto, firm unhurried diction, long familiarity with her crew and a lively grain in her voice.',
"Governor Takase":"An older Japanese man with a smooth resonant speaking voice. Courteous, measured and quietly amused, with precise English diction. A slight breath before a personal question.",
"Yae Morita":"Middle-aged East Asian woman, mid register, round resonant vowels, warm practical English with a faint Japanese accent. An ore lift dispatcher speaking into a long-range set; clear and unhurried, privately worried about friends.",
"Miki Ito":"Adult woman, low clear speaking voice with a light Japanese accent. An experienced harbour pilot who speaks deliberately over a headset and recognizes an old friend.",
"Hasumi":"An older adult male voice, soft low register, lightly Japanese-accented English, patient pauses and quiet authority.",
'Resolute bridge':'A woman in her fifties with a low New England alto and fine grain in the voice. A watch officer speaking over a ship intercom. Clipped first call, then a firm quiet voice giving people time to get out.',
'Sundial captain':'A woman of about fifty. Low German-accented English, breath voiced and unhurried. She gives orders quietly to officers standing at her shoulder.',
'Palinode watch':'An adult man with a light Austrian accent and a clear middle tenor. A shipboard officer reporting what he can see through binoculars. Keep a natural pace and clipped endings.',
'Shear Two':'A woman in her thirties with a light Dublin accent and a warm middle register. Give precise, calm radio bearings in clear, connected speech.',
'Shear Three':'A young man with a light Mancunian accent, low pitch and an unhurried delivery, keeping an eye on his wingmate as he talks.',
"Haruto Nishi":"Adult man in his early thirties. Light baritone, soft edge, careful enunciation. Plain conversational English with short pauses while listening to a weak receiver. A mechanic doing his first night watch in a fighter.",
"Kaoru Imai":"Woman in her late fifties, low clear register with a slight husk. Measured, matter-of-fact English over the radio. Let the warmth show when she recognizes an old coworker.",
"Shear One":"An adult voice with a bright nasal register, brisk clipped English, clear military radio diction and controlled urgency.",
'Sumi Hara':'A woman in her early fifties, Japanese English, a warm low alto with a slight rasp. Quiet, fluent and conversational. Speak like a tired shift supervisor telling a friend what she just saw.',
"Onda":"An adult male voice with a clear middle register, lightly Japanese-accented English, quick decisive phrasing and youthful intensity.",
"von Kessel":"An older adult male voice with a warm resonant bass, lightly German-accented English, measured reflective phrasing and understated confidence.",
"Chancellor Vey":"A soft, unhurried male German-accented English voice around fifty. Precise, intimate, hospitable delivery. He has become accustomed to other people falling quiet.",
"Petra Ilan":"A civilian diplomat in her forties, rich warm contralto, measured fluent English, gentle amused inflection and clear diction.",
"Orrel":"An adult male voice with a deep dry register, crisp American English, unhurried command presence and short emphatic phrases.",
"President Ivers":"An adult female voice with a resonant low-middle register, polished American English, composed formal diction and steady authority.",
"Marta Yarrow":"An adult female voice with a husky middle register, lightly Irish-accented English, warm conversational rhythm and practical confidence.",
"Lane control":"An adult voice with a smooth middle register, neutral English, brisk air-traffic-control cadence and clear friendly diction.",
'Alder':'A woman in her fifties, dry low alto, quick familiar English, slight coastal lilt. A working captain checking on people she knows. Speak to someone across the table.',
'Cinder 19':'A working ship captain in her forties, a low and clear American voice. Quick breath under pressure, restrained urgency, precise about the people depending on her.',
'Meridian Wire':'An experienced public-radio newsreader with a clear adult female alto, natural Pacific Northwest English and a composed, factual reading pace. Read each sentence as news to a listener at breakfast.',
'Milo Rell':'A freight engineer in his early forties, a light Welsh male tenor with dry consonants. Quiet and tired, talking to the person in the next seat. The fear comes out in his breath.',
'Mira Rusk':'A woman in her fifties from coastal northeastern England. Low spoken register with a slight rasp and a warm, dry manner. A working captain who knows her crew by name. In danger she speaks close to the microphone, clear and steady.',
'Merrit Fenn':'A civilian survey pilot in his late fifties. Slightly reedy middle register, precise consonants and a mild northern English accent. Tired, dry and indignant, talking to one person over the radio.',
'Soren Ashby':'A man in his forties with a soft rough baritone. Speaks conversational American English with dry humor. In danger he goes quiet and sounds more precise.',
'Kiln Lead':'A woman in her early forties with a low, warm American alto. A deliberate torpedo pilot who waits for the sight to settle. Dry, precise radio delivery.',
'Slate Lead':'A male patrol pilot in his early thirties, light Canadian English, soft conversational baritone. Calm, alert pilot on a long watch.',
'Linden Lead':'A middle-aged woman with a warm contralto, steady English voice and a quiet practical manner. Use connected conversational phrases and clear radio diction.',
'Iona':'A young adult woman, soft Scottish English, warm low register, lightly husky. Quiet, matter-of-fact delivery, as if concentrating on a job while talking to a friend.',
'Larch Four':'A woman in her forties, a clear light alto with a northern English accent. A fighter pilot speaking evenly to a familiar colleague over a radio in a loud cabin.',
'Larch Five':'A young adult man with a low, soft Appalachian American accent. A thoughtful, quick-witted wingman who speaks quietly, even when frightened.',
'Kestrel Four':'A woman in her thirties, mid register, even Pacific Northwest English. A focused pilot controlling her breathing, easy consonants and conversational pauses.',
'Ship computer':'A clear androgynous English voice, neutral tone, precise consonants and brisk evenly paced announcements.'};
VoiceBank.profile=speaker=>{const id=VoiceBank.canonical(speaker),base=original(id);let hash=0;for(const c of id)hash=(hash*31+c.charCodeAt(0))>>>0;const slot=cast.includes(id)?cast.indexOf(id):hash;return {...base,id,slot,direction:directions[id]||'A distinctive adult English-speaking voice, '+(slot%2?'higher':'lower')+' middle register, clear articulation and '+(slot%3?'measured conversational':'brisk professional')+' delivery.'}};
})();
