import { ganhosDaPool, revenueSharePayments, totalPagoDaPool } from './db';
import type { PoolAccount, PoolProfitSummary } from './pools/types';
import { costPolicyAt } from './revenueShare';

export function corteDaParticipacao(settings: Parameters<typeof costPolicyAt>[0], hoje: string): string | null {
  if (settings.costModel === 'revenueShare') return '1970-01-01';
  const datas = [
    ...(settings.costPeriods ?? []).filter((p) => p.mode === 'revenueShare')
      .map((p) => p.from.length === 7 ? `${p.from}-01` : p.from),
    ...revenueSharePayments().map((p) => p.date),
  ];
  return datas.filter((date) => date <= hoje).sort()[0] ?? null;
}

export function receitaDaPool(
  pool: string,
  resumo: PoolProfitSummary | null,
  conta: Pick<PoolAccount, 'balanceBtc'> | null,
  corte: string | null,
) {
  if (!resumo && !conta) return null;
  const informado = resumo?.total ?? 0;
  const base = corte
    ? totalPagoDaPool(pool, Date.parse(`${corte}T00:00:00+08:00`)) -
      ganhosDaPool(pool).filter((d) => d.date < corte).reduce((s, d) => s + d.total, 0)
    : conta ? totalPagoDaPool(pool) + conta.balanceBtc - informado : 0;
  const antesDoHistorico = Math.max(0, base);
  return { total: informado + antesDoHistorico, antesDoHistorico };
}
