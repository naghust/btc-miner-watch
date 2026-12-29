import type { PoolId } from './types';

/**
 * Fatia minima do que foi pago por um dia para a pool contar como tendo
 * recebido a fazenda nele. Abaixo disso e sobra da pool anterior: depois da
 * troca ela ainda credita, com a data do dia seguinte, a parte das ultimas
 * shares (centenas de sats contra um dia inteiro), sem hashrate nenhum.
 */
export const FATIA_MINIMA_DIA = 0.01;

/** Pools que de fato tiveram a fazenda em cada dia pago. */
export function poolsPresentes(ganhos: { pool: PoolId; dia: string; total: number }[]): Map<string, Set<PoolId>> {
  const totalDia = new Map<string, number>();
  for (const g of ganhos) totalDia.set(g.dia, (totalDia.get(g.dia) ?? 0) + g.total);
  const out = new Map<string, Set<PoolId>>();
  for (const g of ganhos) {
    const total = totalDia.get(g.dia) ?? 0;
    if (total <= 0 || g.total / total < FATIA_MINIMA_DIA) continue;
    const s = out.get(g.dia) ?? new Set<PoolId>();
    s.add(g.pool);
    out.set(g.dia, s);
  }
  return out;
}
