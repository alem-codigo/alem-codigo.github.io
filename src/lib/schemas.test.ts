import { describe, expect, it } from 'vitest';
import { z } from 'astro/zod';
import {
  codigoMentoria,
  codigosDuplicados,
  semValoresAlemDeMarcacoes,
  conteudoEixo,
  cronograma,
  dataCalendario,
  detalhesMentor,
  idSemNumero,
  idDeReferencia,
  idDoLinkDaTurma,
  idTurmaClassroom,
  opcional,
  resultadoTurma,
  slugDoCodigo,
  urlHttps,
  validarCodigo,
  validarCronograma,
  validarObrigatorios,
  texto,
  listaOuVazia,
} from './schemas';
import { SEM_DATA } from './datas';

const cronogramaValidado = cronograma.superRefine(validarCronograma);

const valido = {
  inscricoes: { abertura: '2026-10-01', fechamento: '2026-10-10' },
  realizacao: { inicio: '2026-10-20', fim: '2026-11-30' },
};

describe('dataCalendario', () => {
  it('aceita string YYYY-MM-DD', () => {
    expect(dataCalendario.parse('2026-04-06')).toBe('2026-04-06');
  });

  it('normaliza o Date gerado pelo YAML sem deslocar o dia', () => {
    expect(dataCalendario.parse(new Date('2026-04-06T00:00:00Z'))).toBe('2026-04-06');
  });

  it.each(['2026-02-30', '06/04/2026', '', 20260406])('rejeita %s', (v) => {
    expect(dataCalendario.safeParse(v).success).toBe(false);
  });
});

describe('cronograma', () => {
  it('aceita datas em ordem, inclusive iguais', () => {
    expect(cronogramaValidado.safeParse(valido).success).toBe(true);
    const iguais = {
      inscricoes: { abertura: '2026-10-01', fechamento: '2026-10-01' },
      realizacao: { inicio: '2026-10-01', fim: '2026-10-01' },
    };
    expect(cronogramaValidado.safeParse(iguais).success).toBe(true);
  });

  it.each([
    ['fechamento antes da abertura', { ...valido, inscricoes: { abertura: '2026-10-10', fechamento: '2026-10-01' } }, 'inscricoes.fechamento'],
    ['início antes do fechamento', { ...valido, realizacao: { inicio: '2026-10-05', fim: '2026-11-30' } }, 'realizacao.inicio'],
    ['fim antes do início', { ...valido, realizacao: { inicio: '2026-10-20', fim: '2026-10-19' } }, 'realizacao.fim'],
  ])('rejeita %s apontando o campo', (_, dados, campo) => {
    const r = cronogramaValidado.safeParse(dados);
    expect(r.success).toBe(false);
    expect(r.error?.issues.map((i) => i.path.join('.'))).toContain(campo);
  });
});

describe('codigoMentoria e slugDoCodigo', () => {
  it.each(['M26-01', 'M27-12', 'M26-99'])('aceita %s', (c) => {
    expect(codigoMentoria.safeParse(c).success).toBe(true);
  });

  it.each(['m26-01', 'M26-1', 'M2026-01', 'M26-00', 'M26.01', 'M1.26A', 'M26-001'])('rejeita %s', (c) => {
    expect(codigoMentoria.safeParse(c).success).toBe(false);
  });

  it('gera o slug da URL', () => {
    expect(slugDoCodigo('M26-01')).toBe('m26-01');
  });
});

describe('validarCodigo', () => {
  const comCodigo = (codigo: string, inicio: string) =>
    z.object({ codigo: z.string(), realizacao: z.object({ inicio: z.string() }) }).superRefine(validarCodigo).safeParse({
      codigo,
      realizacao: { inicio },
    });

  it('aceita o ano do início da realização', () => {
    expect(comCodigo('M27-01', '2027-02-01').success).toBe(true);
  });

  it('rejeita ano diferente do início (ex.: inscrições em 2026, início em 2027)', () => {
    const r = comCodigo('M26-03', '2027-02-01');
    expect(r.success).toBe(false);
    expect(r.error?.issues[0]?.path).toEqual(['codigo']);
    expect(r.error?.issues[0]?.message).toContain('M27-');
  });
});

describe('opcional e urlHttps', () => {
  const campo = opcional(urlHttps);

  it('trata "" e null do painel como ausente', () => {
    expect(campo.parse('')).toBeUndefined();
    expect(campo.parse(null)).toBeUndefined();
  });

  it('exige https', () => {
    expect(campo.safeParse('http://exemplo.com').success).toBe(false);
    expect(campo.parse('https://exemplo.com')).toBe('https://exemplo.com');
  });
});

