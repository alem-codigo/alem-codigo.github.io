/** Instituição dos professores do programa, como é escrita no campo "Empresa" do cadastro. */
const INSTITUICAO = 'unicesumar';

/**
 * Mentor externo: convidado que não é da UniCesumar (profissional de empresa parceira ou
 * independente, sem empresa no cadastro). O cargo e as redes dele aparecem em azul.
 */
export function mentorExterno(m: { tipo: 'fixo' | 'convidado'; empresa?: string }): boolean {
  return m.tipo === 'convidado' && !m.empresa?.toLowerCase().includes(INSTITUICAO);
}
