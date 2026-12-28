import { describe, expect, it } from 'vitest';
import { gerarIcs, linksCalendario } from './calendario';
import { estadoLive } from './estadoLive';
import { eventoLive, montarLive, proximasLives, type CadastroLive } from './live';
import config from '../../.pages.yml?raw';
import { LOCAIS_LIVE, live as schema } from './schemas';

const cadastro: CadastroLive = {
  titulo: 'Novidades',
  data: '2027-01-19',
  inicio: '19:00',
  fim: '20:30',
  publicar: true,
};
const live = montarLive('novidades', cadastro);
const site = 'https://alem-codigo.github.io/';

describe('montarLive', () => {
  it('data por extenso, título e instantes no horário de Brasília', () => {
    expect(live).toMatchObject({
      titulo: 'Live: Novidades',
      data: 'Terça-feira, 19 de janeiro',
      horario: '19h (horário de Brasília)',
      local: 'Em breve',
      dia: '19',
      mes: 'jan',
      inicio: '2027-01-19T22:00:00.000Z',
      fim: '2027-01-19T23:30:00.000Z',
    });
  });

  it('não repete "Live:", mostra os minutos', () => {
    const l = montarLive('x', { ...cadastro, titulo: 'Live: Novidades', inicio: '09:30' });
    expect(l.titulo).toBe('Live: Novidades');
    expect(l.horario).toContain('9h30');
  });

  it.each([
    [undefined, undefined, 'Em breve'],
    ['YouTube', undefined, 'YouTube, link em breve'],
    ['YouTube', 'https://x.test/a', 'YouTube'],
    [undefined, 'https://x.test/a', 'On-line'],
  ])('local %s e link %s → %s', (local, link, esperado) => {
    expect(montarLive('x', { ...cadastro, local, link }).local).toBe(esperado);
  });
});

describe('estadoLive', () => {
  it.each([
    ['2027-01-19T21:59:59Z', 'antes'],
    ['2027-01-19T22:00:00Z', 'ao-vivo'],
    ['2027-01-19T23:29:59Z', 'ao-vivo'],
    ['2027-01-19T23:30:00Z', 'encerrada'],
  ])('%s → %s', (agora, estado) => expect(estadoLive(live, new Date(agora))).toBe(estado));
});

describe('proximasLives', () => {
  const lista = [
    { id: 'depois', data: { ...cadastro, data: '2027-04-15' } },
    { id: 'novidades', data: cadastro },
    { id: 'rascunho', data: { ...cadastro, data: '2027-01-10', publicar: false } },
  ];
  const ids = (agora: string) => proximasLives(lista, new Date(agora)).map((l) => l.id);

  it('da mais próxima para a mais distante, sem as não publicadas e as encerradas', () => {
    expect(ids('2027-01-05T12:00:00Z')).toEqual(['novidades', 'depois']);
    expect(ids('2027-01-20T05:00:00Z')).toEqual(['depois']);
    expect(ids('2027-05-01T05:00:00Z')).toEqual([]);
  });
});

describe('evento da live no calendário', () => {
  const evento = eventoLive(live, site);

  it('Google e Outlook com a hora em UTC', () => {
    const l = linksCalendario(evento);
    expect(new URL(l.google).searchParams.get('dates')).toBe('20270119T220000Z/20270119T233000Z');
    const outlook = new URL(l.outlookPessoal).searchParams;
    expect(outlook.get('startdt')).toBe('2027-01-19T22:00:00.000Z');
    expect(outlook.has('allday')).toBe(false);
  });

  it('.ics com hora marcada', () => {
    const ics = gerarIcs(evento);
    expect(ics).toContain('DTSTART:20270119T220000Z\r\nDTEND:20270119T233000Z\r\n');
    expect(ics).toContain('TRANSP:OPAQUE');
  });

  it('com link, a descrição leva à transmissão', () => {
    expect(eventoLive({ ...live, link: 'https://x.test/a' }, site).descricao).toContain('https://x.test/a');
  });
});

describe('schema do cadastro', () => {
  const erro = (dados: object) => schema.safeParse({ ...cadastro, ...dados }).error?.issues[0]?.message;

  it('aceita campos opcionais vazios, a data como Date e o horário lido como número', () => {
    const l = schema.parse({ ...cadastro, data: new Date('2027-01-19'), inicio: 1140, local: '', participacao: '', link: null });
    expect(l).toEqual({ ...cadastro, local: undefined, participacao: undefined, link: undefined });
  });

  it('local: só os da lista, que é a mesma do painel (.pages.yml)', () => {
    expect(schema.parse({ ...cadastro, local: 'Teams' }).local).toBe('Teams');
    expect(erro({ local: 'Zoom' })).toContain('Teams ou YouTube');
    const campo = /- name: local\n[\s\S]*?(?=\n {6}- name:)/.exec(config.replace(/\r/g, ''))![0];
    expect([...campo.matchAll(/- value: (\S+)/g)].map((m) => m[1])).toEqual([...LOCAIS_LIVE]);
  });

  it('caixa ausente é live não publicada', () => {
    expect(schema.parse({ ...cadastro, publicar: undefined }).publicar).toBe(false);
  });

  it('recusa horário inválido, fim antes do início e link sem https', () => {
    expect(erro({ inicio: '19h' })).toContain('HH:MM');
    expect(erro({ fim: '18:00' })).toContain('depois do início');
    expect(erro({ link: 'http://x.test' })).toContain('https://');
  });
});
