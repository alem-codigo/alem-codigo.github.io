/**
 * Live de lançamento: faixa no topo da home (`FaixaLive.astro`) e evento do "Adicionar ao
 * calendário" (/live.ics). A faixa some sozinha no fim da live: na hora, pelo script da página, e
 * de vez no build diário. Para outra live, troque os dados; para retirar a faixa, use `null`.
 */
import type { EventoCalendario } from './calendario';

export interface Live {
  titulo: string;
  /** Texto da data, já por extenso. */
  quando: string;
  /** Instantes com o offset de Brasília. */
  inicio: string;
  fim: string;
  /** Empresa que participa da live. */
  participacao?: string;
  /** Endereço da transmissão (https). Enquanto for `null`, a faixa avisa que o link sai em breve. */
  link: string | null;
}

export const LIVE: Live | null = {
  titulo: 'Live: 2027 começa aqui, as novidades do Além do Código',
  quando: 'Terça-feira, 19 de janeiro, às 19h, horário de Brasília',
  inicio: '2027-01-19T19:00:00-03:00',
  fim: '2027-01-19T20:30:00-03:00',
  participacao: 'TCS',
  link: null,
};

export type EstadoLive = 'antes' | 'ao-vivo' | 'encerrada';

export function estadoLive(live: Pick<Live, 'inicio' | 'fim'>, agora: Date = new Date()): EstadoLive {
  const t = agora.getTime();
  if (t >= Date.parse(live.fim)) return 'encerrada';
  return t >= Date.parse(live.inicio) ? 'ao-vivo' : 'antes';
}

export function eventoLive(live: Live, urlSite: string): EventoCalendario {
  const dia = live.inicio.slice(0, 10);
  return {
    uid: `live-${dia}@alem-codigo.github.io`,
    titulo: live.titulo,
    descricao: live.link ? `Assista em ${live.link}` : `O link da transmissão será publicado em ${urlSite}`,
    inicio: dia,
    fim: live.fim.slice(0, 10),
    horario: { inicio: live.inicio, fim: live.fim },
  };
}
