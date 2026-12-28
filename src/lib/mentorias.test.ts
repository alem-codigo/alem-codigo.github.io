import { describe, expect, it } from 'vitest';
import { SEM_DATA } from './datas';
import { agruparParaHome, agruparPorAno, caminhoMentoria, dataDestaque, avaliacaoPublicavel, formatarInteiro, formatarNota, listagemMentorias, mentoriasDoMentor, opcoesParceria, periodoCurto, slugParceiro, textoInscritos, destaquesHome, vitrineHome, menuMentorias, formatarData, formatarPeriodo, juntarLista, textoInscricoes, textoInscricoesComAno, textoRealizacao } from './mentorias';
import { STATUS_MENTORIA, VARIANTE_CARD, type Cronograma } from './status';

const hoje = '2026-11-05';

const m = (id: string, abertura: string, fechamento: string, inicio: string, fim: string) => ({
  id,
  inscricoes: { abertura, fechamento },
  realizacao: { inicio, fim },
});

describe('formatarData', () => {
  it('omite o ano quando é o mesmo de hoje', () => {
    expect(formatarData('2026-04-06', hoje)).toBe('06/04');
  });

  it('mostra o ano quando é outro', () => {
    expect(formatarData('2027-01-10', hoje)).toBe('10/01/2027');
  });

  it('não sofre deslocamento de fuso (não usa Date)', () => {
    expect(formatarData('2026-01-01', '2026-01-01')).toBe('01/01');
  });
});

describe('formatarPeriodo', () => {
  it('ano só no fim quando pedido', () => {
    expect(formatarPeriodo('2026-04-06', '2026-04-24', hoje, true)).toBe('06/04 – 24/04/2026');
  });

  it('sem ano no mesmo ano de hoje', () => {
    expect(formatarPeriodo('2026-11-10', '2026-12-01', hoje)).toBe('10/11 – 01/12');
  });

  it('virada de ano mostra os dois anos', () => {
    expect(formatarPeriodo('2026-12-10', '2027-01-20', hoje)).toBe('10/12/2026 – 20/01/2027');
  });
});

describe('textoInscricoes', () => {
  const c: Cronograma = m('x', '2026-11-01', '2026-11-10', '2026-11-20', '2026-12-15');

  it.each([
    ['em-breve', 'Inscrições de 01/11 a 10/11'],
    ['inscricoes-abertas', 'Inscrições até 10/11'],
    ['inscricoes-encerradas', 'Inscrições encerradas em 10/11'],
    ['em-andamento', 'Inscrições encerradas em 10/11'],
    ['encerrada', 'Inscrições encerradas em 10/11'],
  ] as const)('%s → %s', (status, esperado) => {
    expect(textoInscricoes(c, status, hoje)).toBe(esperado);
  });
});

describe('dataDestaque', () => {
  it('separa dia, mês abreviado e ano, sem passar por Date', () => {
    expect(dataDestaque('2027-01-11')).toEqual({ dia: '11', mes: 'JAN', ano: '2027', extenso: '11 de janeiro de 2027' });
    expect(dataDestaque('2026-12-01')).toMatchObject({ dia: '01', mes: 'DEZ', extenso: '1 de dezembro de 2026' });
  });
});

describe('agruparParaHome', () => {
  const lista = [
    m('encerrada', '2026-09-01', '2026-09-10', '2026-09-20', '2026-10-30'),
    m('aberta-tarde', '2026-11-01', '2026-11-20', '2026-11-25', '2026-12-20'),
    m('aberta-cedo', '2026-11-01', '2026-11-08', '2026-11-15', '2026-12-10'),
    m('breve-tarde', '2026-12-01', '2026-12-10', '2026-12-15', '2027-01-20'),
    m('breve-cedo', '2026-11-20', '2026-11-30', '2026-12-05', '2026-12-30'),
    m('aguardando', '2026-10-20', '2026-11-01', '2026-11-12', '2026-12-12'),
    m('andamento-longa', '2026-10-01', '2026-10-10', '2026-10-15', '2026-12-30'),
    m('andamento-curta', '2026-10-01', '2026-10-10', '2026-10-15', '2026-11-20'),
  ];
  const g = agruparParaHome(lista, hoje);
  const ids = (xs: { mentoria: { id: string } }[]) => xs.map((x) => x.mentoria.id);

  it('abertas pelo fechamento mais próximo', () => {
    expect(ids(g.abertas)).toEqual(['aberta-cedo', 'aberta-tarde']);
  });

  it('em breve pela abertura mais próxima', () => {
    expect(ids(g.emBreve)).toEqual(['breve-cedo', 'breve-tarde']);
  });

  it('em andamento primeiro (fim mais próximo), depois inscrições encerradas', () => {
    expect(ids(g.emAndamento)).toEqual(['andamento-curta', 'andamento-longa', 'aguardando']);
    expect(g.emAndamento.at(-1)?.status).toBe('inscricoes-encerradas');
  });

  it('encerradas ficam de fora', () => {
    const todos = [...g.abertas, ...g.emBreve, ...g.emAndamento];
    expect(ids(todos)).not.toContain('encerrada');
  });

  it('lista vazia gera blocos vazios', () => {
    expect(agruparParaHome([], hoje)).toEqual({ abertas: [], emBreve: [], emAndamento: [] });
  });
});

