/**
 * Geometria do quebra-cabeça da página /eixos. Funções puras (testadas com Vitest).
 *
 * Um arranjo é uma lista de peças retangulares e de encaixes. Cada encaixe é declarado uma vez, na
 * peça de onde a aba sai; o furo da vizinha é deduzido dele, então as duas sempre coincidem. As
 * medidas são unidades abstratas: a página as converte em porcentagens e o desenho escala inteiro.
 */

export type Lado = 'topo' | 'direita' | 'base' | 'esquerda';

export interface Retangulo {
  x: number;
  y: number;
  largura: number;
  altura: number;
}

/** Aba redonda que sai da peça `de` pelo `lado` e entra na peça `para`. */
export interface Encaixe {
  de: number;
  para: number;
  lado: Lado;
  /** Centro da aba no eixo do lado: x nos lados horizontais, y nos verticais (no arranjo). */
  posicao: number;
}

export interface Arranjo {
  largura: number;
  altura: number;
  /** Raio das abas. */
  raio: number;
  pecas: Retangulo[];
  encaixes: Encaixe[];
}

const OPOSTO: Record<Lado, Lado> = { topo: 'base', base: 'topo', esquerda: 'direita', direita: 'esquerda' };

/** Proporções da aba em relação ao raio: meia largura do pescoço, altura dele e curva da base. */
const PESCOCO = 0.55;
const ALTURA_PESCOCO = 0.215;
const CURVA = 0.35;
/** Quanto a aba avança além da borda, em raios (com folga para o traço). */
export const ALCANCE_ABA = 2.15;

const n = (v: number) => String(Math.round(v * 10) / 10);

/** Trecho da aba centrada em (cx, cy); (ex, ey) é o sentido do traçado e (nx, ny), para onde ela sai. */
function aba(cx: number, cy: number, ex: number, ey: number, nx: number, ny: number, raio: number, paraFora: boolean): string {
  const s = paraFora ? 1 : -1;
  const p = (u: number, v: number) => `${n(cx + u * ex + v * s * nx)} ${n(cy + u * ey + v * s * ny)}`;
  const w = PESCOCO * raio;
  const h = ALTURA_PESCOCO * raio;
  const q = CURVA * raio;
  return [
    `L${p(-w - q, 0)}`,
    `Q${p(-w, 0)} ${p(-w, h)}`,
    `A${n(raio)} ${n(raio)} 0 1 ${paraFora ? 1 : 0} ${p(w, h)}`,
    `Q${p(w, 0)} ${p(w + q, 0)}`,
  ].join('');
}

/** Caminho SVG da peça `i`, no sentido horário, com a origem deslocada para (ox, oy). */
export function caminhoDaPeca(a: Arranjo, i: number, ox = 0, oy = 0): string {
  const { x, y, largura, altura } = a.pecas[i]!;
  const x0 = x - ox;
  const y0 = y - oy;
  const x1 = x0 + largura;
  const y1 = y0 + altura;
  const abas = a.encaixes.flatMap((e) => {
    if (e.de === i) return [{ lado: e.lado, posicao: e.posicao, fora: true }];
    if (e.para === i) return [{ lado: OPOSTO[e.lado], posicao: e.posicao, fora: false }];
    return [];
  });

  const trecho = (lado: Lado): string => {
    const crescente = lado === 'topo' || lado === 'direita';
    return abas
      .filter((b) => b.lado === lado)
      .sort((p, q) => (crescente ? p.posicao - q.posicao : q.posicao - p.posicao))
      .map((b) => {
        const px = b.posicao - ox;
        const py = b.posicao - oy;
        if (lado === 'topo') return aba(px, y0, 1, 0, 0, -1, a.raio, b.fora);
        if (lado === 'direita') return aba(x1, py, 0, 1, 1, 0, a.raio, b.fora);
        if (lado === 'base') return aba(px, y1, -1, 0, 0, 1, a.raio, b.fora);
        return aba(x0, py, 0, -1, -1, 0, a.raio, b.fora);
      })
      .join('');
  };

  return [
    `M${n(x0)} ${n(y0)}`,
    trecho('topo'),
    `L${n(x1)} ${n(y0)}`,
    trecho('direita'),
    `L${n(x1)} ${n(y1)}`,
    trecho('base'),
    `L${n(x0)} ${n(y1)}`,
    trecho('esquerda'),
    'Z',
  ].join('');
}

/** Caixa da peça com folga para as abas que saem dela. */
export function caixaDaPeca(a: Arranjo, i: number): Retangulo {
  const m = a.raio * ALCANCE_ABA;
  const { x, y, largura, altura } = a.pecas[i]!;
  return { x: x - m, y: y - m, largura: largura + 2 * m, altura: altura + 2 * m };
}

/**
 * Arranjo em grade, com peças iguais. As abas alternam a direção em xadrez e ficam no terço de
 * cima (lados verticais) ou fora do centro (horizontais), longe do texto, que fica embaixo. A última
 * peça (a "você") só tem furos: todas as vizinhas se encaixam nela.
 */
export function arranjoEmGrade(total: number, colunas: number, largura: number, altura: number, raio: number): Arranjo {
  const pecas = Array.from({ length: total }, (_, i) => ({
    x: (i % colunas) * largura,
    y: Math.floor(i / colunas) * altura,
    largura,
    altura,
  }));
  const ultima = total - 1;
  const encaixes: Encaixe[] = [];
  pecas.forEach((p, i) => {
    const par = (Math.floor(i / colunas) + (i % colunas)) % 2 === 0;
    const direita = i + 1;
    if ((i % colunas) + 1 < colunas && direita < total) {
      const posicao = p.y + altura * 0.32;
      encaixes.push(
        par || direita === ultima
          ? { de: i, para: direita, lado: 'direita', posicao }
          : { de: direita, para: i, lado: 'esquerda', posicao },
      );
    }
    const baixo = i + colunas;
    if (baixo < total) {
      const posicao = p.x + largura * (par ? 0.3 : 0.7);
      encaixes.push({ de: i, para: baixo, lado: 'base', posicao });
    }
  });
  return { largura: colunas * largura, altura: Math.ceil(total / colunas) * altura, raio, pecas, encaixes };
}

/** Arranjo do computador para cinco eixos + "você": peças de larguras diferentes, em duas linhas. */
export const ARRANJO_MONTADO: Arranjo = {
  largura: 1152,
  altura: 640,
  raio: 30,
  pecas: [
    { x: 0, y: 0, largura: 480, altura: 320 },
    { x: 480, y: 0, largura: 336, altura: 320 },
    { x: 816, y: 0, largura: 336, altura: 320 },
    { x: 0, y: 320, largura: 336, altura: 320 },
    { x: 336, y: 320, largura: 336, altura: 320 },
    { x: 672, y: 320, largura: 480, altura: 320 },
  ],
  encaixes: [
    { de: 0, para: 1, lado: 'direita', posicao: 130 },
    { de: 2, para: 1, lado: 'esquerda', posicao: 130 },
    { de: 0, para: 3, lado: 'base', posicao: 168 },
    { de: 1, para: 4, lado: 'base', posicao: 576 },
    { de: 2, para: 5, lado: 'base', posicao: 984 },
    { de: 4, para: 3, lado: 'esquerda', posicao: 450 },
    { de: 4, para: 5, lado: 'direita', posicao: 490 },
  ],
};
