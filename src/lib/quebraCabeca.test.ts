import { describe, expect, it } from 'vitest';
import {
  ALCANCE_ABA,
  ARRANJO_MONTADO,
  arranjoEmGrade,
  caixaDaPeca,
  caminhoDaPeca,
  type Arranjo,
} from './quebraCabeca';

const arranjos: [string, Arranjo][] = [
  ['montado', ARRANJO_MONTADO],
  ['3 colunas, 7 peças', arranjoEmGrade(7, 3, 384, 320, 30)],
  ['2 colunas, 6 peças', arranjoEmGrade(6, 2, 352, 280, 26)],
  ['1 coluna, 6 peças', arranjoEmGrade(6, 1, 358, 262, 26)],
];

describe.each(arranjos)('arranjo %s', (_, a) => {
  it('as peças cabem na área e não se sobrepõem', () => {
    a.pecas.forEach((p, i) => {
      expect(p.x + p.largura).toBeLessThanOrEqual(a.largura);
      expect(p.y + p.altura).toBeLessThanOrEqual(a.altura);
      for (const q of a.pecas.slice(i + 1)) {
        const separadas =
          p.x + p.largura <= q.x || q.x + q.largura <= p.x || p.y + p.altura <= q.y || q.y + q.altura <= p.y;
        expect(separadas).toBe(true);
      }
    });
  });

  it('cada encaixe fica na borda comum das duas peças, longe dos cantos', () => {
    for (const e of a.encaixes) {
      const de = a.pecas[e.de]!;
      const para = a.pecas[e.para]!;
      const horizontal = e.lado === 'topo' || e.lado === 'base';
      if (e.lado === 'direita') expect(de.x + de.largura).toBe(para.x);
      if (e.lado === 'esquerda') expect(de.x).toBe(para.x + para.largura);
      if (e.lado === 'base') expect(de.y + de.altura).toBe(para.y);
      if (e.lado === 'topo') expect(de.y).toBe(para.y + para.altura);
      for (const p of [de, para]) {
        const inicio = horizontal ? p.x : p.y;
        const fim = inicio + (horizontal ? p.largura : p.altura);
        expect(e.posicao - inicio).toBeGreaterThan(a.raio * 1.2);
        expect(fim - e.posicao).toBeGreaterThan(a.raio * 1.2);
      }
    }
  });

  it('a última peça ("você") só tem furos e toda peça tem encaixe', () => {
    const ultima = a.pecas.length - 1;
    expect(a.encaixes.some((e) => e.de === ultima)).toBe(false);
    a.pecas.forEach((_p, i) => expect(a.encaixes.some((e) => e.de === i || e.para === i)).toBe(true));
  });
});

describe('caminhoDaPeca', () => {
  const a = arranjoEmGrade(2, 2, 200, 200, 20);

  it('a aba de uma peça e o furo da vizinha usam os mesmos pontos', () => {
    const arco = (d: string) => /A20 20 0 1 (\d) ([\d.]+ [\d.]+)/.exec(d)!;
    const pontos = (d: string) => new Set(d.match(/[\d.]+ [\d.]+/g));
    const esquerda = caminhoDaPeca(a, 0);
    const direita = caminhoDaPeca(a, 1);
    expect(arco(esquerda)[1]).toBe('1');
    expect(arco(direita)[1]).toBe('0');
    expect(pontos(direita).has(arco(esquerda)[2]!)).toBe(true);
  });

  it('com folga, o vão entre as peças é constante: na borda reta e em volta da aba', () => {
    const folga = 2;
    const [esquerda, direita] = [caminhoDaPeca(a, 0, 0, 0, folga), caminhoDaPeca(a, 1, 0, 0, folga)];
    const raio = (d: string) => Number(/A([\d.]+) /.exec(d)![1]);
    expect(raio(direita) - raio(esquerda)).toBe(2 * folga);
    expect(esquerda).toContain('L198 2');
    expect(direita.startsWith('M202 2')).toBe(true);
  });

  it('desloca a origem', () => {
    expect(caminhoDaPeca(a, 1, 200, 0).startsWith('M0 0')).toBe(true);
  });
});

describe('caixaDaPeca', () => {
  it('soma a folga das abas dos quatro lados', () => {
    const m = 30 * ALCANCE_ABA;
    expect(caixaDaPeca(ARRANJO_MONTADO, 0)).toEqual({ x: -m, y: -m, largura: 480 + 2 * m, altura: 320 + 2 * m });
  });
});
