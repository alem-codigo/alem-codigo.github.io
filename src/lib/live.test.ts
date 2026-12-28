import { describe, expect, it } from 'vitest';
import { gerarIcs, linksCalendario } from './calendario';
import { LIVE, estadoLive, eventoLive, type Live } from './live';

const live: Live = {
  titulo: 'Live',
  quando: '',
  inicio: '2027-01-18T19:00:00-03:00',
  fim: '2027-01-18T20:30:00-03:00',
  link: null,
};
const site = 'https://alem-codigo.github.io/';

describe('estadoLive', () => {
  it.each([
    ['2027-01-18T21:59:59Z', 'antes'],
    ['2027-01-18T22:00:00Z', 'ao-vivo'],
    ['2027-01-18T23:29:59Z', 'ao-vivo'],
    ['2027-01-18T23:30:00Z', 'encerrada'],
  ])('%s → %s', (agora, estado) => expect(estadoLive(live, new Date(agora))).toBe(estado));
});

describe('evento da live no calendário', () => {
  const evento = eventoLive(live, site);

  it('Google e Outlook com a hora em UTC', () => {
    const l = linksCalendario(evento);
    expect(new URL(l.google).searchParams.get('dates')).toBe('20270118T220000Z/20270118T233000Z');
    const outlook = new URL(l.outlookPessoal).searchParams;
    expect(outlook.get('startdt')).toBe('2027-01-18T22:00:00.000Z');
    expect(outlook.has('allday')).toBe(false);
  });

  it('.ics com hora marcada', () => {
    const ics = gerarIcs(evento);
    expect(ics).toContain('DTSTART:20270118T220000Z\r\nDTEND:20270118T233000Z\r\n');
    expect(ics).toContain('TRANSP:OPAQUE');
  });

  it('com link, a descrição leva à transmissão', () => {
    expect(eventoLive({ ...live, link: 'https://x.test/a' }, site).descricao).toContain('https://x.test/a');
  });
});

it('configuração: fim depois do início e link https', () => {
  if (!LIVE) return;
  expect(Date.parse(LIVE.fim)).toBeGreaterThan(Date.parse(LIVE.inicio));
  if (LIVE.link) expect(LIVE.link).toMatch(/^https:\/\//);
});
