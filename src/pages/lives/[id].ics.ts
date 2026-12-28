/** Arquivo .ics de cada live anunciada na home (/lives/<id>.ics), usado pela faixa. */
import type { APIRoute, GetStaticPaths } from 'astro';
import { getCollection } from 'astro:content';
import { gerarIcs } from '../../lib/calendario';
import { eventoLive, proximasLives, type Live } from '../../lib/live';

export const getStaticPaths = (async () =>
  proximasLives(await getCollection('lives')).map((live) => ({
    params: { id: live.id },
    props: { live },
  }))) satisfies GetStaticPaths;

export const GET: APIRoute = ({ props, site }) =>
  new Response(gerarIcs(eventoLive((props as { live: Live }).live, site!.toString())), {
    headers: { 'Content-Type': 'text/calendar; charset=utf-8' },
  });
