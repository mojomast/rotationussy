import * as assert from 'assert';
import {
  analyzeBusinessFarm,
  companionBundles,
  growingDegreeDays,
  harvestIndex,
  monocultureRisk,
  rankHarvestIndex,
  rotationPlan,
  sampleClients,
  sampleServices,
  sampleWorkLog,
  soilFertility,
  soilRecoveryReport
} from '../../agronomy';

describe('Rotation agronomy engine', () => {
  it('recovers soil fertility exponentially with rest days', () => {
    assert.strictEqual(soilFertility(0), 0);
    assert.strictEqual(soilFertility(14), 63.21);
    assert.ok(soilFertility(45) > 95);
  });

  it('ranks services by harvest index', () => {
    assert.strictEqual(harvestIndex({ revenue: 3600, effortHours: 18, energyRating: 2 }), 100);
    const ranking = rankHarvestIndex(sampleServices);
    assert.strictEqual(ranking[0].service, 'Template Products');
    assert.ok(ranking[0].harvestIndex > ranking[ranking.length - 1].harvestIndex);
  });

  it('detects monoculture risk above fifty percent revenue share', () => {
    const report = monocultureRisk(sampleClients);
    assert.strictEqual(report.alert, true);
    assert.strictEqual(report.dominantClient, 'AnchorCo');
    assert.strictEqual(report.risk, 0.56);
  });

  it('builds a rotation plan without more than two identical services in a field type streak', () => {
    const plan = rotationPlan(sampleServices, sampleClients);
    assert.strictEqual(plan.length, 16);
    const byField = new Map<string, string[]>();
    for (const slot of plan) {
      byField.set(slot.field, [...(byField.get(slot.field) ?? []), slot.service]);
    }
    for (const services of byField.values()) {
      let streak = 1;
      for (let i = 1; i < services.length; i++) {
        streak = services[i] === services[i - 1] ? streak + 1 : 1;
        assert.ok(streak <= 2, `streak exceeded two: ${services.join(', ')}`);
      }
    }
  });

  it('scores companion planting bundles by Jaccard client overlap', () => {
    const bundles = companionBundles(sampleServices, 0.25);
    assert.ok(bundles.length >= 2);
    const strategyImplementation = bundles.find(bundle => bundle.services.includes('Strategy Consulting') && bundle.services.includes('Implementation Sprint'));
    assert.ok(strategyImplementation);
    assert.strictEqual(strategyImplementation.score, 0.333);
    assert.deepStrictEqual(strategyImplementation.sharedClients, ['AnchorCo']);
  });

  it('computes growing degree days for lead maturity', () => {
    const result = growingDegreeDays([
      { date: '2026-01-01', warmth: 4 },
      { date: '2026-01-02', warmth: 7 },
      { date: '2026-01-03', warmth: 12 }
    ], 9);
    assert.deepStrictEqual(result, { accumulated: 9, target: 9, mature: true });
  });

  it('produces full business farm analysis including fallow recommendation', () => {
    const analysis = analyzeBusinessFarm({ asOf: new Date('2026-04-30T00:00:00Z') });
    assert.ok(analysis.soil.length >= 4);
    assert.ok(analysis.harvestRanking.length >= 4);
    assert.strictEqual(analysis.monoculture.alert, true);
    assert.ok(analysis.plan.length > 0);
    assert.match(analysis.fallowRecommendation, /fallow|cover-crop/i);
    assert.ok('accumulated' in analysis.gdd);
  });

  it('classifies recently overworked services as depleted or recovering', () => {
    const report = soilRecoveryReport(sampleServices, sampleWorkLog, new Date('2026-04-30T00:00:00Z'));
    const implementation = report.find(item => item.service === 'Implementation Sprint');
    assert.ok(implementation);
    assert.ok(['depleted', 'recovering'].includes(implementation.status));
  });
});
