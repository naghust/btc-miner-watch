import test from 'node:test';
import assert from 'node:assert/strict';
import { costPolicyAt, currentUnclosedProfit, normalizedSharePct, resolvedRevenueShareSats, revenueShareCost } from '../lib/revenueShare.ts';
import { energySatsByCompetence } from '../lib/energyCredits.ts';

test('50/50 usa metade da receita bruta e preserva a unidade', () => {
  assert.equal(revenueShareCost(100_000, 50), 50_000);
  assert.equal(revenueShareCost(0.001, 50), 0.0005);
});

test('percentual e limitado ao intervalo seguro', () => {
  assert.equal(normalizedSharePct(-10), 0);
  assert.equal(normalizedSharePct(150), 100);
  assert.equal(normalizedSharePct(Number.NaN), 50);
});

test('mudanca so vigora no primeiro dia do mes agendado', () => {
  const settings = {
    costModel: 'fixedUsd',
    revenueSharePct: 50,
    costPeriods: [{ from: '2026-12-01', mode: 'revenueShare', revenueSharePct: 50 }],
  };
  assert.equal(costPolicyAt(settings, '2026-11-30').mode, 'fixedUsd');
  assert.equal(costPolicyAt(settings, '2026-12-01').mode, 'revenueShare');
  assert.equal(costPolicyAt(settings, '2027-01-15').mode, 'revenueShare');
});

test('periodos posteriores nao reescrevem o historico', () => {
  const settings = {
    costModel: 'fixedUsd',
    revenueSharePct: 50,
    costPeriods: [
      { from: '2026-12-01', mode: 'revenueShare', revenueSharePct: 50 },
      { from: '2027-03-01', mode: 'tariff', revenueSharePct: 50 },
    ],
  };
  assert.equal(costPolicyAt(settings, '2027-02-28').mode, 'revenueShare');
  assert.equal(costPolicyAt(settings, '2027-03-01').mode, 'tariff');
});

test('aplicacao imediata preserva os dias anteriores do mesmo mes', () => {
  const settings = {
    costModel: 'fixedUsd',
    revenueSharePct: 50,
    costPeriods: [{ from: '2026-11-12', mode: 'revenueShare', revenueSharePct: 50 }],
  };
  assert.equal(costPolicyAt(settings, '2026-11-11').mode, 'fixedUsd');
  assert.equal(costPolicyAt(settings, '2026-11-12').mode, 'revenueShare');
});

test('valor manual prevalece e, sem ele, usa 50% do minerado', () => {
  assert.equal(resolvedRevenueShareSats(0.001, 50), 50_000);
  assert.equal(resolvedRevenueShareSats(0.001, 50, 47_321), 47_321);
  assert.equal(resolvedRevenueShareSats(0.001, 50, 0), 0);
});

test('receita em andamento e a diferenca entre resumo e dias fechados', () => {
  assert.ok(Math.abs(currentUnclosedProfit(0.00018217, 0.00011323) - 0.00006894) < 1e-12);
  assert.equal(currentUnclosedProfit(0.1, 0.2), 0);
});

test('credito de energia e atribuido a competencia que originou a parada', () => {
  const rows = [
    {
      month: '2026-11', sats: 100_000, paid_at: null, note: '', mined_manual: null,
      invoice_usd: 100, credit_applied_usd: null, credit_applied_month: null, updated: 0,
    },
    {
      month: '2026-12', sats: 90_000, paid_at: null, note: '', mined_manual: null,
      invoice_usd: 90, credit_applied_usd: 10, credit_applied_month: '2026-11', updated: 0,
    },
  ];
  const costs = energySatsByCompetence(rows);
  assert.equal(costs.get('2026-11'), 90_000);
  assert.equal(costs.get('2026-12'), 100_000);
});
