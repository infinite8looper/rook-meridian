// Each recipe names a real port, ship, mission step or dialogue cue in the game.
const room=(chapter,field,location,cue)=>({kind:'room',chapter,field,location,cue});
const dealer=(ship,system,port)=>({kind:'dealer',ship,system,port});
export const scenes={
 'wager-announcement':room(5,'wager','offer','announce'),
 'wager-circuit':{kind:'race'},
 'wager-starboard':{kind:'approach'},
 'wager-finish-window':{kind:'window'},
 'hollis-wager':room(5,'wager','offer','door'),
 'capstan-dealer':dealer('Capstan','Leeds','Leeds'),
 'glasswing-dealer':dealer('Glasswing','Honshu','Yukawa Shipyard'),
 'lintel-dealer':dealer('Lintel','Tohoku','Ryuku Base'),
 'mainspring-dealer':dealer('Mainspring','Dublin','Battleship Wager'),
 'sounder-dealer':dealer('Sounder','Leeds','Leeds'),
 'arch-empty-chair':room(8,'arch','home','choose'),
 'arch-pressure-door':room(8,'arch','chamber','hand'),
 'bellwether-interrogation':room(5,'bell','mine','stop'),
 'brass-spire-cargo':room(7,'yard','hold','empty'),
 'choir-folio-lab':room(11,'lair','lab','net'),
 'frostline-roster':room(10,'rescue','roster','crew'),
 'frostline-ward':room(10,'rescue','ward','habit'),
 'golden-anchor-descent':room(4,'quill','dig','beacon'),
 'golden-anchor-dig':room(4,'quill','dig','letters'),
 'juniper-relay':room(6,'krell','relay','wire'),
 'kessel-market':room(9,'kessel','scales','read'),
 'kessel-print':room(9,'kessel','shop','cost'),
 'kessel-deck':room(9,'kessel','deck','theft'),
 'krell-chart-room':room(6,'krell','archive','choice'),
 'quill-reunion':room(5,'bell','home','anger'),
 'slate-night-shift':room(7,'yard','offer','choice'),
 'tobin-inquiry':room(5,'bell','home','refuse'),
 'voss-interview':room(4,'quill','pub','empty'),
 'wick-darkroom':room(4,'quill','darkroom','reason')
};
