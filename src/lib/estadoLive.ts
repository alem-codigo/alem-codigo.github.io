/** Situação da live no instante informado. Arquivo próprio: também roda no navegador (FaixaLive). */
export type EstadoLive = 'antes' | 'ao-vivo' | 'encerrada';

export function estadoLive(horario: { inicio: string; fim: string }, agora: Date = new Date()): EstadoLive {
  const t = agora.getTime();
  if (t >= Date.parse(horario.fim)) return 'encerrada';
  return t >= Date.parse(horario.inicio) ? 'ao-vivo' : 'antes';
}
