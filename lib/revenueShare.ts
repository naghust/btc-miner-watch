/** Limita percentuais vindos de configuracoes antigas ou editadas manualmente. */
export function normalizedSharePct(value: number): number {
  return Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : 50;
}

/** Parcela da receita bruta que pertence a fazenda. Preserva a unidade recebida. */
export function revenueShareCost(revenue: number, percentage: number): number {
  return Math.max(0, revenue) * (normalizedSharePct(percentage) / 100);
}

/** Valor realizado tem prioridade; sem lancamento, calcula a estimativa do dia. */
export function resolvedRevenueShareSats(revenueBtc: number, percentage: number, manualSats?: number): number {
  return manualSats === undefined
    ? revenueShareCost(revenueBtc * 1e8, percentage)
    : Math.max(0, manualSats);
}

/** Receita presente no resumo da pool, mas ainda ausente dos dias fechados. */
export function currentUnclosedProfit(summaryBtc: number, closedBtc: number): number {
  return Math.max(0, summaryBtc - closedBtc);
}

type PolicySettings = {
  costModel: 'tariff' | 'fixedUsd' | 'revenueShare';
  revenueSharePct: number;
  costPeriods?: { from: string; mode: 'tariff' | 'fixedUsd' | 'revenueShare'; revenueSharePct: number }[];
};

/** Politica vigente numa data. Aceita YYYY-MM-DD e migra periodos YYYY-MM antigos. */
export function costPolicyAt(settings: PolicySettings, date: string | number | Date = new Date()) {
  const key = typeof date === 'string'
    ? date.slice(0, 10)
    : new Date(date).toLocaleDateString('sv-SE');
  const period = [...(settings.costPeriods ?? [])]
    .map((p) => ({ ...p, from: p.from.length === 7 ? `${p.from}-01` : p.from }))
    .filter((p) => p.from <= key)
    .sort((a, b) => a.from.localeCompare(b.from))
    .at(-1);
  return period ?? {
    from: '',
    mode: settings.costModel,
    revenueSharePct: normalizedSharePct(settings.revenueSharePct),
  };
}
