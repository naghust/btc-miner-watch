export interface EnergyCreditRow {
  month: string;
  sats: number;
  invoice_usd: number | null;
  credit_applied_usd: number | null;
  credit_applied_month: string | null;
}

/** Reatribui cada credito de parada ao mes que realmente o originou. */
export function energySatsByCompetence(rows: EnergyCreditRow[], btcUsd = 0): Map<string, number> {
  const result = new Map<string, number>();

  for (const row of rows) {
    if (row.sats > 0) result.set(row.month, (result.get(row.month) ?? 0) + row.sats);
  }

  for (const row of rows) {
    if (!row.credit_applied_usd || !row.credit_applied_month) continue;
    const satsPerUsd =
      row.sats > 0 && row.invoice_usd && row.invoice_usd > 0
        ? row.sats / row.invoice_usd
        : btcUsd > 0
          ? 1e8 / btcUsd
          : 0;
    const creditSats = Math.round(row.credit_applied_usd * satsPerUsd);
    if (creditSats <= 0) continue;

    // O pagamento veio liquido: recompomos o custo do mes desta fatura.
    if (row.sats > 0) result.set(row.month, (result.get(row.month) ?? 0) + creditSats);
    // O desconto economico pertence a competencia em que ocorreu a parada.
    result.set(row.credit_applied_month, (result.get(row.credit_applied_month) ?? 0) - creditSats);
  }

  for (const [month, sats] of result) result.set(month, Math.max(0, sats));
  return result;
}
