import { ClientField, CompanionBundle, LeadWarmthDay, MonocultureReport, RotationAnalysis, RotationSlot, Season, ServiceCrop, SoilReport, WorkLogEntry } from './model';

const SEASONS: Season[] = ['Q1', 'Q2', 'Q3', 'Q4'];

export const sampleServices: ServiceCrop[] = [
  { name: 'Strategy Consulting', effortHours: 40, revenue: 7200, energyRating: 4, clients: ['AnchorCo', 'North Studio'], seasonality: { Q1: 1.2, Q2: 1.0, Q3: 0.8, Q4: 1.1 } },
  { name: 'Implementation Sprint', effortHours: 70, revenue: 9800, energyRating: 5, clients: ['AnchorCo', 'Cedar SaaS'], seasonality: { Q1: 0.9, Q2: 1.15, Q3: 1.0, Q4: 0.85 } },
  { name: 'Coaching Retainer', effortHours: 18, revenue: 3600, energyRating: 2, clients: ['North Studio', 'Bright Ops', 'Cedar SaaS'], restorative: true, seasonality: { Q1: 0.95, Q2: 1.0, Q3: 1.2, Q4: 1.1 } },
  { name: 'Template Products', effortHours: 12, revenue: 2100, energyRating: 1.5, clients: ['Bright Ops'], restorative: true, seasonality: { Q1: 0.8, Q2: 0.9, Q3: 1.1, Q4: 1.25 } }
];

export const sampleClients: ClientField[] = [
  { name: 'AnchorCo', revenueShare: 0.56, relationshipAgeMonths: 28, type: 'enterprise' },
  { name: 'North Studio', revenueShare: 0.18, relationshipAgeMonths: 14, type: 'agency' },
  { name: 'Cedar SaaS', revenueShare: 0.16, relationshipAgeMonths: 9, type: 'software' },
  { name: 'Bright Ops', revenueShare: 0.10, relationshipAgeMonths: 5, type: 'small-business' }
];

export const sampleWorkLog: WorkLogEntry[] = [
  { service: 'Strategy Consulting', client: 'AnchorCo', date: '2026-01-11', hours: 42, revenue: 7300, energyRating: 4 },
  { service: 'Implementation Sprint', client: 'AnchorCo', date: '2026-02-15', hours: 78, revenue: 9900, energyRating: 5 },
  { service: 'Strategy Consulting', client: 'AnchorCo', date: '2026-03-20', hours: 36, revenue: 6900, energyRating: 4 },
  { service: 'Coaching Retainer', client: 'North Studio', date: '2026-04-05', hours: 16, revenue: 3300, energyRating: 2 }
];

export const sampleLeadWarmth: LeadWarmthDay[] = [
  { date: '2026-04-01', warmth: 7 },
  { date: '2026-04-03', warmth: 8 },
  { date: '2026-04-07', warmth: 4 },
  { date: '2026-04-10', warmth: 9 },
  { date: '2026-04-14', warmth: 10 }
];

export function soilFertility(restDays: number, fMax = 100, tau = 14): number {
  if (restDays <= 0) { return 0; }
  return round(fMax * (1 - Math.exp(-restDays / tau)), 2);
}

export function soilRecoveryReport(services: ServiceCrop[], workLog: WorkLogEntry[], asOf = new Date()): SoilReport[] {
  return services.map(service => {
    const serviceDates = workLog.filter(entry => entry.service === service.name).map(entry => new Date(entry.date).getTime());
    const lastWorked = serviceDates.length > 0 ? Math.max(...serviceDates) : undefined;
    const restDays = lastWorked === undefined ? 90 : Math.max(0, Math.floor((asOf.getTime() - lastWorked) / 86_400_000));
    const recovery = soilFertility(restDays);
    const depletion = Math.min(45, service.energyRating * 8 + service.effortHours / 4);
    const currentFertility = round(Math.max(0, recovery - depletion + (service.restorative ? 20 : 0)), 2);
    return {
      service: service.name,
      currentFertility,
      recoveryAfterRest: recovery,
      status: currentFertility < 35 ? 'depleted' : currentFertility < 70 ? 'recovering' : 'fertile'
    };
  });
}

export function harvestIndex(service: Pick<ServiceCrop, 'revenue' | 'effortHours' | 'energyRating'>): number {
  if (service.effortHours <= 0 || service.energyRating <= 0) {
    throw new Error('effortHours and energyRating must be positive');
  }
  return round(service.revenue / (service.effortHours * service.energyRating), 2);
}

export function rankHarvestIndex(services: ServiceCrop[]): Array<{ service: string; harvestIndex: number }> {
  return services
    .map(service => ({ service: service.name, harvestIndex: harvestIndex(service) }))
    .sort((a, b) => b.harvestIndex - a.harvestIndex || a.service.localeCompare(b.service));
}

