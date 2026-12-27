/**
 * VLibras (tradutor para Libras do Governo Federal, vlibras.gov.br), carregado sob demanda.
 *
 * O widget cria um botão flutuante próprio; ele fica escondido porque o acesso é pelo painel de
 * acessibilidade. A janela do avatar é outro elemento e aparece normalmente.
 */
const RAIZ = 'https://vlibras.gov.br/app';
const TENTATIVAS = 40;
const INTERVALO_MS = 150;

interface JanelaVLibras extends Window {
  VLibras?: { Widget: new (raiz: string) => unknown };
  VLibrasWidget?: { open?: () => void };
}

let carga: Promise<void> | null = null;

function carregar(): Promise<void> {
  carga ??= new Promise<void>((resolve, reject) => {
    // Marcação exigida pelas versões anteriores do widget (a atual a ignora).
    if (!document.querySelector('[vw]')) {
      const vw = document.createElement('div');
      vw.setAttribute('vw', '');
      vw.className = 'enabled';
      vw.innerHTML =
        '<div vw-access-button class="active"></div><div vw-plugin-wrapper><div class="vw-plugin-top-wrapper"></div></div>';
      document.body.append(vw);
    }
    const css = document.createElement('style');
    css.textContent = '#vlibras-access-wrapper{display:none!important}';
    const script = document.createElement('script');
    script.src = `${RAIZ}/vlibras-plugin.js`;
    script.async = true;
    const falhar = (motivo: string): void => {
      script.remove();
      css.remove();
      carga = null; // permite tentar de novo
      reject(new Error(motivo));
    };
    script.onerror = () => falhar('VLibras não carregou');
    script.onload = () => {
      const { VLibras } = window as JanelaVLibras;
      if (!VLibras) return falhar('VLibras indisponível');
      try {
        new VLibras.Widget(RAIZ);
        resolve();
      } catch {
        falhar('VLibras não iniciou');
      }
    };
    document.head.append(css, script);
  });
  return carga;
}

/** Abre a janela do tradutor; rejeita se o serviço não responder. */
export async function abrirVLibras(): Promise<void> {
  await carregar();
  for (let i = 0; i < TENTATIVAS; i++) {
    const widget = (window as JanelaVLibras).VLibrasWidget;
    if (typeof widget?.open === 'function') {
      widget.open();
      return;
    }
    await new Promise((r) => setTimeout(r, INTERVALO_MS));
  }
  throw new Error('VLibras não abriu');
}
