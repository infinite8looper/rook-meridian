// Speaking and silent parts grouped by their in-game room.
export const scenes={
 'hearth-arrival':['rook','doctor','kez','father','daughter','patient','porter','orderly'],
 'hearth-bar-room':['kade','bartender','rook','kez','father','daughter'],
 'hearth-motor-pool':['rook','fitter','clerk','kade'],
 'tobin-workshop':['tobin','rook','senet','kade'],
 'lantern-workshop':['mair','lookout','rook','kade'],
 'beckford-lab':['van-esch','rook','kade'],
 'ashby-custody':['medic','guard','port watch']
};
export const actorId=role=>role==='bartender'?'marr':role.replaceAll(' ','-');
export const roles=[...new Set(['kade','marr',...Object.values(scenes).flat().map(actorId)])].filter(id=>id!=='rook');
