"""Align the English Hearth counter, booth, motor pool, Ashby, reunion, apron and arrival takes, the Copper Reach canteen and the University pub. Run from the repo root with
PocketSphinx 5.0.4, Node and ffmpeg. No models or audio analysis ship to browsers.
Name one or more tables (e.g. ashbyPhones) to leave the others as they are.
"""
from hashlib import sha256
from pathlib import Path
import json
import re
import subprocess
import sys
from pocketsphinx import Decoder

groups = json.loads(subprocess.check_output(["node", "-e", """
const source=['hearth-recruitment','foundry-patrol','ashby-briefing'].map(name=>
 require('fs').readFileSync('src/'+name+'.js','utf8')).join('\\n')+
 require('fs').readFileSync('src/sphere-assault.js','utf8').match(/const sphereTalk=\\{[^]*?\\n\\};/)[0]+
 require('fs').readFileSync('src/hearth-arrival.js','utf8').match(/const hearthArrivalLines=\\[[^]*?\\n\\];/)[0]+
 require('fs').readFileSync('src/hearth-departure.js','utf8').match(/const departureTalk=\\{[^]*?\\n\\};/)[0]+
 require('fs').readFileSync('src/lonner-warning.js','utf8').match(/const warningRooms=\\{[^]*?\\n\\};/)[0];
// Both canteen meetings, with every account and reply a pilot can hear there.
const table=(file,name)=>require('fs').readFileSync('src/'+file+'.js','utf8').match(new RegExp('const '+name+'=\\\\{[^]*?\\\\n\\\\};'))[0];
const copper=[table('lonner-warning','witnessReport'),table('lonner-warning','canteenTalk'),table('willow-weigh-house','willowVoices'),
 table('sunward-return','captainLines'),table('sunward-return','eyeletLines'),table('pale-reach-defense','defenseCalls'),
 require('fs').readFileSync('src/classic-campaign.js','utf8'),`
 [...ClassicStory[2].scenes.slice(0,7).map(s=>[s.speaker,s.line]),...Object.values(witnessReport),...Object.values(canteenTalk),
 ...['landed','tally','protect','kept'].map(key=>willowVoices[key]),...Object.values(captainLines),
 ...Object.entries(eyeletLines).filter(([key])=>!['home','queue'].includes(key)).map(([,line])=>line),defenseCalls.firstFire]`].join('\\n');
const groups=require('vm').runInNewContext(source + `
 ({hearthMotorPhones:[...hearthMeetings.outfit,hearthCounterLines.offer,
 ...Object.values(hearthConcerns).map(c=>['Kade',c.returnLine])],
 ashbyPhones:[...Object.values(ashbyRooms).flat(),
 ...Object.values(ashbyQuestions).flatMap(q=>[['Elias Rook',q.ask],['Silas Lonner',q.reply]]),
 ...Object.values(hearthConcerns).map(c=>['Kade',c.callback]),
 ...Object.values(wardReplies).map(w=>['Ward',w.callback])],
 reunionPhones:['change','window','neither','wardBar','medal','glance',
  'coat','recovery','terms','keep','later','replyKeep','replyLater','envoy','introduction','free'].map(key=>sphereTalk[key]),
 apronPhones:[...departureTalk.officer,...departureTalk.witness,...['ledgerQuestion','ledgerAnswer','buyerQuestion','buyerAnswer','milo'].map(key=>departureTalk[key])],
 arrivalPhones:hearthArrivalLines.map(row=>row.slice(1)).filter(([who])=>who!=='Meridian Wire'),
 hearthBoothPhones:[...hearthMeetings.bar,...warningRooms.bar,hearthCounterLines.concern,
 ...Object.values(hearthConcerns).flatMap(c=>[['Elias Rook',c.ask],['Kade',c.answer]])]})`);
groups.copperPhones=require('vm').runInNewContext(copper);
// The whole talk at the university table, with every reply a pilot can hear there.
groups.pubPhones=require('vm').runInNewContext(table('quill-expedition','quillTalk')+`
 ['declineRook','later','backAtTable','changed','coat','answer','ash','room','offer','acceptInterview','cover','late','pilot','empty','askPaper','paper','askPilot','trust','found','warning','destination','museum','leave'].map(key=>quillTalk[key])`);
console.log(JSON.stringify(groups));
"""]))
clips = Path("src/voice-clips.js").read_text()
# A place can be renamed on screen after its line was recorded.
spoken = {r["key"]: r["text"] for r in json.loads(Path("assets/voice-catalog.json").read_text())}
names = {"crewed": "K R UW D", "licence": "L AY S AH N S",
         "quill": "K W IH L", "quill's": "K W IH L Z", "voss": "V AO S", "senet": "S EH N AH T", "eisenmark": "AY Z AH N M AA R K",
         "ilyan": "IH L Y AA N", "elias": "IH L AY AH S", "rook": "R UH K", "footboard": "F UH T B AO R D", "nami": "N AA M IY", "kez": "K EH Z", "marr": "M AA R", "tailor's": "T EY L ER Z", "milo": "M AY L OW", "rell": "R EH L", "haven": "HH EY V AH N", "waylark": "W EY L AA R K", "lonner": "L AA N ER", "wristband": "R IH S T B AE N D",
         "thumbprint": "TH AH M P R IH N T", "loaners": "L OW N ER Z",
         "lonner's": "L AA N ER Z", "ashby": "AE SH B IY", "silas": "S AY L AH S", "alder's": "AO L D ER Z",
         "iona": "AY OW N AH", "waylark's": "W EY L AA R K S", "loaner": "L OW N ER", "deckhands": "D EH K HH AE N D Z",
         "cribbage": "K R IH B IH JH", "freighters": "F R EY T ER Z", "morphine": "M AO R F IY N",
         "washroom": "W AA SH R UH M", "manifest": "M AE N AH F EH S T", "manifests": "M AE N AH F EH S T S",
         "greyfin's": "G R EY F IH N Z", "ashby's": "AE SH B IY Z", "orrel": "AO R EH L", "rell": "R EH L", "terraforming": "T EH R AH F AO R M IH NG", "petra": "P EH T R AH", "ilan": "IH L AA N"}


