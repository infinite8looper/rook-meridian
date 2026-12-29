import {digest} from './reference-set.mjs';

// The archived garments were measured on arm64. Node 22.24 on x64 rounds
// some trigonometric results differently. Comparing all 419 parts found
// identical indices and metadata, with 740 upper and 458 lower coordinates
// differing by at most 2^-44 mm. Keep both exact encodings tied to their
// own archive revision. A new reference or a changed mesh needs review.
const x64ByArchive=new Map([
 ['175fad35d26f4bba12a4787946e378b3a245401c79c5d3f67bb43b561f6c318e',
  'c26c8865125d266d0fa06b74d30807466361529989f441576489dcff0605e90a'],
 ['ce1052451effc033957c2799a45022c14a815214ad6da4dde571160998e36e09',
  '3543730b65ee06e5fe2fd2e7bd4abfc7669570dd9d3fb88553a66490cf15963d'],
]);

export function verifyFatherGarment(parts,archive){
 const actual=digest(JSON.stringify(parts));
 if(actual!==archive&&actual!==x64ByArchive.get(archive))
  throw Error('Unexpected father garment mesh '+actual+' for archive '+archive);
}