describe('VARIANTE_CARD (Q-08)', () => {
  it('cobre todos os status', () => {
    expect(Object.keys(VARIANTE_CARD).sort()).toEqual([...STATUS_MENTORIA].sort());
  });

  it('abertas = violeta, encerrada = grafite, demais = padrão', () => {
    expect(VARIANTE_CARD['inscricoes-abertas']).toBe('violeta');
    expect(VARIANTE_CARD.encerrada).toBe('grafite');
    expect(VARIANTE_CARD['em-breve']).toBe('padrao');
  });
});

describe('textoInscritos', () => {
  it.each([
    [{ inscritos: 1200, depoimentos: [] }, '1.200 inscritos'],
    [{ inscritos: 1, depoimentos: [] }, '1 inscrito'],
    [{ depoimentos: [] }, null],
    [undefined, null],
  ])('%j → %s', (resultado, esperado) => {
    expect(textoInscritos(resultado)).toBe(esperado);
  });
});

describe('juntarLista', () => {
  it.each([
    [[], ''],
    [['ADS'], 'ADS'],
    [['ADS', 'GTI'], 'ADS e GTI'],
    [['A', 'B', 'C'], 'A, B e C'],
  ])('%j → %s', (itens, esperado) => {
    expect(juntarLista(itens)).toBe(esperado);
  });
});

describe('destaquesHome', () => {
  const lista = [
    m('encerrada', '2026-09-01', '2026-09-10', '2026-09-20', '2026-10-30'),
    m('andamento', '2026-10-01', '2026-10-10', '2026-10-20', '2026-12-20'),
    m('breve', '2026-12-01', '2026-12-10', '2027-01-10', '2027-02-20'),
    m('aberta', '2026-11-01', '2026-11-20', '2026-11-25', '2026-12-20'),
    m('breve-2', '2026-11-20', '2026-11-30', '2026-12-05', '2026-12-30'),
  ];

  it('abertas primeiro, depois em breve e em andamento; sem encerradas; no máximo 3', () => {
    expect(destaquesHome(lista, hoje).map((d) => d.mentoria.id)).toEqual(['aberta', 'breve-2', 'breve']);
    expect(destaquesHome(lista, hoje, 10).map((d) => d.mentoria.id)).toEqual(['aberta', 'breve-2', 'breve', 'andamento']);
  });
});

describe('vitrineHome', () => {
  const lista = [
    m('encerrada', '2026-09-01', '2026-09-10', '2026-09-20', '2026-10-30'),
    m('andamento', '2026-10-01', '2026-10-10', '2026-10-20', '2026-12-20'),
    m('insc-encerradas', '2026-10-20', '2026-11-01', '2026-11-15', '2026-12-20'),
    m('breve', '2026-12-01', '2026-12-10', '2027-01-10', '2027-02-20'),
    m('aberta', '2026-11-01', '2026-11-20', '2026-11-25', '2026-12-20'),
    m('breve-2', '2026-11-20', '2026-11-30', '2026-12-05', '2026-12-30'),
  ];

  it('só abertas e em breve, nessa ordem; no máximo 3', () => {
    expect(vitrineHome(lista, hoje, 10).map((d) => d.mentoria.id)).toEqual(['aberta', 'breve-2', 'breve']);
    expect(vitrineHome(lista, hoje, 2).map((d) => d.mentoria.id)).toEqual(['aberta', 'breve-2']);
  });

  it('sem abertas nem em breve: vazia', () => {
    expect(vitrineHome(lista.slice(0, 3), hoje)).toEqual([]);
  });
});

