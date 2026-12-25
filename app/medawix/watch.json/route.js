import {readFileSync} from 'node:fs';
import {bulletin} from '../../../lib/medawix/watch.mjs';
export const dynamic='force-static';
export function GET(){
  const read=name=>JSON.parse(readFileSync('data/medawix-'+name+'.json','utf8'));
  return Response.json(bulletin(read('insights'),read('market')),{headers:{'x-robots-tag':'noindex'}});
}
