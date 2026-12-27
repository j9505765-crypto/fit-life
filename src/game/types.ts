export type Gender = 'Female' | 'Male';

export interface Stats {
  happiness: number;
  health: number;
  smarts: number;
  looks: number;
  discipline: number;
}

export interface Person {
  id: string;
  name: string;
  kind: string;
  age: number;
  bond: number;
  alive: boolean;
}

export interface Transaction {
  id: string;
  age: number;
  label: string;
  amount: number;
}

export interface TimelineEntry {
  id: string;
  age: number;
  text: string;
  kind: string;
}

export interface MoneyState {
  cash: number;
  debt: number;
  savings: number;
  investments: number;
  businessValue: number;
  propertyValue: number;
  vehicleValue: number;
}

export interface EducationState {
  level: string;
  grades: number;
  major: string;
  enrolled: boolean;
  yearsLeft: number;
  scholarship: boolean;
}

export interface CareerState {
  title: string;
  sector: string;
  salary: number;
  performance: number;
  years: number;
  retired: boolean;
}

export interface HealthState {
  condition: string;
  addiction: boolean;
}

export interface LegalState {
  record: number;
  prisonYearsLeft: number;
}

export interface BusinessState {
  name: string;
  category: string;
}

export interface Effect {
  happiness?: number;
  health?: number;
  smarts?: number;
  looks?: number;
  discipline?: number;
  cash?: number;
  debt?: number;
  savings?: number;
  investments?: number;
  businessValue?: number;
  propertyValue?: number;
  vehicleValue?: number;
}

export interface EventChoice {
  id: string;
  label: string;
  detail: string;
  outcome: string;
  effects?: Effect;
  bondDelta?: number;
  bondPersonId?: string;
  setFlags?: string[];
  major?: string;
}

export interface PendingEvent {
  id: string;
  title: string;
  body: string;
  category: string;
  choices: EventChoice[];
}

export interface Life {
  id: string;
  firstName: string;
  surname: string;
  gender: Gender;
  country: string;
  city: string;
  currencySymbol: string;
  age: number;
  stage: string;
  familyStatus: string;
  familyWealth: number;
  stats: Stats;
  money: MoneyState;
  education: EducationState;
  career: CareerState;
  healthInfo: HealthState;
  legal: LegalState;
  business: BusinessState;
  relationships: Person[];
  timeline: TimelineEntry[];
  transactions: Transaction[];
  achievements: string[];
  pendingEvent: PendingEvent | null;
  flags: Record<string, boolean>;
  dead: boolean;
  causeOfDeath: string;
  lifetimeEarnings: number;
  peakNetWorth: number;
  decisions: number;
  updatedAt: number;
}

export interface CreateLifeInput {
  firstName: string;
  surname: string;
  gender: Gender;
  country: string;
  city: string;
}

export interface ActionResult {
  life: Life;
  message: string;
}
