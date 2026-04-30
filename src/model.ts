export interface ServiceCrop {
  name: string;
  effortHours: number;
  revenue: number;
  energyRating: number;
  clients: string[];
  restorative?: boolean;
  seasonality?: Partial<Record<Season, number>>;
}

export interface ClientField {
  name: string;
  revenueShare: number;
  relationshipAgeMonths: number;
  type: string;
}

export interface WorkLogEntry {
  service: string;
  client: string;
  date: string;
  hours: number;
  revenue: number;
  energyRating: number;
}

export type Season = 'Q1' | 'Q2' | 'Q3' | 'Q4';

export interface RotationSlot {
  season: Season;
  field: string;
  service: string;
  expectedHarvestIndex: number;
  rationale: string;
}

export interface LeadWarmthDay {
  date: string;
  warmth: number;
}

export interface SoilReport {
  service: string;
  currentFertility: number;
  recoveryAfterRest: number;
  status: 'depleted' | 'recovering' | 'fertile';
}

export interface MonocultureReport {
  risk: number;
  dominantClient?: string;
  alert: boolean;
  message: string;
}

export interface CompanionBundle {
  services: [string, string];
  score: number;
  sharedClients: string[];
  rationale: string;
}

export interface RotationAnalysis {
  soil: SoilReport[];
  harvestRanking: Array<{ service: string; harvestIndex: number }>;
  monoculture: MonocultureReport;
  plan: RotationSlot[];
  fallowRecommendation: string;
  companions: CompanionBundle[];
  gdd: { accumulated: number; target: number; mature: boolean };
}
