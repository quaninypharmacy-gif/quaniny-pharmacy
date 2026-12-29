import { interIndex } from '../../../lib/medawix/interaction-pages.mjs';
import { htmlResponse } from '../../../lib/medawix/html.mjs';
export const dynamic = 'force-static';
export const GET = () => htmlResponse(interIndex());
