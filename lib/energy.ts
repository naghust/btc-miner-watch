import { energyBills } from './db';
import { energySatsByCompetence } from './energyCredits';

export interface DailyCost {
  costBrl: number;
  costSats: number;
  /** true quando veio de uma conta efetivamente paga, false quando e o contrato */
  real: boolean;
}

/** Dias que o mes de competencia tem, nao os que aparecem no historico. */
function diasNoMes(month: string): number {
  const [y, m] = month.split('-').map(Number);
  return new Date(y, m, 0).getDate();
}

/**
 * Custo de energia de cada dia do historico.
 *
 * Meses com conta lancada usam o valor efetivamente pago, rateado pelos dias
 * do mes de competencia. Ratear pelos dias presentes no historico parece
 * equivalente, mas quebra no mes corrente: a fatura e do mes inteiro e os dias
 * ja registrados sao poucos, o que multiplicava o custo diario.
 *
 * Meses sem conta caem no contrato configurado, que segue sendo a melhor
 * estimativa disponivel.
 */
export function dailyCostResolver(
  days: { date: string }[],
  contractDayBrl: number,
  btcBrl: number,
  options: { revenueSharePctForDate?: (date: string) => number | null; btcUsd?: number } = {},
): (date: string, revenueBtc?: number) => DailyCost {
  const billRows = energyBills();
  const bills = energySatsByCompetence(billRows, options.btcUsd);
  const paidMonths = new Set(billRows.filter((b) => b.sats > 0).map((b) => b.month));
  const contractSats = btcBrl > 0 ? (contractDayBrl / btcBrl) * 1e8 : 0;

  return (date: string, revenueBtc = 0): DailyCost => {
    const sharePct = options.revenueSharePctForDate?.(date) ?? null;
    if (sharePct !== null) {
      const costSats = Math.max(0, revenueBtc) * 1e8 * (Math.min(100, Math.max(0, sharePct)) / 100);
      return { costBrl: (costSats / 1e8) * btcBrl, costSats, real: true };
    }
    const month = date.slice(0, 7);
    const sats = bills.get(month);

    if (paidMonths.has(month)) {
      const costSats = Math.max(0, sats ?? 0) / diasNoMes(month);
      return { costBrl: (costSats / 1e8) * btcBrl, costSats, real: true };
    }
    return { costBrl: contractDayBrl, costSats: contractSats, real: false };
  };
}