describe('idDeReferencia', () => {
  it.each([
    ['fulano.yaml', 'fulano'],
    ['fulano.yml', 'fulano'],
    ['src/content/mentores/fulano.yaml', 'fulano'],
    ['fulano', 'fulano'],
    [' conteudo-pratico.yaml ', 'conteudo-pratico'],
  ])('reduz "%s" ao id "%s"', (valor, id) => {
    expect(idDeReferencia(valor)).toBe(id);
  });

  it('não mexe em valores que não são texto', () => {
    expect(idDeReferencia(undefined)).toBeUndefined();
    expect(idDeReferencia(null)).toBeNull();
  });
});

describe('detalhesMentor', () => {
  const schema = z.object(detalhesMentor);

  it('trata campos ausentes ou nulos como listas vazias', () => {
    expect(schema.parse({ temas: null })).toEqual({ temas: [], projetos: [], hobbies: [] });
  });

  it('descarta itens vazios do painel e aceita projeto sem link', () => {
    const r = schema.parse({
      temas: ['UX', ''],
      projetos: [{ nome: 'Projeto A', url: '' }, { nome: '', url: '' }],
      hobbies: [''],
    });
    expect(r).toEqual({ temas: ['UX'], projetos: [{ nome: 'Projeto A' }], hobbies: [] });
  });

  it('rejeita projeto com link e sem nome, ou com link que não é https', () => {
    expect(schema.safeParse({ projetos: [{ nome: '', url: 'https://exemplo.com' }] }).success).toBe(false);
    expect(schema.safeParse({ projetos: [{ nome: 'A', url: 'javascript:alert(1)' }] }).success).toBe(false);
  });
});

describe('codigosDuplicados', () => {
  const md = (codigo: string) => `---\ncodigo: ${codigo}\ntitulo: X\n---\nCorpo.\n`;

  it('aponta o código repetido e os arquivos', () => {
    expect(
      codigosDuplicados({
        '../content/mentorias/m26-01.md': md('M26-01'),
        '../content/mentorias/outra.md': md('"M26-01"'),
        '../content/mentorias/m26-02.md': md('M26-02'),
      }),
    ).toEqual([{ codigo: 'M26-01', arquivos: ['m26-01.md', 'outra.md'] }]);
  });

  it('não acusa nada sem repetição ou sem código', () => {
    expect(codigosDuplicados({ 'a.md': md('M26-01'), 'b.md': md('M26-02'), 'c.md': 'sem frontmatter' })).toEqual([]);
  });
});

describe('resultadoTurma', () => {
  const ok = (v: unknown) => resultadoTurma.safeParse(v);

  it('vazio ou grupos vazios do painel viram ausente', () => {
    expect(ok(undefined).data).toBeUndefined();
    expect(ok({}).data).toBeUndefined();
    expect(ok({ avaliacao: { media: null, respostas: null }, depoimentos: [] }).data).toBeUndefined();
  });

  it('aceita o resultado completo', () => {
    const r = ok({
      inscritos: 120,
      concluintes: 80,
      avaliacao: { media: 4.7, respostas: 32 },
      depoimentos: [{ texto: 'Mudou meu portfólio.', autor: 'Ana S., ADS', autorizado: true }],
    });
    expect(r.success).toBe(true);
    expect(r.data?.depoimentos).toHaveLength(1);
  });

  it('depoimento sem autorização quebra o build', () => {
    const r = ok({ depoimentos: [{ texto: 'Ótimo', autor: 'Ana', autorizado: false }] });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0]?.message).toMatch(/autorização/);
    expect(ok({ depoimentos: [{ texto: 'Ótimo', autor: 'Ana' }] }).success).toBe(false);
  });

  it('confere as contagens', () => {
    expect(ok({ inscritos: 10, concluintes: 11 }).success).toBe(false);
    expect(ok({ inscritos: 10, avaliacao: { media: 4, respostas: 12 } }).success).toBe(false);
    expect(ok({ inscritos: -1 }).success).toBe(false);
    expect(ok({ inscritos: 10.5 }).success).toBe(false);
    expect(ok({ avaliacao: { media: 5.2, respostas: 3 } }).success).toBe(false);
  });

  it('avaliação pela metade é erro (média sem respostas)', () => {
    expect(ok({ avaliacao: { media: 4.5 } }).success).toBe(false);
  });

  it('depoimento acima de 280 caracteres', () => {
    expect(ok({ depoimentos: [{ texto: 'a'.repeat(281), autor: 'Ana', autorizado: true }] }).success).toBe(false);
  });
});

describe('ID da turma do Classroom', () => {
  it('extrai o ID do link da turma (com ou sem /u/0/ e parâmetros)', () => {
    expect(idDoLinkDaTurma('https://classroom.google.com/c/Nzk3MjQ3MTM2OTYz')).toBe('797247136963');
    expect(idDoLinkDaTurma('https://classroom.google.com/u/0/c/Nzk3MjQ3MTM2OTYz?cjc=abc')).toBe('797247136963');
    expect(idDoLinkDaTurma('Nzk3MjQ3MTM2OTYz')).toBe('797247136963');
  });

  it('rejeita o que não vira número (ex.: código de convite)', () => {
    expect(idDoLinkDaTurma('abc12x')).toBeNull();
    expect(idTurmaClassroom.safeParse('abc12x').success).toBe(false);
  });

  it('o schema aceita o número ou o link e sempre guarda o número', () => {
    expect(idTurmaClassroom.parse(' 797247136963 ')).toBe('797247136963');
    expect(idTurmaClassroom.parse('https://classroom.google.com/c/Nzk3MjQ3MTM2OTYz')).toBe('797247136963');
  });
});

