import { altIndex } from '../../../lib/medawix/alternatives.mjs';
import { ingredientLinks } from '../../../lib/medawix/packs.mjs';
import { htmlResponse } from '../../../lib/medawix/html.mjs';
export const dynamic = 'force-static';
export const GET = () => htmlResponse(altIndex(ingredientLinks()));
