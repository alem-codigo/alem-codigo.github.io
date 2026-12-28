/**
 * Lives abertas ao público (coleção `lives`, cadastrada no painel): faixa no topo da home
 * (`FaixaLive.astro`) e evento do "Adicionar ao calendário" (/lives/<id>.ics). Com mais de uma, a
 * faixa as alterna. Cada live some quando termina: na hora, pelo script da página, e de vez no
 * build diário.
 */
import type { EventoCalendario } from './calendario';
import { instanteEmSaoPaulo } from './classroom';
import { FUSO_PROGRAMA } from './datas';
import { estadoLive } from './estadoLive';

/** Live como vem do cadastro: data de calendário e horários de Brasília. */
export interface CadastroLive {
  titulo: string;
  data: string;
  inicio: string;
  fim: string;
  local?: string;
  participacao?: string;
  link?: string;
  publicar: boolean;
}

export interface Live {
  /** Nome do arquivo do cadastro. */
  id: string;
  titulo: string;
  /** Ex.: "Terça-feira, 19 de janeiro". */
  data: string;
  /** Ex.: "19h (horário de Brasília)". */
  horario: string;
  /** Onde assistir. Sem local: "Em breve" ou, já com o link, "On-line". Sem link, avisa que ele vem. */
  local: string;
  dia: string;
  /** Mês abreviado, ex.: "jan". */
  mes: string;
  /** Instantes ISO 8601. */
  inicio: string;
  fim: string;
  participacao?: string;
  link?: string;
}

const formatar = (instante: Date, opcoes: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('pt-BR', { ...opcoes, timeZone: FUSO_PROGRAMA }).format(instante);

function instante(data: string, horario: string): Date {
  const [ano, mes, dia] = data.split('-').map(Number) as [number, number, number];
  const [hora, minuto] = horario.split(':').map(Number) as [number, number];
  return instanteEmSaoPaulo(ano, mes, dia, hora, minuto);
}

/** `19:00` → "19h"; `09:30` → "9h30". */
function porExtenso(horario: string): string {
  const [hora, minuto] = horario.split(':') as [string, string];
  return `${Number(hora)}h${minuto === '00' ? '' : minuto}`;
}

export function montarLive(
  id: string,
  { titulo, data, inicio, fim, local, participacao, link }: CadastroLive,
): Live {
  const comeco = instante(data, inicio);
  const dataPorExtenso = formatar(comeco, { weekday: 'long', day: 'numeric', month: 'long' });
  return {
    id,
    titulo: `Live: ${titulo.replace(/^live\s*:\s*/i, '')}`,
    data: `${dataPorExtenso.charAt(0).toUpperCase()}${dataPorExtenso.slice(1)}`,
    horario: `${porExtenso(inicio)} (horário de Brasília)`,
    local: link ? (local ?? 'On-line') : local ? `${local}, link em breve` : 'Em breve',
    dia: data.slice(8),
    mes: formatar(comeco, { month: 'short' }).replace('.', ''),
    inicio: comeco.toISOString(),
    fim: instante(data, fim).toISOString(),
    participacao,
    link,
  };
}

/** Lives a anunciar, da mais próxima para a mais distante: publicadas e não encerradas. */
export function proximasLives(entradas: readonly { id: string; data: CadastroLive }[], agora: Date = new Date()): Live[] {
  return entradas
    .filter((e) => e.data.publicar)
    .map((e) => montarLive(e.id, e.data))
    .filter((l) => estadoLive(l, agora) !== 'encerrada')
    .sort((a, b) => a.inicio.localeCompare(b.inicio));
}

export function eventoLive(live: Live, urlSite: string): EventoCalendario {
  const dia = new Intl.DateTimeFormat('en-CA', { timeZone: FUSO_PROGRAMA }).format(new Date(live.inicio));
  return {
    uid: `live-${live.id}@alem-codigo.github.io`,
    titulo: live.titulo,
    descricao: live.link ? `Assista em ${live.link}` : `O link da transmissão será publicado em ${urlSite}`,
    inicio: dia,
    fim: dia,
    horario: { inicio: live.inicio, fim: live.fim },
  };
}