describe('idSemNumero', () => {
  it('tira o número da frente do arquivo do eixo', () => {
    expect(idSemNumero('3-conteudo-pratico.yaml')).toBe('conteudo-pratico');
    expect(idSemNumero('src/content/eixos/1-curriculo-e-trabalhabilidade.yaml')).toBe('curriculo-e-trabalhabilidade');
  });

  it('aceita o id puro ou o arquivo antigo, sem número', () => {
    expect(idSemNumero('conteudo-pratico')).toBe('conteudo-pratico');
    expect(idSemNumero('carreira-em-ti.yaml')).toBe('carreira-em-ti');
  });
});

describe('conteúdo do eixo (página /eixos/[slug]/)', () => {
  const eixo = z.object(conteudoEixo);

  it('tudo vazio, como o painel grava num eixo novo, vira seções ausentes', () => {
    const r = eixo.parse({
      objetivo: '',
      apresentacao: { introducao: '', itens: [], fechamento: '' },
      competencias: [{ titulo: '', itens: [''] }],
      cenario: null,
      aprendizagem: { itens: [''], fechamento: '' },
      publico: { grupos: [], observacao: '' },
      perfil: [''],
    });
    expect(r).toEqual({ competencias: [], perfil: [] });
  });

  it('descarta itens vazios das listas', () => {
    const r = eixo.parse({
      cenario: { introducao: 'Imagine…', itens: ['A', '', 'B'] },
      perfil: ['X', ''],
    });
    expect(r.cenario).toEqual({ introducao: 'Imagine…', itens: ['A', 'B'] });
    expect(r.perfil).toEqual(['X']);
  });

  it('grupo de competências com título e sem itens é erro', () => {
    expect(() => eixo.parse({ competencias: [{ titulo: 'Técnicas', itens: [] }] })).toThrow(/ao menos um item/);
  });

  it('texto com lista precisa de introdução ou itens', () => {
    expect(() => eixo.parse({ apresentacao: { fechamento: 'Só o fechamento' } })).toThrow(/introdução ou ao menos um item/);
  });

  it('público-alvo com observação precisa de ao menos um grupo', () => {
    expect(() => eixo.parse({ publico: { grupos: [], observacao: 'Transversal' } })).toThrow(/ao menos um grupo/);
  });
});

describe('semValoresAlemDeMarcacoes', () => {
  it('trata grupo só com caixas desmarcadas e campos vazios como ausente', () => {
    expect(semValoresAlemDeMarcacoes({ nome: '', logo: null, exibirEmParcerias: false })).toBe(true);
    expect(semValoresAlemDeMarcacoes(undefined)).toBe(true);
  });

  it('considera preenchido com algum texto ou caixa marcada', () => {
    expect(semValoresAlemDeMarcacoes({ nome: 'TCS', exibirEmParcerias: false })).toBe(false);
    expect(semValoresAlemDeMarcacoes({ nome: '', exibirEmParcerias: true })).toBe(false);
  });
});

describe('mentoria "Em breve" (D-43)', () => {
  const campos = cronograma
    .extend({
      resumo: opcional(texto),
      cursos: listaOuVazia(texto),
      eixos: listaOuVazia(texto),
      mentores: listaOuVazia(texto),
      formUrl: opcional(texto),
    })
    .superRefine(validarObrigatorios)
    .superRefine(validarCronograma);

  it('marcada, aceita só o resto vazio, como o painel grava', () => {
    const r = campos.safeParse({ emBreve: true, resumo: '', inscricoes: { abertura: '' }, cursos: null });
    expect(r.data).toMatchObject({ emBreve: true, realizacao: { inicio: SEM_DATA, fim: SEM_DATA }, cursos: [], eixos: [] });
  });

  it('desmarcada, acusa cada campo que falta', () => {
    const r = campos.safeParse({ resumo: 'x', inscricoes: { abertura: '2027-01-01', fechamento: '2027-01-02' } });
    expect(r.error?.issues.map((i) => i.path.join('.'))).toEqual([
      'realizacao.inicio', 'realizacao.fim', 'cursos', 'eixos', 'mentores', 'formUrl',
    ]);
    expect(r.error?.issues[0]?.message).toContain('ou marque "Em breve"');
  });

  it('marcada, ainda confere a ordem das datas preenchidas', () => {
    const datas = { abertura: '2027-03-01', fechamento: '2027-02-01' };
    expect(campos.safeParse({ emBreve: true, inscricoes: datas }).success).toBe(false);
  });
});