export function monocultureRisk(clients: ClientField[], threshold = 0.5): MonocultureReport {
  if (clients.length === 0) {
    return { risk: 0, alert: false, message: 'No client fields planted yet.' };
  }
  const dominant = clients.reduce((max, client) => client.revenueShare > max.revenueShare ? client : max, clients[0]);
  const risk = round(dominant.revenueShare, 4);
  const alert = risk > threshold;
  return {
    risk,
    dominantClient: dominant.name,
    alert,
    message: alert
      ? `${dominant.name} is ${(risk * 100).toFixed(0)}% of revenue — plant a new crop before harvest failure.`
      : `Largest field is ${(risk * 100).toFixed(0)}% of revenue; monoculture risk is controlled.`
  };
}

export function companionBundles(services: ServiceCrop[], minimumScore = 0.25): CompanionBundle[] {
  const bundles: CompanionBundle[] = [];
  for (let i = 0; i < services.length; i++) {
    for (let j = i + 1; j < services.length; j++) {
      const a = new Set(services[i].clients);
      const b = new Set(services[j].clients);
      const shared = [...a].filter(client => b.has(client));
      const union = new Set([...a, ...b]);
      const score = union.size === 0 ? 0 : round(shared.length / union.size, 3);
      if (score >= minimumScore) {
        bundles.push({
          services: [services[i].name, services[j].name],
          score,
          sharedClients: shared,
          rationale: `${services[i].name} + ${services[j].name} share ${shared.length} client field(s), making them strong cross-sell companions.`
        });
      }
    }
  }
  return bundles.sort((a, b) => b.score - a.score || a.services.join('').localeCompare(b.services.join('')));
}

export function growingDegreeDays(days: LeadWarmthDay[], target = 20, base = 5): { accumulated: number; target: number; mature: boolean } {
  const accumulated = round(days.reduce((sum, day) => sum + Math.max(0, day.warmth - base), 0), 2);
  return { accumulated, target, mature: accumulated >= target };
}

export function rotationPlan(services: ServiceCrop[], clients: ClientField[], seasons: Season[] = SEASONS): RotationSlot[] {
  const ranking = rankHarvestIndex(services);
  const serviceByName = new Map(services.map(service => [service.name, service]));
  const streaks = new Map<string, { service: string; count: number }>();
  const plan: RotationSlot[] = [];

  for (const season of seasons) {
    for (const field of clients) {
      const previous = streaks.get(field.type);
      const chosen = ranking.find(candidate => {
        const service = serviceByName.get(candidate.service)!;
        const blockedByStreak = previous?.service === candidate.service && previous.count >= 2;
        return !blockedByStreak && (service.clients.includes(field.name) || service.restorative || candidate.harvestIndex >= ranking[ranking.length - 1].harvestIndex);
      }) ?? ranking[0];
      const service = serviceByName.get(chosen.service)!;
      const seasonFactor = service.seasonality?.[season] ?? 1;
      const expectedHarvestIndex = round(chosen.harvestIndex * seasonFactor, 2);
      plan.push({
        season,
        field: field.type,
        service: service.name,
        expectedHarvestIndex,
        rationale: previous?.service === service.name
          ? `Continues ${service.name}; streak ${previous.count + 1}/2 before rotation is required.`
          : `Plants ${service.name} for ${field.type} with seasonal factor ${seasonFactor}.`
      });
      streaks.set(field.type, {
        service: service.name,
        count: previous?.service === service.name ? previous.count + 1 : 1
      });
    }
  }
  return plan;
}

export function fallowRecommendation(soil: SoilReport[], maxWeeklyHours: number, plannedWeeklyHours: number): string {
  const depleted = soil.filter(item => item.status === 'depleted');
  const loadRatio = maxWeeklyHours <= 0 ? 1 : plannedWeeklyHours / maxWeeklyHours;
  if (depleted.length > 0 || loadRatio > 0.9) {
    const names = depleted.map(item => item.service).join(', ') || 'overall capacity';
    return `Soil depleted in ${names}; schedule a 2-week fallow period and use cover-crop maintenance revenue.`;
  }
  if (loadRatio > 0.75) {
    return 'Capacity is approaching the red zone; reserve one fallow week after the next harvest.';
  }
  return 'No immediate fallow period required; maintain one restorative cover-crop block each month.';
}

export function analyzeBusinessFarm(input?: Partial<{ services: ServiceCrop[]; clients: ClientField[]; workLog: WorkLogEntry[]; leadWarmth: LeadWarmthDay[]; asOf: Date; maxWeeklyHours: number; plannedWeeklyHours: number; }>): RotationAnalysis {
  const services = input?.services ?? sampleServices;
  const clients = input?.clients ?? sampleClients;
  const workLog = input?.workLog ?? sampleWorkLog;
  const soil = soilRecoveryReport(services, workLog, input?.asOf ?? new Date('2026-04-30T00:00:00Z'));
  return {
    soil,
    harvestRanking: rankHarvestIndex(services),
    monoculture: monocultureRisk(clients),
    plan: rotationPlan(services, clients),
    fallowRecommendation: fallowRecommendation(soil, input?.maxWeeklyHours ?? 35, input?.plannedWeeklyHours ?? 32),
    companions: companionBundles(services),
    gdd: growingDegreeDays(input?.leadWarmth ?? sampleLeadWarmth)
  };
}

function round(value: number, digits: number): number {
  const factor = 10 ** digits;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}
