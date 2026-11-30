/* Offline takes are replaceable without changing dialogue or runtime code. */
globalThis.VoiceBank={clips:{},
 key:(line,speaker='')=>String(speaker).trim()+'\n'+String(line).trim(),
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