def align(lines, name, path):
    out = ["// Generated by scripts/align-hearth-booth.py. Times in hundredths of a second.",
           "const " + name + "={"]
    for speaker, line in lines:
        key = json.dumps(speaker + "\n" + line)
        clip = re.search(re.escape(key) + r':\s*"([^"]+)"', clips)[1]
        samples = subprocess.check_output(["ffmpeg", "-v", "error", "-i", clip, "-ar", "16000",
                                           "-ac", "1", "-f", "s16le", "pipe:1"])
        words = re.findall(r"[a-z']+", spoken.get(speaker + "\n" + line, line).lower().replace("’", "'"))
        decoder = Decoder(bestpath=False)
        for word in dict.fromkeys(words):
            if not decoder.lookup_word(word):
                decoder.add_word(word, names[word])
        decoder.set_align_text(" ".join(words))
        for subword in (False, True):
            if subword:
                decoder.set_alignment()
            decoder.start_utt()
            decoder.process_raw(samples, full_utt=True)
            decoder.end_utt()
        alignment = decoder.get_alignment()
        actual = [w.name.split("(")[0] for w in alignment if not w.name.startswith("<")]
        if actual != words:
            raise ValueError((words, actual))
        digest = sha256(Path(clip).read_bytes()).hexdigest()
        out += [f' "{clip}":{{hash:"{digest}",seconds:{len(samples)//4/8000:.5f},phones:[']
        for word in decoder.get_alignment():
            rows = ",".join(f'[{p.start},"{p.name}"]' for p in word if p.duration)
            if rows:
                out.append("  " + rows + ", // " + word.name)
        out.append(" ]},")
    Path(path).write_text("\n".join(out + ["};", ""]))

for table, path in (("hearthBoothPhones", "src/hearth-booth-phones.js"),
                    ("hearthMotorPhones", "src/hearth-motor-phones.js"),
                    ("ashbyPhones", "src/ashby-phones.js"),
                    ("reunionPhones", "src/reunion-phones.js"),
                    ("apronPhones", "src/apron-phones.js"),
                    ("arrivalPhones", "src/arrival-phones.js"),
                    ("copperPhones", "src/copper-phones.js"),
                    ("pubPhones", "src/pub-phones.js")):
    if len(sys.argv) < 2 or table in sys.argv[1:]:
        align(groups[table], table, path)
