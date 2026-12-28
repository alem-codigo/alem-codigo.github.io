import { describe, expect, it } from 'vitest';
import css from '../styles/acessibilidade.css?raw';
import layout from '../layouts/Base.astro?raw';
import {
  alternarRecurso,
  CHAVE_ACESSIBILIDADE,
  ehPadrao,
  lerPreferencias,
  mudarTexto,
  PADRAO,
  RECURSOS,
  TAMANHOS_TEXTO,
} from './acessibilidade';
import { contraste } from './contraste';

describe('lerPreferencias', () => {
  it('volta ao padrão sem nada salvo ou com conteúdo inválido', () => {
    for (const v of [null, '', '{', 'null', '3', '"x"', '[]', '{"texto":"a","ativos":"links"}']) {
      expect(lerPreferencias(v)).toEqual(PADRAO);
    }
  });

  it('limita o tamanho e descarta recursos desconhecidos ou repetidos', () => {
    expect(lerPreferencias('{"texto":99,"ativos":["links","x","links","contraste"]}')).toEqual({
      texto: TAMANHOS_TEXTO.length - 1,
      ativos: ['contraste', 'links'],
    });
    expect(lerPreferencias('{"texto":-2}').texto).toBe(0);
  });
});

describe('mudanças', () => {
  it('liga e desliga um recurso', () => {
    const ligado = alternarRecurso(PADRAO, 'guia');
    expect(ligado.ativos).toEqual(['guia']);
    expect(ehPadrao(ligado)).toBe(false);
    expect(ehPadrao(alternarRecurso(ligado, 'guia'))).toBe(true);
  });

  it('aumenta até o limite e volta ao normal', () => {
    let p = PADRAO;
    for (let i = 0; i < 10; i++) p = mudarTexto(p, 1);
    expect(TAMANHOS_TEXTO[p.texto]).toBe(150);
    expect(mudarTexto(p, 0).texto).toBe(0);
    expect(mudarTexto(PADRAO, -1).texto).toBe(0);
  });
});

it('o script inline do layout usa a mesma chave e os mesmos tamanhos', () => {
  expect(layout).toContain(`localStorage.getItem('${CHAVE_ACESSIBILIDADE}')`);
  expect(layout).toContain(`[${TAMANHOS_TEXTO.join(', ')}]`);
});

it('todo recurso tem regra no CSS', () => {
  for (const { id } of RECURSOS) expect(css).toContain(`[data-a11y~='${id}']`);
});

describe('alto contraste: WCAG AAA (7:1)', () => {
  const cores = Object.fromEntries(
    [...css.matchAll(/(--[\w-]+):\s*(#[0-9a-f]{6});/g)].map(([, nome, valor]) => [nome, valor]),
  );
  const pares = [
    ['--cor-texto', '--cor-fundo'],
    ['--cor-texto-suave', '--cor-fundo'],
    ['--cor-link', '--cor-fundo'],
    ['--botao-texto', '--botao-fundo'],
    ['--botao-texto', '--botao-fundo-2'],
    ['--icone-cor', '--icone-fundo'],
    ['--selo-texto', '--selo-fundo'],
    ['--mentor-destaque', '--cor-fundo'],
    ['--mentor-externo', '--cor-fundo'],
    ...['padrao', 'violeta', 'grafite'].flatMap((v) => [
      [`--card-${v}-texto`, `--card-${v}-fundo`],
      [`--card-${v}-texto-suave`, `--card-${v}-fundo`],
      [`--card-${v}-link`, `--card-${v}-fundo`],
      [`--card-${v}-texto`, `--card-${v}-rodape`],
    ]),
  ] as [string, string][];

  it.each(pares)('%s sobre %s', (texto, fundo) => {
    expect(contraste(cores[texto]!, cores[fundo]!)).toBeGreaterThanOrEqual(7);
  });
});