describe('menuMentorias', () => {
  const d = (id: string, destaque: boolean, ...datas: [string, string, string, string]) => ({ ...m(id, ...datas), destaque });
  const lista = [
    d('encerrada', true, '2026-09-01', '2026-09-10', '2026-09-20', '2026-10-30'),
    d('aberta', false, '2026-11-01', '2026-11-20', '2026-11-25', '2026-12-20'),
    d('breve', true, '2026-12-01', '2026-12-10', '2027-01-10', '2027-02-20'),
    d('breve-2', false, '2026-11-20', '2026-11-30', '2026-12-05', '2026-12-30'),
    d('andamento', false, '2026-10-01', '2026-10-10', '2026-10-20', '2026-12-20'),
  ];

  it('destaque marcado (ignorando encerradas) e as próximas sem ele', () => {
    const menu = menuMentorias(lista, hoje);
    expect(menu.destaque?.mentoria.id).toBe('breve');
    expect(menu.proximas.map((p) => p.mentoria.id)).toEqual(['aberta', 'breve-2', 'andamento']);
  });

  it('sem marcação: a primeira da home', () => {
    const menu = menuMentorias(lista.map((x) => ({ ...x, destaque: false })), hoje);
    expect(menu.destaque?.mentoria.id).toBe('aberta');
  });

  it('sem mentorias ativas: vazio', () => {
    expect(menuMentorias([lista[0]!], hoje)).toEqual({ destaque: null, proximas: [] });
  });
});

describe('listagemMentorias', () => {
  const lista = [
    m('encerrada-antiga', '2026-01-01', '2026-01-10', '2026-02-01', '2026-03-01'),
    m('aberta', '2026-11-01', '2026-11-20', '2026-12-01', '2026-12-20'),
    m('encerrada-recente', '2026-08-01', '2026-08-10', '2026-09-01', '2026-10-30'),
    m('em-breve', '2026-11-10', '2026-11-30', '2027-01-10', '2027-02-10'),
  ];

  it('separa as encerradas, da mais recente para a mais antiga', () => {
    const { encerradas } = listagemMentorias(lista, hoje);
    expect(encerradas.map((e) => e.mentoria.id)).toEqual(['encerrada-recente', 'encerrada-antiga']);
    expect(encerradas.every((e) => e.status === 'encerrada')).toBe(true);
  });

  it('as ativas seguem a ordem da home, sem limite', () => {
    const { ativas } = listagemMentorias(lista, hoje);
    expect(ativas.map((a) => a.mentoria.id)).toEqual(['aberta', 'em-breve']);
  });

  it('lista vazia', () => {
    expect(listagemMentorias([], hoje)).toEqual({ ativas: [], encerradas: [] });
  });
});

describe('caminhoMentoria', () => {
  it('termina com barra, igual à canônica', () => {
    expect(caminhoMentoria('m26-01')).toBe('/mentorias/m26-01/');
  });
});

describe('slugParceiro', () => {
  it('sem acentos, minúsculas e hífens', () => {
    expect(slugParceiro('  Qlik Brasil ')).toBe('qlik-brasil');
    expect(slugParceiro('Ação & Código S.A.')).toBe('acao-codigo-s-a');
  });
});

describe('opcoesParceria', () => {
  it('sem parceria nenhuma, não há filtro', () => {
    expect(opcoesParceria([undefined, undefined])).toEqual([]);
  });

  it('todas com o mesmo parceiro, não há filtro', () => {
    expect(opcoesParceria(['Qlik', 'Qlik'])).toEqual([]);
  });

  it('um parceiro e mentorias sem parceria: só a opção do parceiro', () => {
    expect(opcoesParceria(['Qlik', undefined])).toEqual([{ valor: 'qlik', rotulo: 'Em parceria com Qlik' }]);
  });

  it('vários parceiros: "qualquer" e um por parceiro, em ordem alfabética, sem repetir', () => {
    expect(opcoesParceria(['Qlik', 'AWS', 'Qlik'])).toEqual([
      { valor: 'qualquer', rotulo: 'Qualquer parceria' },
      { valor: 'aws', rotulo: 'Em parceria com AWS' },
      { valor: 'qlik', rotulo: 'Em parceria com Qlik' },
    ]);
  });
});

describe('periodoCurto', () => {
  it('mesmo mês', () => expect(periodoCurto('2026-03-02', '2026-03-28')).toBe('mar 2026'));
  it('meses diferentes no mesmo ano', () => expect(periodoCurto('2026-03-20', '2026-04-30')).toBe('mar – abr 2026'));
  it('virada de ano', () => expect(periodoCurto('2026-12-10', '2027-02-05')).toBe('dez 2026 – fev 2027'));
});

