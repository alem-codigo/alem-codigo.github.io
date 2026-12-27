/**
 * Preferências do painel de acessibilidade (Acessibilidade.astro).
 *
 * Os recursos ligados ficam em <html data-a11y="contraste links …"> e o CSS de
 * src/styles/acessibilidade.css reage a eles; o tamanho do texto é o `font-size` do <html>
 * (o site inteiro usa rem). As mesmas regras são aplicadas antes da pintura pelo script inline
 * do layout: ao mudar a chave ou o formato aqui, mude lá também.
 */

export const CHAVE_ACESSIBILIDADE = 'acessibilidade';

/** Avisa o botão de tema: com alto contraste, o tema fica escuro; sem ele, volta à escolha do visitante. */
export const EVENTO_ACESSIBILIDADE = 'acessibilidade:mudou';

/** Tamanhos do texto, em % do tamanho normal. */
export const TAMANHOS_TEXTO = [100, 112.5, 125, 137.5, 150] as const;

export const RECURSOS = [
  { id: 'contraste', rotulo: 'Alto contraste', ajuda: 'Fundo preto e texto claro' },
  { id: 'links', rotulo: 'Destacar links', ajuda: 'Sublinha e realça os links' },
  { id: 'legivel', rotulo: 'Texto mais legível', ajuda: 'Mais espaço entre letras e linhas' },
  { id: 'parado', rotulo: 'Pausar animações', ajuda: 'Para movimentos e efeitos' },
  { id: 'guia', rotulo: 'Guia de leitura', ajuda: 'Faixa que acompanha o mouse', soMouse: true },
  { id: 'cursor', rotulo: 'Cursor grande', ajuda: 'Seta do mouse maior', soMouse: true },
] as const satisfies readonly { id: string; rotulo: string; ajuda: string; soMouse?: boolean }[];

export type Recurso = (typeof RECURSOS)[number]['id'];

export interface Preferencias {
  /** Índice em TAMANHOS_TEXTO. */
  texto: number;
  ativos: Recurso[];
}

export const PADRAO: Preferencias = { texto: 0, ativos: [] };

const limitar = (n: number): number => Math.min(TAMANHOS_TEXTO.length - 1, Math.max(0, n));

/** Lê o que está salvo no navegador; qualquer coisa inválida vira o padrão. */
export function lerPreferencias(json: string | null): Preferencias {
  try {
    const v: unknown = JSON.parse(json ?? 'null');
    if (typeof v !== 'object' || v === null) return PADRAO;
    const { texto, ativos } = v as Record<string, unknown>;
    return {
      texto: Number.isInteger(texto) ? limitar(texto as number) : 0,
      ativos: Array.isArray(ativos) ? RECURSOS.map((r) => r.id).filter((id) => ativos.includes(id)) : [],
    };
  } catch {
    return PADRAO;
  }
}

export function alternarRecurso(p: Preferencias, id: Recurso): Preferencias {
  const ativos = p.ativos.includes(id) ? p.ativos.filter((a) => a !== id) : [...p.ativos, id];
  return { ...p, ativos };
}

/** `passo` 0 volta ao tamanho normal; +1 e -1 mudam um nível. */
export function mudarTexto(p: Preferencias, passo: number): Preferencias {
  return { ...p, texto: passo === 0 ? 0 : limitar(p.texto + passo) };
}

export const ehPadrao = (p: Preferencias): boolean => p.texto === 0 && p.ativos.length === 0;

/** O visitante pediu menos movimento, no sistema ou no painel. */
export function movimentoReduzido(): boolean {
  return (
    matchMedia('(prefers-reduced-motion: reduce)').matches ||
    (document.documentElement.dataset.a11y ?? '').split(' ').includes('parado')
  );
}
