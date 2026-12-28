/** Arquivo .ics da live de lançamento (src/lib/live.ts), usado pela faixa da home. */
import type { APIRoute } from 'astro';
import { gerarIcs } from '../lib/calendario';
import { LIVE, eventoLive } from '../lib/live';

export const GET: APIRoute = ({ site }) =>
  LIVE
    ? new Response(gerarIcs(eventoLive(LIVE, site!.toString())), {
        headers: { 'Content-Type': 'text/calendar; charset=utf-8' },
      })
    : new Response(null, { status: 404 });
