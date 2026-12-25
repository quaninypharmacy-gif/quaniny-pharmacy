import {index} from '../../../lib/medawix/comparison-index.mjs';
export const dynamic='force-static';
export const GET=()=>Response.json(index,{headers:{'x-robots-tag':'noindex'}});