const res = (r: Partial<{ inscritos: number; avaliacao: { media: number; respostas: number } }>) => ({
  resultado: { depoimentos: [], ...r },
});

describe('avaliacaoPublicavel', () => {
  it('só com 5 respostas ou mais', () => {
    expect(avaliacaoPublicavel(res({ avaliacao: { media: 5, respostas: 4 } }).resultado)).toBeUndefined();
    expect(avaliacaoPublicavel(res({ avaliacao: { media: 4.2, respostas: 5 } }).resultado)).toEqual({ media: 4.2, respostas: 5 });
    expect(avaliacaoPublicavel(undefined)).toBeUndefined();
  });
});

describe('agruparPorAno', () => {
  it('ano do início, do mais recente para o mais antigo, sem mudar a ordem dentro do ano', () => {
    const lista = [
      m('virada', '2026-11-01', '2026-11-10', '2026-12-10', '2027-02-10'),
      m('b', '2027-01-01', '2027-01-10', '2027-01-20', '2027-02-01'),
      m('c', '2026-03-01', '2026-03-10', '2026-04-01', '2026-04-20'),
    ];
    expect(agruparPorAno(lista).map((a) => [a.ano, a.mentorias.map((x) => x.id)])).toEqual([
      ['2027', ['b']],
      ['2026', ['virada', 'c']],
    ]);
  });

  it('lista vazia', () => expect(agruparPorAno([])).toEqual([]));
});

describe('formatação de números', () => {
  it('inteiros e notas no padrão brasileiro', () => {
    expect(formatarInteiro(1200)).toBe('1.200');
    expect(formatarNota(4.7)).toBe('4,7');
    expect(formatarNota(5)).toBe('5,0');
  });
});

describe('mentoriasDoMentor', () => {
  const entrada = (id: string, inicio: string, fim: string, ...mentores: string[]) => ({
    id,
    data: {
      inscricoes: { abertura: '2026-01-01', fechamento: '2026-01-10' },
      realizacao: { inicio, fim },
      mentores: mentores.map((m) => ({ id: m })),
    },
  });
  const todas = [
    entrada('antiga', '2026-02-01', '2026-02-28', 'ana'),
    entrada('outra', '2026-02-01', '2026-03-10', 'bia'),
    entrada('recente', '2026-04-01', '2026-04-30', 'bia', 'ana'),
    entrada('atual', '2026-06-01', '2026-06-30', 'ana'),
  ];

  it('só as do mentor: atuais primeiro, depois da mais recente para a mais antiga', () => {
    const lista = mentoriasDoMentor('ana', todas, '2026-06-15');
    expect(lista.map((m) => [m.entrada.id, m.status])).toEqual([
      ['atual', 'em-andamento'],
      ['recente', 'encerrada'],
      ['antiga', 'encerrada'],
    ]);
  });

  it('mentor sem mentorias: lista vazia', () => {
    expect(mentoriasDoMentor('caio', todas, '2026-06-15')).toEqual([]);
  });
});

describe('mentoria "Em breve", sem datas (D-43)', () => {
  const hojeFixo = '2026-12-27';
  const vazia = { codigo: 'M27-01', emBreve: true, inscricoes: { abertura: SEM_DATA, fechamento: SEM_DATA }, realizacao: { inicio: SEM_DATA, fim: SEM_DATA } };
  const marcada = { ...vazia, codigo: 'M27-02', inscricoes: { abertura: '2027-02-01', fechamento: '2027-02-10' } };

  it('textos sem data: ano do código e "em breve"', () => {
    expect(textoInscricoes(vazia, 'em-breve', hojeFixo)).toBe('Inscrições em breve');
    expect(textoInscricoesComAno(vazia, 'em-breve', hojeFixo)).toBe('Inscrições em breve · 2027');
    expect(textoRealizacao(vazia, hojeFixo)).toBe('2027, em breve');
    expect(periodoCurto(SEM_DATA, SEM_DATA)).toBe('');
  });

  it('vai para o fim da vitrine e continua "Em breve" mesmo com as datas já passadas', () => {
    expect(vitrineHome([vazia, marcada], '2027-02-05').map((m) => [m.mentoria.codigo, m.status])).toEqual([
      ['M27-02', 'em-breve'],
      ['M27-01', 'em-breve'],
    ]);
  });
});
