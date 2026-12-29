import { NextResponse } from 'next/server';
import {
  deleteRevenueSharePayment,
  payments,
  profitDays,
  revenueSharePayments,
  saveRevenueSharePayment,
} from '@/lib/db';
import { dailyCostResolver } from '@/lib/energy';
import { fetchMarket } from '@/lib/market';
import { corteDaParticipacao, receitaDaPool } from '@/lib/receitaAcumulada';
import { modosAtivos, poolPrincipal, poolsAtivas, poolsConfiguradas, type PoolAccount } from '@/lib/pools';
import { getSettings, minerCost } from '@/lib/settings';
import { costPolicyAt, currentUnclosedProfit, resolvedRevenueShareSats } from '@/lib/revenueShare';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
const DAY_RE = /^\d{4}-(0[1-9]|1[0-2])-([0-2]\d|3[01])$/;

/**
 * Quantos registros devolver. O padrao continua o de sempre (90 dias, 60
 * pagamentos), mas quem guarda historico proprio — o btc-ops — precisa pedir
 * mais: o banco daqui tem tudo, e so o corte da resposta fazia pagamentos
 * antigos sumirem para o consumidor.
 */
function limitParam(url: URL, name: string, fallback: number, max: number): number {
  const raw = Number(url.searchParams.get(name));
  return Number.isInteger(raw) && raw > 0 ? Math.min(raw, max) : fallback;
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const daysLimit = limitParam(url, 'days', 90, 3650);
  const paymentsLimit = limitParam(url, 'payments', 60, 5000);
  try {
    const settings = getSettings();
    // Saldo de toda pool com chave: depois da troca, o que sobrou na antiga
    // continua sendo dinheiro da fazenda ate ser pago.
    const pools = poolsConfiguradas();
    const comChave = pools.length > 0 ? pools : poolsAtivas(settings);
    const [contas, resumos, market] = await Promise.all([
      Promise.all(comChave.map((p) => p.account().catch((e: Error) => e))),
      Promise.all(comChave.map((p) => p.profitSummary().catch(() => null))),
      fetchMarket(),
    ]);

    const lidas = contas.filter((c): c is PoolAccount => !(c instanceof Error));
    if (lidas.length === 0) throw contas[0] instanceof Error ? contas[0] : new Error('Nenhuma pool respondeu');
    const principal = lidas.find((c) => c.pool === poolPrincipal(settings).id) ?? lidas[0];

    let days = profitDays(daysLimit);
    if (days.length === 0) {
      // Banco ainda vazio: busca direto da pool.
      days = await poolPrincipal(settings).profitHistory(90).catch(() => []);
    }
    let pays = payments(paymentsLimit);
    if (pays.length === 0) {
      const p = poolPrincipal(settings);
      pays = (await p.paymentHistory(60).catch(() => [])).map((x) => ({
        pool: p.id,
        id: x.id,
        amount: x.amount,
        address: x.address,
        tx: x.tx,
        create_time: x.createdAt,
      }));
    }

    // Custo diario previsto pelo contrato, usado nos meses sem conta lancada.
    const contractEnergyDayBrl =
      settings.miners
        .filter((m) => m.enabled)
        .reduce((a, m) => a + minerCost(settings, m, market.usdBrl).dayBrl, 0);
    const fixedDayBrl = settings.fixedMonthlyCostBrl / 30;

    const energyForDay = dailyCostResolver(days, contractEnergyDayBrl, market.btcBrl, {
      btcUsd: market.btcUsd,
    });
    const manualShares = new Map(revenueSharePayments().map((p) => [p.date, p]));
    const daysWithCost = days.map((d) => {
      const policy = costPolicyAt(settings, d.date);
      const manual = manualShares.get(d.date);
      // Um lancamento efetivo e a evidencia mais forte da modalidade daquele
      // dia e prevalece inclusive sobre uma vigencia global cadastrada depois.
      const sharing = policy.mode === 'revenueShare' || manual !== undefined;
      const energy = sharing ? { costBrl: 0, costSats: 0, real: false } : energyForDay(d.date, d.total);
      const fixedCostBrl = sharing ? 0 : fixedDayBrl;
      const fixedCostSats = market.btcBrl > 0 ? (fixedCostBrl / market.btcBrl) * 1e8 : 0;
      const sharedCostSats = sharing
        ? resolvedRevenueShareSats(d.total, policy.revenueSharePct, manual?.sats)
        : 0;
      const sharedCostBrl = (sharedCostSats / 1e8) * market.btcBrl;
      const costBrl = energy.costBrl + fixedCostBrl + sharedCostBrl;
      const costSats = energy.costSats + fixedCostSats + sharedCostSats;
      return {
        ...d,
        costBrl,
        costSats,
        costReal: energy.real || manual !== undefined,
        energyCostBrl: energy.costBrl,
        energyCostSats: energy.costSats,
        energyCostReal: energy.real,
        fixedCostBrl,
        fixedCostSats,
        sharedCostBrl,
        sharedCostSats,
        sharedCostReal: manual !== undefined,
      };
    });

    const somados = resumos.filter((r) => r !== null);
    const summaryTotal = somados.reduce((s, r) => s + r.total, 0);
    const allClosed = profitDays(3650);
    const closedTotal = allClosed.reduce((s, d) => s + d.total, 0);
    // O resumo da pool inclui o dia corrente; o historico diario so publica
    // competencias fechadas. A diferenca e a receita de hoje ainda em curso.
    const currentUnclosedBtc = currentUnclosedProfit(summaryTotal, closedTotal);
    const todayHkt = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Shanghai' }).format(new Date());
    const currentPolicy = costPolicyAt(settings, todayHkt);
    const corte = corteDaParticipacao(settings, todayHkt);
    const acumulados = comChave.map((pool, i) => {
      const conta = contas[i];
      return receitaDaPool(pool.id, resumos[i], conta instanceof Error ? null : conta, corte);
    });
    const antesDoHistorico = acumulados.reduce((s, r) => s + (r?.antesDoHistorico ?? 0), 0);
    const currentSharedCostBtc = currentPolicy.mode === 'revenueShare'
      ? currentUnclosedBtc * (currentPolicy.revenueSharePct / 100)
      : 0;
    return NextResponse.json(
      {
        account: {
          pool: principal.pool,
          name: principal.name,
          email: principal.email,
          createdAt: principal.createdAt,
          addresses: principal.addresses,
        },
        // Uma linha por pool, para a tela mostrar onde esta cada saldo.
        accounts: lidas.map((c) => ({ pool: c.pool, name: c.name, balanceBtc: c.balanceBtc })),
        // O que a pool pagou no ultimo dia fechado diz o modo; a API nao tem campo para isso.
        modos: modosAtivos(settings),
        balances: [{ coin: 'BTC', amount: lidas.reduce((s, c) => s + c.balanceBtc, 0) }],
        summary:
          acumulados.some((r) => r !== null)
            ? {
                total: summaryTotal + antesDoHistorico,
                antesDoHistorico,
                pps: somados.reduce((s, r) => s + r.pps, 0),
                pplns: somados.reduce((s, r) => s + r.pplns, 0),
                solo: somados.reduce((s, r) => s + r.solo, 0),
              }
            : null,
        currentUnclosed: {
          date: todayHkt,
          total: currentUnclosedBtc,
          sharedCostBrl: currentSharedCostBtc * market.btcBrl,
          estimated: currentUnclosedBtc > 0,
        },
        days: daysWithCost,
        contractDayBrl: contractEnergyDayBrl + fixedDayBrl,
        projectionCosts: currentPolicy.mode === 'revenueShare'
          ? { mode: 'revenueShare', dayBrl: 0, sharePct: currentPolicy.revenueSharePct }
          : { mode: 'energy', dayBrl: contractEnergyDayBrl + fixedDayBrl, sharePct: 0 },
        payments: pays,
        market,
        settings,
      },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Erro desconhecido' },
      { status: 502 },
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { date?: string; sats?: number; note?: string };
    if (!body.date || !DAY_RE.test(body.date)) {
      return NextResponse.json({ error: 'Data invalida; use YYYY-MM-DD' }, { status: 400 });
    }
    if (!Number.isFinite(body.sats) || Number(body.sats) < 0) {
      return NextResponse.json({ error: 'Valor em satoshis invalido' }, { status: 400 });
    }
    saveRevenueSharePayment(body.date, Number(body.sats), body.note ?? '');
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Erro desconhecido' }, { status: 400 });
  }
}

export async function DELETE(req: Request) {
  const date = new URL(req.url).searchParams.get('date') ?? '';
  if (!DAY_RE.test(date)) return NextResponse.json({ error: 'Data invalida' }, { status: 400 });
  deleteRevenueSharePayment(date);
  return NextResponse.json({ ok: true });
}
